import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import EnglishHome from "@/app/en/page";
describe("approved Materialbibliothek direction",()=>{
  it("uses a product-first German headline and free registration CTA",()=>{
    const page=renderToStaticMarkup(<Home/>);
    expect(page).toContain("Euer Bestand.");
    expect(page).toContain("Euer LeihNest.");
    expect(page).toContain("Kostenlos starten");
    expect(page).toContain("Beispielansicht");
    expect(page).toContain('type="search"');
    expect(page).toContain("Kein öffentlicher Marktplatz");
  });
  it("keeps English localized and pricing routes working",()=>{
    const page=renderToStaticMarkup(<EnglishHome/>);
    expect(page).toContain("Your collection.");
    expect(page).toContain("Your LeihNest.");
    expect(page).toContain("Start for free");
    expect(page).toContain('href="/register?lang=en"');
    expect(page).toContain('href="/en/pricing"');
  });
  it("defines one accessible plum-and-ochre theme",()=>{
    const css=readFileSync("src/app/globals.css","utf8");
    expect(css).toContain("--brand: #54253e");
    expect(css).toContain("--accent: #e6b74e");
    expect(css).toContain("--background: #f7f3ec");
  });
});
