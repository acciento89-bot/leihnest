import { MarketingHeader, MarketingFooter } from "@/components/site/marketing-shell";
import { BUSINESS_CONTACT_PHONE } from "@/lib/business-contact";
import Link from "next/link";
import { ContactForm } from "@/components/site/contact-form";

import { publicMetadata } from "@/lib/public-metadata";

export const metadata = publicMetadata(
  "/kontakt",
  "Kontakt und Hilfe",
  "Fragen zu LeihNest, deinem Konto oder Datenschutz? Hier findest du die Kontaktmöglichkeiten von Kamilunavo und das Kontaktformular."
);

export default function Kontakt() {
  return (
    <div className="material-document"><MarketingHeader locale="de"/><main className="mx-auto max-w-3xl px-6 py-16">
      <Link href="/" className="text-sm font-semibold text-[var(--brand)]">← Zurück zu LeihNest</Link>
      <p className="mt-10 text-sm font-semibold uppercase tracking-[0.18em] text-[var(--brand)]">Kontakt</p>
      <h1 className="mt-3 text-4xl font-bold">Wie können wir helfen?</h1>
      <p className="mt-4 max-w-2xl leading-7 text-[var(--muted)]">Für Fragen zu LeihNest, deinem Konto, Datenschutz oder zur Nutzung des Dienstes erreichst du Kamilunavo telefonisch, per E-Mail oder über das Kontaktformular.</p>

      <section className="mt-10 rounded-3xl bg-[var(--surface-soft)] p-6 sm:p-8">
        <h2 className="text-xl font-bold">Direkter Kontakt</h2>
        <p className="mt-3 leading-7">Piotr Kaminski – Kamilunavo<br /><a className="font-semibold text-[var(--brand-dark)] underline" href="mailto:contact@kamilunavo.com">contact@kamilunavo.com</a><br />Telefon: <a href={BUSINESS_CONTACT_PHONE.href}>{BUSINESS_CONTACT_PHONE.display}</a></p>
        <p className="mt-3 leading-7">Anrufe werden von einem KI-Telefonassistenten entgegengenommen. Für direkten schriftlichen Kontakt nutze unsere E-Mail oder das Kontaktformular. <Link href="/datenschutz" className="underline">Datenschutz</Link>.</p>
        <p lang="en" className="mt-2 leading-7">Calls are handled by an AI phone assistant. For direct written contact, use email or the contact form. <Link href="/datenschutz" className="underline">Privacy information</Link>.</p>
      </section>

      <ContactForm />

      <nav className="mt-12 flex flex-wrap gap-5 border-t border-[var(--line)] pt-6 text-sm font-semibold">
        <Link href="/impressum">Impressum</Link>
        <Link href="/datenschutz">Datenschutz</Link>
      </nav>
    </main><MarketingFooter locale="de"/></div>
  );
}
