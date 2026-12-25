import Link from "next/link";
import Image from "next/image";
import { AuthForm } from "@/components/auth/auth-form";
import { SiteHeader, SiteFooter, RealTrustStrip } from "./site-frame";
import { NestIcon } from "./icons";
import { siteCopy, type SiteLocale } from "./site-copy";
import "./site.css";
export function AuthLayout({ mode, locale, redirectTo }: { mode: "login" | "register"; locale:SiteLocale; redirectTo:string }) {
  const t=siteCopy[locale];const opposite=mode==="login"?"register":"login";
  const switchHref=`/${opposite}?next=${encodeURIComponent(redirectTo)}${locale==="en"?"&lang=en":""}`;
  return <div className="concept-site concept-auth" lang={locale} data-concept="auth"><SiteHeader locale={locale} auth switchHrefs={{de:`/${mode}?next=${encodeURIComponent(redirectTo)}&lang=de`,en:`/${mode}?next=${encodeURIComponent(redirectTo)}&lang=en`}}/>
    <main className="nest-auth-grid"><section className="nest-auth-card"><div><h1>{mode==="login"?<>{t.welcome}<br/>{t.backIn} <span>{t.nest}</span></>:<>{t.createTitle}<br/><span>{t.createGreen}</span></>}</h1><p className="nest-auth-intro">{mode==="login" && <>{t.authIntro}<br/></>}{mode==="login"?t.authDescription:t.createDescription}</p></div>
      <div className="nest-auth-form"><AuthForm mode={mode} redirectTo={redirectTo} locale={locale}/></div>
      <div className="nest-auth-switch"><span>{mode==="login"?t.noAccount:t.haveAccount}</span><Link href={switchHref}>{mode==="login"?t.signUp:t.signIn}<NestIcon name="arrow"/></Link></div>
      <div className="nest-auth-note"><span className="nest-round-icon"><NestIcon name="people"/></span><p>{t.authNote}</p></div>
    </section><section className="auth-scene material-auth-scene" aria-label={locale==="de"?"Privater Gruppenbereich":"Private group workspace"}><div className="material-auth-visual"><p>{locale==="de"?"PRIVAT. GEMEINSAM. ORGANISIERT.":"PRIVATE. SHARED. ORGANISED."}</p><h2>{locale==="de"?"Euer Bestand. Euer LeihNest.":"Your collection. Your LeihNest."}</h2><div className="material-auth-tiles">{["pavilion","projector","speaker","benches"].map((item)=><Image key={item} src={`/images/leihnest-home/${item}.webp`} width={280} height={180} unoptimized alt=""/>)}</div><p>{locale==="de"?"Beispielmotive · kein öffentlicher Marktplatz":"Example items · not a public marketplace"}</p></div><RealTrustStrip locale={locale}/></section></main><SiteFooter locale={locale}/></div>;
}
