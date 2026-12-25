import assert from "node:assert/strict";
import { test } from "node:test";
import {mkdtempSync,writeFileSync,chmodSync,rmSync,symlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {loadLegalRuntimeConfig} from "./legal-runtime-config.mjs";
const web={LEGAL_SMTP_HOST:"smtp.example.invalid",LEGAL_SMTP_PORT:"587",LEGAL_SMTP_USER:"sender@example.invalid",LEGAL_SMTP_PASSWORD:"synthetic # $ \" ' \\ value",LEGAL_SMTP_FROM:"LeihNest <sender@example.invalid>",LEGAL_SMTP_SECURE:"false",LEGAL_OPERATOR_EMAIL:"operator@example.invalid",LEGAL_WORKER_SECRET:"synthetic-worker-only-012345678901234567890123"};
test("web gets exact literal values while worker receives only shared token",()=>{
 const d=mkdtempSync(join(tmpdir(),"leihnest-secret-test-"));
 try{
  const path=join(d,"config.json"); writeFileSync(path,JSON.stringify(web),{mode:0o400});
  const env={OTHER:"preserve"};loadLegalRuntimeConfig("web",path,env);assert.deepEqual(env,{OTHER:"preserve",...web});
  const wp=join(d,"worker.json");writeFileSync(wp,JSON.stringify({LEGAL_WORKER_SECRET:web.LEGAL_WORKER_SECRET}),{mode:0o400});
  const worker={};loadLegalRuntimeConfig("worker",wp,worker);assert.deepEqual(worker,{LEGAL_WORKER_SECRET:web.LEGAL_WORKER_SECRET});
  assert.throws(()=>loadLegalRuntimeConfig("worker",path,{}),/invalid legal runtime configuration/);
  const legacy={LEGAL_WORKER_SECRET:"other"};assert.throws(()=>loadLegalRuntimeConfig("web",path,legacy));assert.equal(legacy.LEGAL_SMTP_PASSWORD,undefined);
 }finally{rmSync(d,{recursive:true,force:true})}
});
test("fails closed on missing file, symlink, public permissions, malformed or unexpected keys and weak token",()=>{
 const d=mkdtempSync(join(tmpdir(),"leihnest-secret-test-"));
 try{
  const p=join(d,"config.json");assert.throws(()=>loadLegalRuntimeConfig("web",p,{}));
  writeFileSync(p,JSON.stringify(web),{mode:0o644});assert.throws(()=>loadLegalRuntimeConfig("web",p,{}));
  chmodSync(p,0o400);const link=join(d,"symlink");symlinkSync(p,link);assert.throws(()=>loadLegalRuntimeConfig("web",link,{}));
  chmodSync(p,0o600);writeFileSync(p,JSON.stringify({...web,EXTRA:"unexpected"}));chmodSync(p,0o400);assert.throws(()=>loadLegalRuntimeConfig("web",p,{}));
  chmodSync(p,0o600);writeFileSync(p,JSON.stringify({...web,LEGAL_WORKER_SECRET:"weak"}));chmodSync(p,0o400);assert.throws(()=>loadLegalRuntimeConfig("web",p,{}));
  chmodSync(p,0o600);writeFileSync(p,"not JSON");chmodSync(p,0o400);assert.throws(()=>loadLegalRuntimeConfig("web",p,{}));
 }finally{rmSync(d,{recursive:true,force:true})}
});
test("managed Compose mounts separate protected files before startup, no secret interpolation",async()=>{
 const {readFile}=await import("node:fs/promises");
 const compose=await readFile(new URL("../compose.portainer.yaml",import.meta.url),"utf8");
 const duplicate=await readFile(new URL("../docker-compose.portainer.yml",import.meta.url),"utf8");
 assert.equal(compose,duplicate);
 const web=compose.split("\n  web:")[1].split("\n  consumer-rights-worker:")[0];
 const worker=compose.split("\n  consumer-rights-worker:")[1].split("\nvolumes:")[0];
 assert.match(web,/consumer-web\.json/);assert.doesNotMatch(web,/consumer-worker\.json/);
 assert.match(worker,/consumer-worker\.json/);assert.doesNotMatch(worker,/consumer-web\.json/);
 for(const block of [web,worker]){
  assert.match(block,/read_only: true/);assert.match(block,/create_host_path: false/);assert.match(block,/--import.*legal-runtime-config-preload/);
  assert.doesNotMatch(block,/LEGAL_SMTP_PASSWORD:|LEGAL_WORKER_SECRET:/);
 }
});
