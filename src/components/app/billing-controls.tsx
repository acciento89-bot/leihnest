"use client";
import { ConsumerRightsLinks } from "@/components/consumer-rights/links";

import { useState } from "react";
import type { WorkspaceLocale } from "@/features/workspace/workspace";

type Snapshot={
  status:string;
  interval:"MONTH"|"YEAR"|null;
  currentPeriodEnd:string|null;
  cancelAtPeriodEnd:boolean;
  plus:boolean;
  awaitingConfirmation?:boolean;
};

const copy={
  de:{
    title:"LeihNest Plus",free:"Kostenlos",plus:"Plus",owner:"Die Abrechnung wird von der verantwortlichen Person verwaltet.",
    monthly:"4,99 € / Monat",yearly:"39,99 € / Jahr",upgrade:"Auf Plus wechseln",manage:"Abo verwalten",
    working:"Wird geöffnet…",error:"Die Abrechnung konnte nicht geöffnet werden. Bitte versuche es erneut.",
    benefits:"Bis zu 5 Bilder je Gegenstand, CSV-Exporte und erweiterte Gruppenstatistiken.",
    renewal:"Nächste Abrechnung",ends:"Läuft aus am",
  },
  en:{
    title:"LeihNest Plus",free:"Free",plus:"Plus",owner:"Billing is managed by the group owner.",
    monthly:"€4.99 / month",yearly:"€39.99 / year",upgrade:"Upgrade to Plus",manage:"Manage subscription",
    working:"Opening…",error:"Billing could not be opened. Please try again.",
    benefits:"Up to 5 images per item, CSV exports and enhanced group analytics.",
    renewal:"Next billing date",ends:"Ends on",
  },
} as const;

async function open(url:string,body?:unknown){
  const response=await fetch(url,{method:"POST",headers:body?{"Content-Type":"application/json"}:undefined,body:body?JSON.stringify(body):undefined});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok||typeof payload.url!=="string")throw new Error(payload.error||"BILLING_ERROR");
  window.location.assign(payload.url);
}

export function BillingControls({locale,canManage,snapshot,billingState,checkoutReady=false,yearlyReady=false,termsVersion="",terms=""}:{locale:WorkspaceLocale;canManage:boolean;snapshot:Snapshot|null;billingState?:string;checkoutReady?:boolean;yearlyReady?:boolean;termsVersion?:string;terms?:string}){
  const t=copy[locale];const [interval,setInterval]=useState<"month"|"year">("month");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  const plus=Boolean(snapshot?.plus);
  const [acceptedTerms,setAcceptedTerms]=useState(false),[earlyStart,setEarlyStart]=useState(false),[acknowledgedPayment,setAcknowledgedPayment]=useState(false);
  async function run(action:"checkout"|"portal"){
    setBusy(true);setError("");
    try{
      if(action==="checkout")await open("/api/billing/checkout",{interval,consent:{locale,acceptedTerms,earlyStart,acknowledgedPayment,termsVersion}});
      else await open("/api/billing/portal");
    }catch{setError(t.error);setBusy(false);}
  }
  const date=snapshot?.currentPeriodEnd?new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(new Date(snapshot.currentPeriodEnd)):null;
  return <section className="ws-panel ws-billing-panel" id="billing"><div className="ws-billing-head"><div><p className="ws-eyebrow">{t.title}</p><h2>{plus?t.plus:t.free}</h2></div><span className={plus?"ws-plan-badge is-plus":"ws-plan-badge"}>{plus?"PLUS":"FREE"}</span></div>
    <p className="ws-muted">{t.benefits}</p>
    {billingState==="confirming"&&<p className="ws-note">{locale==="de"?"Zahlung wird bestätigt. Plus wird nach dem Stripe-Webhook aktiviert.":"Payment is being confirmed. Plus activates after the Stripe webhook."}</p>}
    {billingState==="cancelled"&&<p className="ws-note">{locale==="de"?"Der Bezahlvorgang wurde abgebrochen.":"Checkout was cancelled."}</p>}
    {plus&&date&&<p className="ws-billing-date"><strong>{snapshot?.cancelAtPeriodEnd?t.ends:t.renewal}:</strong> {date}</p>}
    {snapshot?.awaitingConfirmation&&<p className="ws-note">{locale==="de"?"Die Vertragsbestätigung wird verarbeitet; Plus startet erst nach der Bestätigung.":"The contract confirmation is being processed; Plus starts after confirmation."}</p>}
    {canManage?(plus||snapshot?.awaitingConfirmation)?<button className="ws-button" type="button" disabled={busy} onClick={()=>void run("portal")}>{busy?t.working:t.manage}</button>:<div className="ws-billing-upgrade">
      <label><input type="radio" name="billing-interval" checked={interval==="month"} onChange={()=>setInterval("month")}/><span>{t.monthly}</span></label>
      <label><input type="radio" name="billing-interval" disabled={!yearlyReady} checked={interval==="year"} onChange={()=>setInterval("year")}/><span>{t.yearly}</span></label>
      <p className="ws-note">{locale==="de"?"Bitte Vertragsinformationen und Widerrufsbelehrung vor dem Kauf lesen.":"Read the contract and withdrawal information before purchasing."}</p>{!checkoutReady&&<p className="ws-note">{locale==="de"?"Neue Plus-Abschlüsse sind derzeit nicht verfügbar. Bestehende Abos bleiben unberührt.":"New Plus subscriptions are currently unavailable. Existing subscriptions are unaffected."}</p>}{!yearlyReady&&<p className="ws-note">{locale==="de"?"Neue Jahresabschlüsse sind bis zur Überprüfung der Verlängerungsbedingungen gesperrt.":"New annual subscriptions are blocked pending renewal-term review."}</p>}
      {checkoutReady&&<div className="grid gap-3"><pre className="max-w-full whitespace-pre-wrap break-words rounded bg-white p-3 text-sm">{terms}</pre>
      <label><input type="checkbox" checked={acceptedTerms} onChange={event=>setAcceptedTerms(event.target.checked)}/>{locale==="de"?"Ich habe die Vertragsinformationen und Widerrufsbelehrung zur Kenntnis genommen und akzeptiere die Vertragsbedingungen.":"I have reviewed the contract information and withdrawal instructions and accept the terms."}</label>
      <label><input type="checkbox" checked={earlyStart} onChange={event=>setEarlyStart(event.target.checked)}/>{locale==="de"?"Ich verlange ausdrücklich, dass die Dienstleistung vor Ablauf der Widerrufsfrist beginnt.":"I expressly request that the service starts before my withdrawal period expires."}</label>
      <label><input type="checkbox" checked={acknowledgedPayment} onChange={event=>setAcknowledgedPayment(event.target.checked)}/>{locale==="de"?"Bei Widerruf kann ich für bereits erbrachte Leistungen anteilig zahlungspflichtig sein, soweit gesetzlich erforderlich. Mein gesetzliches Widerrufsrecht bleibt unberührt.":"If I withdraw I may owe a proportionate amount for services already performed where legally required. My statutory withdrawal right remains unaffected."}</label></div>}
      <button className="ws-button" type="button" disabled={busy||!checkoutReady||!acceptedTerms||!earlyStart||!acknowledgedPayment||(interval==="year"&&!yearlyReady)} onClick={()=>void run("checkout")}>{busy?t.working:t.upgrade}</button>
    </div>:<p className="ws-note">{t.owner}</p>}
    <nav className="mt-4 flex flex-wrap gap-3 underline"><ConsumerRightsLinks locale={locale}/></nav>{error&&<p className="ws-feedback ws-error" role="alert">{error}</p>}
  </section>;
}
