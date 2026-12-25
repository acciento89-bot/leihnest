import { createHmac } from "node:crypto";
import { z } from "zod";
export type LegalEnvironment=Record<string,string|undefined>;
export function canonicalRecipient(value:string){
 const trimmed=value.trim();
 if(trimmed.length>254||/[\r\n\s<>,;:"()\\]/.test(trimmed))throw new Error("INVALID_EMAIL");
 const [local,domain,...rest]=trimmed.split("@");
 if(rest.length||!local||!domain||local.length>64||local.startsWith(".")||local.endsWith(".")||local.includes("..")||
 !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)||!/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(domain))throw new Error("INVALID_EMAIL");
 return local+"@"+domain.toLowerCase();
}
export function hmacSecret(env:LegalEnvironment=process.env){const key=env.LEGAL_REQUEST_HMAC_SECRET;if(!key||key.length<32)throw new Error("HMAC_NOT_CONFIGURED");return key;}
export function requestFingerprint(id:string,input:unknown,secret=hmacSecret()){
 if(secret.length<32)throw new Error("HMAC_NOT_CONFIGURED");
 return createHmac("sha256",secret).update(JSON.stringify([id,input])).digest("hex");
}
export function validIsoDate(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;}
export function verifiedResolution(kind:string,date:string,note:string,locale:string,reference:string,created:string){
 if(!note.trim()||note.length>1000||!["cancellation","withdrawal"].includes(kind)||(kind==="cancellation"&&!validIsoDate(date)))throw new Error("VERIFIED_RESOLUTION_REQUIRED");
 const de=locale==="de";
 return [de?"LeihNest – Bestätigung der Vertragsbearbeitung":"LeihNest – contract processing confirmation",
  (de?"Vorgang: ":"Reference: ")+reference,(de?"Bearbeitungszeit (UTC): ":"Processed (UTC): ")+created,
  kind==="cancellation"?(de?"Bestätigtes Vertragsende: ":"Confirmed contract termination date: ")+date:(de?"Der Widerruf wurde bearbeitet.":"The withdrawal has been processed.")].join("\n");
}
export function annualCheckoutReady(env:LegalEnvironment=process.env){return env.LEGAL_YEARLY_RENEWAL_APPROVED==="true";}
export const checkoutConsentSchema=z.object({locale:z.enum(["de","en"]),acceptedTerms:z.literal(true),earlyStart:z.literal(true),acknowledgedPayment:z.literal(true),termsVersion:z.string().optional()});
export function checkoutConsentSnapshot(raw:unknown,interval:"month"|"year",env:LegalEnvironment=process.env){
 const input=checkoutConsentSchema.parse(raw);
 const version=env.LEGAL_TERMS_VERSION?.trim(),terms=input.locale==="de"?env.LEGAL_CONTRACT_TERMS_DE:env.LEGAL_CONTRACT_TERMS_EN;
 if(!version||!terms?.trim()||terms.length>40_000||(input.termsVersion&&input.termsVersion!==version))throw new Error("CONTRACT_TERMS_UNAVAILABLE");
 const de=input.locale==="de";
 return [(de?"Vertragsinformationen Version: ":"Contract information version: ")+version,
  (de?"Gewählter Tarif: ":"Selected interval: ")+(interval==="month"?(de?"Monat":"Month"):(de?"Jahr":"Year")),terms.trim(),
  de?"Ich habe die Vertragsinformationen und Widerrufsbelehrung zur Kenntnis genommen und akzeptiere die Vertragsbedingungen. Ich verlange ausdrücklich den Beginn der Dienstleistung vor Ablauf der Widerrufsfrist. Bei Widerruf kann ich für bereits erbrachte Leistungen anteilig zahlungspflichtig sein, soweit gesetzlich erforderlich. Mein gesetzliches Widerrufsrecht bleibt unberührt.":"I have reviewed the contract information and withdrawal instructions and accept the terms. I expressly request service to begin before the withdrawal period expires. If I withdraw, I may owe a proportionate amount for services already performed where statutory conditions are met. My statutory withdrawal right remains unaffected."].join("\n\n");
}
