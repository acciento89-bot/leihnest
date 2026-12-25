import { createHash } from "node:crypto";
import nodemailer from "nodemailer";
import { db } from "@/lib/db";
import { parseConsumerRequest, receiptText, type ConsumerRequestInput } from "./model";

function digest(input:ConsumerRequestInput){return createHash("sha256").update(JSON.stringify(input)).digest("hex");}
export async function persistConsumerRequest(raw:unknown) {
 const input=parseConsumerRequest(raw), hash=digest(input), now=new Date();
 // Atomic idempotency: repeat browser submission returns same receipt only for identical payload.
 const saved=await db.consumerRightsRequest.upsert({
  where:{id:input.requestId},update:{},create:{
   id:input.requestId,inputHash:hash,name:input.name,email:input.email,contract:input.contract,
   kind:input.kind,locale:input.locale,termination:input.kind==="cancellation"?input.termination:null,
   desiredDate:input.kind==="cancellation"?input.desiredDate:null,reason:input.kind==="cancellation"?input.reason:null,
   createdAt:now,receipt:receiptText(input,input.requestId,now),
  }
 });
 if(saved.inputHash!==hash)throw new Error("REQUEST_ID_CONFLICT");
 return saved;
}
function transport(){
 const {LEGAL_SMTP_HOST,LEGAL_SMTP_PORT,LEGAL_SMTP_FROM,LEGAL_SMTP_USER,LEGAL_SMTP_PASSWORD}=process.env;
 if(!LEGAL_SMTP_HOST||!LEGAL_SMTP_PORT||!LEGAL_SMTP_FROM)throw new Error("SMTP_NOT_CONFIGURED");
 const port=Number(LEGAL_SMTP_PORT);
 if(!Number.isInteger(port)||port<1||port>65535)throw new Error("SMTP_NOT_CONFIGURED");
 const loopback=["127.0.0.1","localhost","::1"].includes(LEGAL_SMTP_HOST);
 return nodemailer.createTransport({host:LEGAL_SMTP_HOST,port,secure:port===465,requireTLS:!loopback&&port!==465,
  auth:LEGAL_SMTP_USER&&LEGAL_SMTP_PASSWORD?{user:LEGAL_SMTP_USER,pass:LEGAL_SMTP_PASSWORD}:undefined,
  connectionTimeout:5000,greetingTimeout:5000,socketTimeout:8000});
}
export async function deliverConsumerReceipt(id:string){
 const now=new Date(), retry=new Date(now.getTime()+60_000);
 // Lease before sending; a simultaneous repeat can't send another email.
 const claimed=await db.consumerRightsRequest.updateMany({where:{id,emailSentAt:null,OR:[{nextAttemptAt:null},{nextAttemptAt:{lte:now}}]},
  data:{nextAttemptAt:retry,emailAttempts:{increment:1}}});
 if(!claimed.count)return Boolean((await db.consumerRightsRequest.findUnique({where:{id},select:{emailSentAt:true}}))?.emailSentAt);
 const entry=await db.consumerRightsRequest.findUniqueOrThrow({where:{id}});
 try{
  // Restrict SMTP envelope to validated email address and configured send-only mailbox.
  const result=await transport().sendMail({from:process.env.LEGAL_SMTP_FROM,to:entry.email,
   subject:entry.locale==="de"?"LeihNest – Eingangsbestätigung":"LeihNest – acknowledgement of receipt",text:entry.receipt});
  if(!result.accepted?.length)throw new Error("SMTP_NOT_ACCEPTED");
  await db.consumerRightsRequest.update({where:{id},data:{emailSentAt:new Date(),nextAttemptAt:null}});
  return true;
 }catch{
  // Persistent request remains recoverable and operator queue reports pending delivery.
  return false;
 }
}
