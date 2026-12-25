import { describe,it,expect } from "vitest";
import { canonicalRecipient,requestFingerprint,verifiedResolution,checkoutConsentSnapshot,annualCheckoutReady } from "./hardening";
const secret="synthetic-local-hmac-key-012345678901234567890";
describe("consumer rights safety and contract release gates",()=>{
 it("takes exactly one canonical mailbox, no addresses with display names, lists or group syntax",()=>{
  expect(canonicalRecipient(" Name+tag@EXAMPLE.INVALID ")).toBe("Name+tag@example.invalid");
  for(const bad of ["Alice <a@example.invalid>","a@example.invalid,b@example.invalid","test:a@example.invalid;","a@example.invalid\r\nBcc:b@example.invalid","a..b@example.invalid",'a"b@example.invalid'])expect(()=>canonicalRecipient(bad)).toThrow();
 });
 it("HMAC authenticates UUID-bound payload and fails closed on short key",()=>{
  const requestId="aabbccdd-1111-4111-8111-0123456789ab";
  expect(requestFingerprint(requestId,{email:"a@example.invalid"},secret)).not.toBe(requestFingerprint(requestId,{email:"b@example.invalid"},secret));
  expect(requestFingerprint(requestId,{email:"a@example.invalid"},secret)).not.toBe(requestFingerprint("aabbccdd-1111-4111-8111-0123456789ac",{email:"a@example.invalid"},secret));
  expect(()=>requestFingerprint(requestId,{},"weak")).toThrow();
 });
 it("requires a verified actual termination date and operator confirmation note",()=>{
  const result=verifiedResolution("cancellation","2027-01-31","Verified contract and operator termination","de","ref","2026-12-25T10:00:00.000Z");
  expect(result).toContain("2027-01-31");
  expect(()=>verifiedResolution("cancellation","","Verified","de","ref","x")).toThrow();
  expect(()=>verifiedResolution("cancellation","2027-02-31","Verified","de","ref","x")).toThrow();
 });
 it("never enables new annual checkout by default",()=>{
  expect(annualCheckoutReady({})).toBe(false);expect(annualCheckoutReady({LEGAL_YEARLY_RENEWAL_APPROVED:"true"})).toBe(true);
 });
 it("requires reviewed complete terms, separate explicit early start and consumer acknowledgement",()=>{
  const env={LEGAL_TERMS_VERSION:"review-v1",LEGAL_CONTRACT_TERMS_DE:"Prüftext mit Preis und Dauer",LEGAL_CONTRACT_TERMS_EN:"Terms with price and term"};
  expect(()=>checkoutConsentSnapshot({locale:"de",acceptedTerms:true,earlyStart:false,acknowledgedPayment:true},"month",env)).toThrow();
  expect(()=>checkoutConsentSnapshot({locale:"en",acceptedTerms:true,earlyStart:true,acknowledgedPayment:true},"month",{})).toThrow();
  const snap=checkoutConsentSnapshot({locale:"de",acceptedTerms:true,earlyStart:true,acknowledgedPayment:true},"month",env);
  expect(snap).toContain("review-v1");expect(snap).toContain("Prüftext mit Preis und Dauer");expect(snap).toContain("Widerruf");
 });
});
