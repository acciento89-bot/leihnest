"use client";
import { useRef,useState,type FormEvent } from "react";
type Receipt={id:string;receipt:string;receivedAt:string;emailSent:boolean};
type Kind="withdrawal"|"cancellation";
const copy={
 de:{name:"Vor- und Nachname",email:"E-Mail für die Eingangsbestätigung",contract:"Vertrag (z. B. Abo, Rechnungsnummer, Gruppenname)",kind:"Art der Kündigung",ordinary:"Ordentliche Kündigung",extraordinary:"Außerordentliche Kündigung",date:"Gewünschtes Vertragsende (optional)",dateHint:"Leer lassen: zum frühestmöglichen Zeitpunkt.",reason:"Begründung (bei außerordentlicher Kündigung erforderlich)",sendCancel:"Jetzt kündigen",sendWithdraw:"Widerruf bestätigen",working:"Wird übermittelt…",failed:"Die Erklärung konnte noch nicht übermittelt werden. Bitte erneut versuchen oder per E-Mail an contact@kamilunavo.com senden.",success:"Erklärung eingegangen",mail:"Die Eingangsbestätigung wurde an das E-Mail-System übergeben.",pending:"Deine Erklärung wurde gespeichert. Die E-Mail-Zustellung steht noch aus; bitte speichere den Beleg.",save:"Eingangsbestätigung speichern",intro:"Du benötigst dafür kein LeihNest-Konto. Die Angaben dienen nur dazu, deine Erklärung und den betroffenen Vertrag zuzuordnen. Bitte sende keine Kartendaten oder Passwörter."},
 en:{name:"Full name",email:"Email for acknowledgement",contract:"Contract (e.g. subscription, invoice number, group name)",kind:"Type of cancellation",ordinary:"Ordinary cancellation",extraordinary:"Extraordinary cancellation",date:"Requested contract end date (optional)",dateHint:"Leave blank for the earliest possible date.",reason:"Reason (required for extraordinary cancellation)",sendCancel:"Cancel now",sendWithdraw:"Confirm withdrawal",working:"Submitting…",failed:"Your declaration has not yet been submitted. Please try again or email contact@kamilunavo.com.",success:"Declaration received",mail:"The acknowledgement has been handed to the email system.",pending:"Your declaration is saved. Email delivery is pending; please save the receipt.",save:"Save acknowledgement",intro:"You do not need a LeihNest account. These details are only used to identify your declaration and the contract. Do not send card details or passwords."}
} as const;
export function ConsumerRequestForm({locale,kind}:{locale:"de"|"en";kind:Kind}){
 const t=copy[locale];
 const requestId=useRef<string|null>(null), payloadFingerprint=useRef<string|null>(null);
 const [termination,setTermination]=useState<"ordinary"|"extraordinary">("ordinary");
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[receipt,setReceipt]=useState<Receipt|null>(null);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  const form=new FormData(event.currentTarget);
  const fields={locale,kind,name:form.get("name"),email:form.get("email"),contract:form.get("contract"),...(kind==="cancellation"?{termination,desiredDate:form.get("desiredDate")||"",reason:form.get("reason")||""}:{})};
  const hash=JSON.stringify(fields);
  if(!requestId.current||payloadFingerprint.current!==hash){requestId.current=crypto.randomUUID();payloadFingerprint.current=hash;}
  setBusy(true);setError(false);
  try{
   const response=await fetch("/api/consumer-rights",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({requestId:requestId.current,...fields})});
   if(!response.ok)throw new Error("REQUEST_FAILED");
   const result:Receipt=await response.json();setReceipt(result);
  }catch{setError(true);}finally{setBusy(false);}
 }
 function save(){
  if(!receipt)return;const url=URL.createObjectURL(new Blob([receipt.receipt],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=`LeihNest-${receipt.id}.txt`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const field="w-full rounded border border-[var(--line)] bg-white p-3 font-normal";
 return receipt?<section className="mt-8 rounded border border-[var(--line)] bg-white p-6" aria-live="polite">
  <h2 className="text-2xl font-bold">{t.success}</h2><p className="mt-3">{receipt.emailSent?t.mail:t.pending}</p>
  <pre className="mt-4 whitespace-pre-wrap break-words rounded bg-[var(--background)] p-4 text-sm">{receipt.receipt}</pre>
  <button type="button" className="mt-5 rounded bg-[var(--accent)] px-5 py-3 font-bold text-[var(--accent-ink)]" onClick={save}>{t.save}</button>
 </section>:<form className="mt-8 grid gap-5 rounded border border-[var(--line)] bg-white p-6 sm:p-8" onSubmit={submit}>
  <p>{t.intro}</p>
  <label className="grid gap-2 font-semibold">{t.name}<input className={field} name="name" autoComplete="name" required maxLength={150} minLength={2}/></label>
  <label className="grid gap-2 font-semibold">{t.email}<input className={field} name="email" type="email" autoComplete="email" required maxLength={254}/></label>
  <label className="grid gap-2 font-semibold">{t.contract}<textarea className={field} name="contract" rows={3} required maxLength={500}/></label>
  {kind==="cancellation"&&<>
   <label className="grid gap-2 font-semibold">{t.kind}<select className={field} name="termination" value={termination} onChange={event=>setTermination(event.target.value as "ordinary"|"extraordinary")}><option value="ordinary">{t.ordinary}</option><option value="extraordinary">{t.extraordinary}</option></select></label>
   <label className="grid gap-2 font-semibold">{t.date}<input className={field} name="desiredDate" type="date"/><small className="font-normal">{t.dateHint}</small></label>
   {termination==="extraordinary"&&<label className="grid gap-2 font-semibold">{t.reason}<textarea className={field} name="reason" maxLength={1000} rows={3} required/></label>}
  </>}
  {error&&<p role="alert" className="rounded border border-red-400 bg-red-50 p-4 text-red-900">{t.failed}</p>}
  <button className="justify-self-start rounded bg-[var(--accent)] px-5 py-3 font-bold text-[var(--accent-ink)]" type="submit" disabled={busy}>{busy?t.working:kind==="cancellation"?t.sendCancel:t.sendWithdraw}</button>
 </form>;
}
