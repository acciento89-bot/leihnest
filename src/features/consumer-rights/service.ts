import { db } from "@/lib/db";
import { parseConsumerRequest,receiptText } from "./model";
import { requestFingerprint,hmacSecret } from "./hardening";
import { deliverMail } from "../../../scripts/consumer-mail.mjs";

export async function persistConsumerRequest(raw:unknown) {
 const input=parseConsumerRequest(raw), hash=requestFingerprint(input.requestId,input,hmacSecret()), now=new Date();
 return db.$transaction(async tx=>{
  const saved=await tx.consumerRightsRequest.upsert({
   where:{id:input.requestId},update:{},create:{
    id:input.requestId,inputHash:hash,name:input.name,email:input.email,contract:input.contract,
    kind:input.kind,locale:input.locale,termination:input.kind==="cancellation"?input.termination:null,
    desiredDate:input.kind==="cancellation"?input.desiredDate:null,reason:input.kind==="cancellation"?input.reason:null,
    createdAt:now,receipt:receiptText(input,input.requestId,now),
   }
  });
  if(saved.inputHash!==hash)throw new Error("REQUEST_ID_CONFLICT");
  await tx.consumerMailDelivery.upsert({where:{id:saved.id+":receipt"},update:{},create:{
   id:saved.id+":receipt",reference:saved.id,kind:"receipt",recipient:saved.email,locale:saved.locale,
   subject:saved.locale==="de"?"LeihNest – Eingangsbestätigung":"LeihNest – acknowledgement of receipt",body:saved.receipt,
  }});
  await tx.consumerMailDelivery.upsert({where:{id:saved.id+":operator"},update:{},create:{
   id:saved.id+":operator",reference:saved.id,kind:"operator",locale:"de",subject:"LeihNest – Vorgangsreferenz",body:saved.id,
  }});
  return saved;
 });
}
export async function deliverConsumerReceipt(id:string){return (await deliverMail(id+":receipt")).sent;}
