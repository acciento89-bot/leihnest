import { describe,expect,it } from "vitest";
import { parseConsumerRequest, receiptText, legalCheckoutReady } from "./model";

const base={requestId:"0c4e266e-a8cb-441d-a63b-00744178cc16",locale:"de",name:"Beispiel Person",email:"sample@example.invalid",contract:"Beispiel-123"};
describe("consumer rights declarations",()=>{
 it("validates ordinary cancellation without requiring login, number, or explanation",()=>{
  const parsed=parseConsumerRequest({...base,kind:"cancellation",termination:"ordinary",desiredDate:""});
  expect(parsed.kind).toBe("cancellation");if(parsed.kind!=="cancellation")throw new Error("Wrong kind");expect(parsed.desiredDate).toBe("");
 });
 it("requires a reason for extraordinary cancellation and contract identification",()=>{
  expect(()=>parseConsumerRequest({...base,kind:"cancellation",termination:"extraordinary",reason:""})).toThrow();
  expect(()=>parseConsumerRequest({...base,kind:"withdrawal",contract:""})).toThrow();
 });
 it("accepts a withdrawal without a cancellation date or reason",()=>{
  const parsed=parseConsumerRequest({...base,kind:"withdrawal"});
  expect(parsed.kind).toBe("withdrawal");
 });
 it("creates a durable acknowledgement with exact submitted data and timestamp",()=>{
  const request=parseConsumerRequest({...base,kind:"cancellation",termination:"ordinary",desiredDate:"2027-01-15"});
  const text=receiptText(request,"receipt-ref",new Date("2026-12-25T10:00:00Z"));
  expect(text).toContain("receipt-ref");expect(text).toContain("2026-12-25T10:00:00.000Z");
  expect(text).toContain("2027-01-15");expect(text).toContain("Beispiel-123");expect(text).toContain("sample@example.invalid");
 });
 it("rejects malformed or oversized inputs and invalid dates",()=>{
  expect(()=>parseConsumerRequest({...base,email:"evil\ncc:test@example.invalid",kind:"withdrawal"})).toThrow();
  expect(()=>parseConsumerRequest({...base,kind:"cancellation",termination:"ordinary",desiredDate:"2027-02-31"})).toThrow();
  expect(()=>parseConsumerRequest({...base,kind:"withdrawal",contract:"x".repeat(501)})).toThrow();
 });
 it("does not allow paid checkout unless business contact and monitored SMTP are configured",()=>{
  expect(legalCheckoutReady({})).toBe(false);
  expect(legalCheckoutReady({LEGAL_CHECKOUT_APPROVED:"true",BUSINESS_PHONE:"+49 211 1234567"})).toBe(false);
  expect(legalCheckoutReady({LEGAL_CHECKOUT_APPROVED:"true",BUSINESS_PHONE:"+49 211 1234567",LEGAL_SMTP_HOST:"127.0.0.1",LEGAL_SMTP_PORT:"2525",LEGAL_SMTP_FROM:"legal@example.invalid",LEGAL_OPERATOR_QUEUE_MONITORED:"true",LEGAL_CONTRACT_CONFIRMATION_READY:"true",LEGAL_LOCAL_SMTP_TEST:"true",LEGAL_OPERATOR_EMAIL:"operator@example.invalid",LEGAL_REQUEST_HMAC_SECRET:"synthetic-hmac-123456789012345678901234",LEGAL_TERMS_VERSION:"review-v1",LEGAL_CONTRACT_TERMS_DE:"Prüftext",LEGAL_CONTRACT_TERMS_EN:"Review text"})).toBe(true);
 });
});
