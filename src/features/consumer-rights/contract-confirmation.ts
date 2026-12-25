import type Stripe from "stripe";
import type { db } from "@/lib/db";
export function contractConfirmation(snapshot:string,locale:string,sessionId:string,subscriptionId:string,when:Date,amount:number|null,currency:string|null){
 const de=locale==="de";
 const price=amount!==null&&currency?new Intl.NumberFormat(locale,{style:"currency",currency:currency.toUpperCase()}).format(amount/100):(de?"Noch nicht im Checkout-Ereignis angegeben":"Not provided in the checkout event");
 return [de?"LeihNest – Vertragsbestätigung":"LeihNest – contract confirmation",
  (de?"Checkout-Referenz: ":"Checkout reference: ")+sessionId,
  (de?"Abonnement: ":"Subscription: ")+subscriptionId,
  (de?"Vertragsschluss (UTC): ":"Conclusion (UTC): ")+when.toISOString(),
  (de?"Gesamtbetrag laut Checkout: ":"Checkout total: ")+price,
  "",snapshot].join("\n");
}
// Called only within an existing verified Stripe webhook DB transaction.
// No Stripe call, refund, cancellation or payment action.
export async function persistContractConfirmation(tx:typeof db,session:Stripe.Checkout.Session,created:number){
 const id=session.metadata?.consumerConsentId;
 if(!id)return; // Existing contracts were not created in this workflow.
 const consent=await tx.checkoutConsent.findUnique({where:{id}});
 if(!consent||consent.stripeSessionId!==session.id||consent.groupId!==session.metadata?.groupId){
  // Do not disclose a contract or activate service for an unmatched session.
  await tx.consumerMailDelivery.upsert({where:{id:id+":contract-mismatch"},update:{},create:{id:id+":contract-mismatch",reference:id,kind:"contract_operator",locale:"de",subject:"LeihNest – Vorgangsreferenz",body:id}});
  return;
 }
 if(consent.confirmedAt)return;
 const sub=typeof session.subscription==="string"?session.subscription:session.subscription?.id;
 if(!sub)throw new Error("CONTRACT_CONFIRMATION_SUBSCRIPTION_REQUIRED");
 const date=new Date(created*1000),amount=session.amount_total??null,currency=session.currency??null;
 const matches=currency==="eur"&&amount===(consent.interval==="month"?499:consent.interval==="year"?3999:-1);
 const discrepancy=consent.locale==="de"?"Der gemeldete Checkout-Gesamtbetrag weicht vom veröffentlichten Tarif ab oder konnte nicht geprüft werden. Der Vorgang wird manuell geprüft; die Freischaltung bleibt bis zur Klärung ausgesetzt.":"The reported checkout total differs from the published plan or could not be verified. The case requires manual review; activation remains suspended.";
 const body=contractConfirmation(consent.snapshot,consent.locale,session.id,sub,date,amount,currency)+(matches?"":"\n\n"+discrepancy);
 await tx.checkoutConsent.update({where:{id},data:{confirmedAt:date,stripeSubscriptionId:sub,confirmedPriceMinor:amount,currency,confirmation:body}});
 await tx.consumerMailDelivery.upsert({where:{id:id+":contract"},update:{},create:{id:id+":contract",reference:id,kind:"contract",recipient:consent.email,locale:consent.locale,
  subject:consent.locale==="de"?"LeihNest – Vertragsbestätigung":"LeihNest – contract confirmation",body}});
 // Any contract confirmation is visible in the monitored operator queue; operator email carries only reference.
 await tx.consumerMailDelivery.upsert({where:{id:id+":contract-operator"},update:{},create:{id:id+":contract-operator",reference:id,kind:"contract_operator",locale:"de",subject:"LeihNest – Vorgangsreferenz",body:id}});
}
