import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

// Execute the exact installed Next metadata resolver against real static source
// exports. No rendering, server, Next private API calls, DB or provider traffic.
const require = createRequire(import.meta.url);
const ts = require('typescript');
assert.equal(require('next/package.json').version, '16.4.5');
const originalLoad = Module._load;
let accumulateMetadata;
try {
  // Next normally resolves this inert marker via the app's bundler. It has no
  // resolver logic. Only this marker is stubbed for the pure Node test.
  Module._load = function(specifier, ...args) {
    if (specifier === 'server-only') return {};
    return originalLoad.call(this, specifier, ...args);
  };
  ({ accumulateMetadata } = require('next/dist/lib/metadata/resolve-metadata.js'));
} finally { Module._load = originalLoad; }
const loaded = new Map();
function load(path) {
  if (loaded.has(path)) return loaded.get(path);
  const source = readFileSync(new URL('../'+path, import.meta.url), 'utf8');
  const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true }, reportDiagnostics: true, fileName: path });
  assert.ok(!result.diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error),path);
  const record={exports:{}};
  function localRequire(name) {
    if (name==='@/lib/public-metadata') return load('src/lib/public-metadata.ts');
    // UI imports are inert because these tests read only metadata exports.
    return {};
  }
  vm.runInNewContext(result.outputText,{module:record,exports:record.exports,require:localRequire,URL},{filename:path,timeout:1000});
  loaded.set(path,record.exports);return record.exports;
}
const root = load('src/app/layout.tsx').metadata;
const context = { trailingSlash:false, isStaticMetadataRouteFile:false };
const routes = [
  ['/', 'src/app/page.tsx','Gemeinsames Inventar und Ausleihen organisieren | LeihNest'],
  ['/en','src/app/en/page.tsx','Shared inventory and loan management | LeihNest'],
  ['/funktionen','src/app/funktionen/page.tsx','Inventar, Reservierungen und Rückgaben | LeihNest'],
];
for(const [route,path,title] of routes) {
  test(`Next actual metadata accumulator resolves ${route} exact branded title`,async()=>{
    const page=load(path).metadata;
    // Root page shares the layout segment (2 items); nested page has the
    // additional segment's empty layout metadata slot (3 items).
    const items = route==='/' ? [[root,null,null],[page,null,null]] : [[root,null,null],[null,null,null],[page,null,null]];
    const resolved = await accumulateMetadata(route,items,Promise.resolve(route),context);
    assert.equal(resolved.title.absolute,title);
  });
}
