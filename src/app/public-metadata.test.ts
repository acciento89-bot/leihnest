import type { Metadata } from "next";
import { describe, expect, it } from "vitest";
import * as Home from "./page";
import * as EnglishHome from "./en/page";
import * as Features from "./funktionen/page";
import * as Pricing from "./preise/page";
import * as EnglishFeatures from "./en/features/page";
import * as EnglishPricing from "./en/pricing/page";
import * as Contact from "./kontakt/page";
import * as Imprint from "./impressum/page";
import * as Privacy from "./datenschutz/page";
import * as Withdraw from "./widerruf/page";
import * as Cancel from "./kuendigung/page";
import * as EnglishWithdraw from "./en/withdraw/page";
import * as EnglishCancel from "./en/cancel/page";
import sitemap from "./sitemap";
import { metadata as login } from "./login/page";
import { metadata as register } from "./register/page";
import { metadata as credits } from "./bildnachweise/page";

const base = "https://leihnest.de";
const cases: [string, { metadata?: Metadata }, string, string?][] = [
  ["/", Home, "Gemeinsames Inventar und Ausleihen organisieren", "/en"],
  ["/en", EnglishHome, "Shared inventory and loan management", "/"],
  ["/funktionen", Features, "Inventar, Reservierungen und Rückgaben", "/en/features"],
  ["/preise", Pricing, "Preise für Gruppen: Free und Plus", "/en/pricing"],
  ["/en/features", EnglishFeatures, "Inventory, reservations and returns", "/funktionen"],
  ["/en/pricing", EnglishPricing, "Group pricing: Free and Plus", "/preise"],
  ["/kontakt", Contact, "Kontakt und Hilfe"],
  ["/impressum", Imprint, "Impressum"],
  ["/datenschutz", Privacy, "Datenschutzerklärung"],
  ["/widerruf", Withdraw, "Vertrag widerrufen", "/en/withdraw"],
  ["/kuendigung", Cancel, "Verträge hier kündigen", "/en/cancel"],
  ["/en/withdraw", EnglishWithdraw, "Withdraw from contract", "/widerruf"],
  ["/en/cancel", EnglishCancel, "Cancel contracts here", "/kuendigung"],
];

describe("indexable LeihNest metadata", () => {
  it.each(cases)("provides useful self-canonical metadata for %s", (path, route, title, alternate) => {
    const m = route.metadata;
    expect(m?.title).toEqual(path === "/" ? { absolute: `${title} | LeihNest` } : title);
    expect(m?.description).toEqual(expect.any(String));
    expect(m!.description!.length).toBeGreaterThanOrEqual(60);
    expect(m!.description!.length).toBeLessThanOrEqual(170);
    expect(m?.alternates?.canonical).toBe(path);
    const english = path.startsWith("/en");
    expect(m?.alternates?.languages).toEqual(alternate ? { "de-DE": english ? alternate : path, en: english ? path : alternate } : undefined);
    expect(m?.openGraph).toMatchObject({ title: `${title} | LeihNest`, description: m!.description, url: new URL(path, base).toString(), locale: english ? "en_GB" : "de_DE", siteName: "LeihNest", type: "website" });
    expect(m?.robots).toBeUndefined();
  });
  it("covers exactly the 13 sitemap URLs with distinct titles and descriptions", () => {
    expect(sitemap().map(({ url }) => new URL(url).pathname).sort()).toEqual(cases.map(([path]) => path).sort());
    expect(new Set(cases.map(([, r]) => typeof r.metadata?.title === "string" ? r.metadata.title : r.metadata?.title && "absolute" in r.metadata.title ? r.metadata.title.absolute : undefined)).size).toBe(cases.length);
    expect(new Set(cases.map(([, r]) => r.metadata?.description)).size).toBe(cases.length);
  });
  it("preserves noindex on login, registration and image credits", () => {
    for (const metadata of [login, register, credits]) expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
