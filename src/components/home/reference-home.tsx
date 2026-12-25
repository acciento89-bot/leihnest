import { ConsumerRightsLinks } from "@/components/consumer-rights/links";
import Link from "next/link";
import { homeCopy, type HomeLocale } from "./copy";
import { HomeIcon, type HomeIconName } from "./icons";
import { InventoryPreview, CalendarPreview } from "./preview";
import "./reference-home.css";
import "./pricing.css";

const audienceIcons: HomeIconName[] = ["people", "home", "school", "church", "people", "theatre"];

function Brand() {
  return <span className="lh-brand">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/images/leihnest-home/nest-logo.png" width={40} height={43} alt="" />
    <strong>LeihNest</strong>
  </span>;
}

export function ReferenceHome({ locale }: { locale: HomeLocale }) {
  const t = homeCopy[locale];
  const login = locale === "de" ? "/login" : "/login?lang=en";
  const register = locale === "de" ? "/register" : "/register?lang=en";
  const pricing = locale === "de" ? "/preise" : "/en/pricing";
  const featureDetails = locale === "de"
    ? ["/funktionen#inventar", "/funktionen#reservierungen", "/funktionen#rueckgaben"]
    : ["/en/features#inventory", "/en/features#reservations", "/en/features#returns"];

  return <div className="lh-home" lang={locale}>
    <a className="lh-skip" href="#home-main">{t.skip}</a>
    <main id="home-main">
      <section className="lh-hero" aria-labelledby="home-title">
        <header className="lh-header">
          <Link href={locale === "de" ? "/" : "/en"} aria-label="LeihNest"><Brand /></Link>
          <nav className="lh-nav" aria-label={locale === "de" ? "Hauptnavigation" : "Main navigation"}>
            <a href="#funktionen">{t.features}</a><a href="#ablauf">{t.how}</a><Link href={pricing}>{t.pricing}</Link><Link href="/kontakt">{t.contact}</Link>
          </nav>
          <div className="lh-header-right"><nav className="lh-languages" aria-label={locale === "de" ? "Sprache" : "Language"}>
            <Link href="/" lang="de" aria-current={locale === "de" ? "page" : undefined}>DE</Link>
            <Link href="/en" lang="en" aria-current={locale === "en" ? "page" : undefined}>EN</Link>
          </nav><Link className="lh-button lh-header-login" href={login}>{t.login}</Link></div>
        </header>
        <div className="lh-copy">
          <h1 id="home-title">{locale === "de" ? "Euer Bestand." : "Your collection."}<br />{locale === "de" ? "Euer LeihNest." : "Your LeihNest."}</h1>
          <div className="lh-copy-message"><p className="lh-tagline">{locale === "de" ? "Gemeinsam nutzen. Einfach organisiert." : "Share together. Stay organised."}</p>
            <p className="lh-description">{t.description}</p></div>
          <div className="lh-hero-actions"><Link className="lh-button" href={register}>{locale === "de" ? "Kostenlos starten" : "Start for free"}<HomeIcon name="arrow" /></Link>
            <a className="lh-play" href="#ablauf">{t.how}<HomeIcon name="chevron" /></a></div>
        </div>
        <div className="lh-product-stage">
          <InventoryPreview locale={locale} />
          <aside className="lh-process" aria-label={t.how}>
            {(locale === "de" ? [["Reservieren","Benötigte Dinge rechtzeitig sichern."],["Freigeben","Anfragen für eure Gruppe prüfen."],["Ausgeben","Gegenstände unkompliziert übergeben."],["Zurücknehmen","Rückgaben zuverlässig dokumentieren."]] : [["Reserve","Secure what you need in advance."],["Approve","Review requests for your group."],["Hand over","Record items going out."],["Return","Keep track of returned items."]]).map(([title, detail], i) =>
              <div key={title}><span><HomeIcon name={(["calendar","check","box","return"] as const)[i]} /></span><div><h2>{title}</h2><p>{detail}</p></div></div>)}
          </aside>
        </div>
        <div className="lh-trust-strip"><span><HomeIcon name="lock" />{locale === "de" ? "Privater Gruppenbereich" : "Private group workspace"}</span><span>{locale === "de" ? "Klare Rollen" : "Clear roles"}</span><span>{locale === "de" ? "Keine Werbung" : "No advertising"}</span><span>{locale === "de" ? "Kein öffentlicher Marktplatz" : "Not a public marketplace"}</span></div>
      </section>
      <section className="lh-audiences" id="zielgruppen" aria-label={locale === "de" ? "Fuer wen ist LeihNest?" : "Who LeihNest is for"}>
        <h2>{locale === "de" ? "Für gemeinsam genutzte Dinge" : "For things you share"}</h2><p>{t.audienceIntro}</p><div>{t.audiences.map((name, index) => <span key={name}><HomeIcon name={audienceIcons[index]} />{name}</span>)}
          <span><b aria-hidden="true">&middot;&middot;&middot;</b>{t.more}</span></div>
      </section>
      <section className="lh-features" id="funktionen" aria-label={t.features}>
        {t.featuresList.map(([title, description], index) => <article key={title}>
          <span className="lh-round-icon"><HomeIcon name={( ["box", "calendar", "return"] as const )[index]} /></span>
          <div><h2>{title}</h2><p>{description}</p><Link href={featureDetails[index]}>{t.learn}<HomeIcon name="arrow" /></Link></div>
        </article>)}
      </section>
      <section className="lh-calendar-section"><div><p className="lh-eyebrow">{t.demo}</p><h2>{locale === "de" ? "Reservierungen im Blick" : "Reservations at a glance"}</h2><p>{locale === "de" ? "Hier könnt ihr den Beispielkalender erkunden. Echte Reservierungen verwaltet ihr in eurer Gruppe." : "Explore the sample calendar. Manage real reservations inside your own group."}</p></div><CalendarPreview locale={locale} /></section>
      <section className="lh-how" id="ablauf" aria-labelledby="how-title">
        <div className="lh-how-heading"><p className="lh-eyebrow">{t.stepsEyebrow}</p><h2 id="how-title">{t.how}</h2></div>
        <div className="lh-steps">{t.steps.map(([title, description], index) => <article key={title} id={`step-${index + 1}`}>
          <span>{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div>
        </article>)}</div>
      </section>
      <section className="lh-pricing" id="preise" aria-labelledby="pricing-title">
        <div className="lh-pricing-copy">
          <p className="lh-eyebrow">{t.pricingEyebrow}</p>
          <h2 id="pricing-title">{t.pricingTitle}</h2>
          <p>{t.pricingIntro}</p>
          <Link className="lh-button" href={pricing}>{t.pricingCta}<HomeIcon name="arrow" /></Link>
        </div>
        <div className="lh-pricing-cards">
          <article>
            <span className="lh-plan-label">{t.freePlan}</span>
            <strong className="lh-plan-price">{t.freePrice}</strong>
            <p>{t.freeDetail}</p>
          </article>
          <article className="lh-plan-plus">
            <span className="lh-plan-label">{t.plusPlan}</span>
            <strong className="lh-plan-price">{t.plusMonthly}</strong>
            <small>{t.plusYearly}</small>
            <p>{t.plusDetail}</p>
          </article>
        </div>
      </section>
    </main>
    <footer className="lh-footer"><Link href={locale === "de" ? "/" : "/en"}><Brand /></Link><p>{t.footer}</p>
      <nav aria-label={locale === "de" ? "Weitere Informationen" : "Further information"}><Link href={locale === "de" ? "/funktionen" : "/en/features"}>{t.features}</Link><Link href={pricing}>{t.pricing}</Link><Link href="/datenschutz">{t.privacy}</Link>
        <Link href="/impressum">{t.legal}</Link><Link href="/kontakt">{t.help}</Link><Link href="/kontakt">{t.contact}</Link>
        <ConsumerRightsLinks locale={locale}/><Link href={register}>{t.register}</Link><Link href={locale === "de" ? "/bildnachweise" : "/bildnachweise?lang=en"}>{t.credits}</Link></nav>
      <details className="lh-credits"><summary>{t.credits}</summary><p>{t.creditText}</p><p>{t.demoHint}</p></details>
    </footer>
  </div>;
}
