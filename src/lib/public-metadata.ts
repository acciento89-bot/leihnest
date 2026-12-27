import type { Metadata } from "next";

/** Page-specific metadata for the public sitemap routes only. */
export function publicMetadata(path: string, title: string, description: string, alternate?: string): Metadata {
  const english = path.startsWith("/en");
  return {
    title,
    description,
    alternates: {
      canonical: path,
      ...(alternate ? { languages: { "de-DE": english ? alternate : path, en: english ? path : alternate } } : {}),
    },
    openGraph: {
      title: `${title} | LeihNest`,
      description,
      url: new URL(path, "https://leihnest.de").toString(),
      siteName: "LeihNest",
      locale: english ? "en_GB" : "de_DE",
      type: "website",
    },
  };
}
