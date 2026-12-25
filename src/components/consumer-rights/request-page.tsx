import { MarketingHeader,MarketingFooter } from "@/components/site/marketing-shell";
import { ConsumerRequestForm } from "./request-form";
export function ConsumerRightsPage({locale,kind}:{locale:"de"|"en";kind:"cancellation"|"withdrawal"}){
 const en=locale==="en";
 const title=kind==="withdrawal"?(en?"Withdraw from contract":"Vertrag widerrufen"):(en?"Cancel contracts here":"Verträge hier kündigen");
 return <div className="material-document"><MarketingHeader locale={locale}/><main lang={locale} className="mx-auto max-w-3xl px-6 py-10"><p className="text-xs font-bold uppercase tracking-widest">{en?"Consumer rights":"Verbraucherrechte"}</p><h1 className="mt-4 text-4xl font-bold">{title}</h1>
 <ConsumerRequestForm locale={locale} kind={kind}/></main><MarketingFooter locale={locale}/></div>;
}
