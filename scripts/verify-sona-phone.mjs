import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = p => readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("approved business phone is clickable on imprint, contact and controller details",()=>{
  const number=read("src/lib/business-contact.ts");
  assert.match(number,/display: "\+49 211 97533316"/);
  assert.match(number,/href: "tel:\+4921197533316"/);
  for(const path of ["src/app/impressum/page.tsx","src/app/kontakt/page.tsx","src/app/datenschutz/page.tsx"]) {
    const source=read(path);
    assert.match(source,/href=\{BUSINESS_CONTACT_PHONE.href\}/);
    assert.match(source,/\{BUSINESS_CONTACT_PHONE.display\}/);
    assert.match(source,/contact@kamilunavo\.com/);
  }
  if(existsSync(new URL("../src/components/consumer-rights/contract-page.tsx",import.meta.url))) {
    assert.match(read("src/components/consumer-rights/contract-page.tsx"),/BUSINESS_CONTACT_PHONE\.href/);
  }
});
test("Sona telephone processing is transparently disclosed, with bilingual alternative and official processor link",()=>{
  const privacy=read("src/app/datenschutz/page.tsx"), contact=read("src/app/kontakt/page.tsx");
  assert.match(privacy,/sipgate GmbH/);
  assert.match(privacy,/Auftragsverarbeiter/);
  assert.match(privacy,/Transkript/);
  assert.match(privacy,/Zusammenfassung/);
  assert.match(privacy,/Article 6\(1\)/);
  assert.match(privacy,/lang="en"/);
  assert.match(privacy,/in der Regel wöchentlich/);
  assert.match(privacy,/normally weekly/);
  assert.match(privacy,/https:\/\/sona\.sipgate\.de\/unterauftragnehmer\//);
  assert.match(privacy,/https:\/\/sona\.sipgate\.de\/dsgvo-ki-telefonie\//);
  assert.match(contact,/KI-Telefonassistent/);
  assert.match(contact,/AI phone assistant/);
  assert.match(contact,/contact@kamilunavo\.com/);
  assert.doesNotMatch(privacy,/keine (?:Audio-)?Aufzeichnung|keine Aufnahmen|not recorded|never records|no recordings/i);
});
