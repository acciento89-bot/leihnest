import { canonicalRecipient,hmacSecret } from "./hardening";
import { z } from "zod";

const common=z.object({
  requestId:z.string().uuid(),
  locale:z.enum(["de","en"]),
  name:z.string().trim().min(2).max(150),
  email:z.string().transform((value,ctx)=>{try{return canonicalRecipient(value)}catch{ctx.addIssue({code:"custom",message:"Invalid mailbox"});return z.NEVER}}),
  contract:z.string().trim().min(1).max(500),
});
const date=z.string().refine(v=>v===""||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v));
const declaration=z.discriminatedUnion("kind",[
  common.extend({kind:z.literal("withdrawal")}),
  common.extend({kind:z.literal("cancellation"),termination:z.enum(["ordinary","extraordinary"]),desiredDate:date.default(""),reason:z.string().trim().max(1000).default("")}),
]).superRefine((entry,context)=>{
  if(entry.kind==="cancellation"&&entry.termination==="extraordinary"&&!entry.reason)context.addIssue({code:"custom",path:["reason"],message:"Reason required"});
});
export type ConsumerRequestInput=z.infer<typeof declaration>;
export const parseConsumerRequest=(data:unknown)=>declaration.parse(data);

export function receiptText(input:ConsumerRequestInput,reference:string,received:Date){
 const de=input.locale==="de";
 const lines=[
  de?"LeihNest – Eingangsbestätigung":"LeihNest – acknowledgement of receipt",
  (de?"Vorgangsnummer: ":"Reference: ")+reference,
  (de?"Eingang (UTC): ":"Received (UTC): ")+received.toISOString(),
  (de?"Name: ":"Name: ")+input.name,
  (de?"E-Mail: ":"Email: ")+input.email,
  (de?"Vertrag: ":"Contract: ")+input.contract,
  (de?"Erklärung: ":"Declaration: ")+(input.kind==="withdrawal"?(de?"Widerruf":"Withdrawal"):(de?"Kündigung":"Cancellation")),
 ];
 if(input.kind==="cancellation"){
  lines.push((de?"Art: ":"Type: ")+(input.termination==="ordinary"?(de?"ordentlich":"ordinary"):(de?"außerordentlich":"extraordinary")));
  lines.push((de?"Gewünschter Beendigungszeitpunkt: ":"Requested termination date: ")+(input.desiredDate||(de?"zum frühestmöglichen Zeitpunkt":"earliest possible date")));
  if(input.reason)lines.push((de?"Grund: ":"Reason: ")+input.reason);
 }
 lines.push("",de?"Deine Erklärung ist eingegangen. Diese Eingangsbestätigung dokumentiert die abgegebene Erklärung; die Prüfung des Vertrags und gegebenenfalls des wirksamen Beendigungszeitpunkts erfolgt gesondert.":"Your declaration has been received. This confirms its content and receipt; the contract and any effective termination date will be reviewed separately.");
 return lines.join("\n");
}
// Explicit operations gate: no new consumer checkout until contact and monitored delivery configured.
export type LegalEnv=Record<string,string|undefined>;
export function verifiedBusinessPhone(env:LegalEnv=process.env){
 const number=env.BUSINESS_PHONE?.trim()||"";
 return /^\+?[\d\s()/-]{7,30}$/.test(number)&&number.replace(/\D/g,"").length>=7?number:"";
}
export function legalCheckoutReady(env:LegalEnv=process.env){
 const number=verifiedBusinessPhone(env);
 const port=Number(env.LEGAL_SMTP_PORT);
 let operatorReady=false;try{canonicalRecipient(env.LEGAL_OPERATOR_EMAIL||"");canonicalRecipient(env.LEGAL_SMTP_FROM||"");hmacSecret(env);operatorReady=true}catch{}
 return env.LEGAL_CHECKOUT_APPROVED==="true"&&env.LEGAL_OPERATOR_QUEUE_MONITORED==="true"&&env.LEGAL_CONTRACT_CONFIRMATION_READY==="true"&&operatorReady
  &&Boolean(env.LEGAL_TERMS_VERSION?.trim()&&env.LEGAL_CONTRACT_TERMS_DE?.trim()&&env.LEGAL_CONTRACT_TERMS_EN?.trim())
  &&Boolean(number)
  &&Boolean(env.LEGAL_SMTP_HOST?.trim())&&Number.isInteger(port)&&port>0&&port<=65535
  &&((["127.0.0.1","localhost","::1"].includes(env.LEGAL_SMTP_HOST||"")&&env.LEGAL_LOCAL_SMTP_TEST==="true") || Boolean(env.LEGAL_SMTP_USER&&env.LEGAL_SMTP_PASSWORD));
}
