import {describe,it,expect,vi} from "vitest";
import {persistContractConfirmation,contractConfirmation} from "./contract-confirmation";
import type Stripe from "stripe";
import type {db} from "@/lib/db";
describe("durable contract confirmation",()=>{
 it("ties reviewed terms and exact Checkout total to the contract confirmation",()=>{
  const text=contractConfirmation("Version: accepted\nReviewed complete terms","de","cs_test","sub_test",new Date("2026-12-25T10:00:00Z"),499,"eur");
  expect(text).toContain("4,99");expect(text).toContain("cs_test");expect(text).toContain("sub_test");expect(text).toContain("Reviewed complete terms");
 });
 it("queues confirmation and reference-only operator notice only for matching checkout consent",async()=>{
  const tx={checkoutConsent:{findUnique:vi.fn().mockResolvedValue({id:"consent",confirmedAt:null,stripeSessionId:"cs_test",groupId:"group",locale:"en",interval:"month",snapshot:"Reviewed contract info",email:"sample@example.invalid"}),update:vi.fn()},consumerMailDelivery:{upsert:vi.fn()}};
  const session={id:"cs_test",metadata:{consumerConsentId:"consent",groupId:"group"},subscription:"sub_test",amount_total:499,currency:"eur"} as unknown as Stripe.Checkout.Session;
  await persistContractConfirmation(tx as unknown as typeof db,session,1790000000);
  expect(tx.checkoutConsent.update).toHaveBeenCalledOnce();
  expect(tx.consumerMailDelivery.upsert).toHaveBeenCalledTimes(2);
  expect(tx.consumerMailDelivery.upsert.mock.calls[0][0].create.body).toContain("Reviewed contract info");
  expect(tx.consumerMailDelivery.upsert.mock.calls[1][0].create.body).toBe("consent");
  tx.consumerMailDelivery.upsert.mockClear();await persistContractConfirmation(tx as unknown as typeof db,{...session,id:"different"} as Stripe.Checkout.Session,1790000000);
  expect(tx.consumerMailDelivery.upsert).toHaveBeenCalledOnce();expect(tx.consumerMailDelivery.upsert.mock.calls[0][0].create.kind).toBe("contract_operator");expect(tx.consumerMailDelivery.upsert.mock.calls[0][0].create.body).toBe("consent");
 });
});
