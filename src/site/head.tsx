import { EMAIL, GITHUB, LINKEDIN, PATHS, SITE_URL, type Lang } from "./config";
import { content } from "./content";
import { copy } from "./copy";

/** GitHub Pages no permite cabeceras HTTP propias, así que la política va en un <meta>. */
export const CSP = [
  "default-src 'none'",
  "script-src 'self' https://www.googletagmanager.com",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data: https:",
  "connect-src 'self' https://script.google.com https://script.googleusercontent.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "manifest-src 'self'",
  "form-action 'self'",
  "base-uri 'none'",
].join("; ");

function structuredData(lang: Lang) {
  const t = copy[lang];
  const { about } = content;
  const person = `${SITE_URL}/#person`;
  const url = SITE_URL + PATHS.home[lang];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": person,
        name: about.name,
        alternateName: "Marcos Bustamante Mateo",
        url: SITE_URL + "/",
        image: `${SITE_URL}/images/logo.png`,
        jobTitle: about.title[lang],
        description: t.metaDescription,
        email: `mailto:${EMAIL}`,
        address: { "@type": "PostalAddress", addressCountry: "ES" },
        worksFor: { "@type": "Organization", name: "Innovation Strategies" },
        knowsAbout: [
          "MES", "MOM", "Industry 4.0",
          ...content.languages.map((l) => l.name),
          ...content.technologies.flatMap((c) => c.technologies),
        ],
        sameAs: [LINKEDIN, GITHUB],
      },
      { "@type": "ProfilePage", "@id": `${url}#page`, url, name: t.metaTitle, inLanguage: lang, mainEntity: { "@id": person } },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL + "/", name: about.name, inLanguage: ["es", "en"], publisher: { "@id": person } },
    ],
  };
}

export function Head({ page, lang, dev }: { page: keyof typeof PATHS | "notFound"; lang: Lang; dev: boolean }) {
  const t = copy[lang];
  const title =
    page === "home" ? t.metaTitle : `${page === "privacy" ? t.privacy.title : t.notFound.title} | Marcos Bustamante`;
  const description = page === "home" ? t.metaDescription : page === "privacy" ? t.privacy.description : t.notFound.text;
  const image = `${SITE_URL}/images/og-${lang}.png`;

  return (
    <>
      {!dev && <meta httpEquiv="Content-Security-Policy" content={CSP} />}
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="author" content="Marcos Bustamante" />
      <meta name="referrer" content="strict-origin-when-cross-origin" />
      <meta name="theme-color" content="#ffc21a" />
      <meta name="color-scheme" content="light" />
      {page === "notFound" ? (
        <meta name="robots" content="noindex" />
      ) : (
        <>
          <link rel="canonical" href={SITE_URL + PATHS[page][lang]} />
          <link rel="alternate" hrefLang="es" href={SITE_URL + PATHS[page].es} />
          <link rel="alternate" hrefLang="en" href={SITE_URL + PATHS[page].en} />
          <link rel="alternate" hrefLang="x-default" href={SITE_URL + PATHS[page].es} />
          <meta property="og:type" content={page === "home" ? "profile" : "website"} />
          <meta property="og:site_name" content="Marcos Bustamante" />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={SITE_URL + PATHS[page][lang]} />
          <meta property="og:locale" content={lang === "es" ? "es_ES" : "en_US"} />
          <meta property="og:locale:alternate" content={lang === "es" ? "en_US" : "es_ES"} />
          <meta property="og:image" content={image} />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta property="og:image:alt" content={t.metaTitle} />
          <meta name="twitter:card" content="summary_large_image" />
        </>
      )}
      <link rel="icon" href="/favicon.ico" sizes="32x32" />
      <link rel="icon" href="/images/icon-192.png" type="image/png" sizes="192x192" />
      <link rel="apple-touch-icon" href="/images/apple-touch-icon.png" />
      <link rel="manifest" href="/manifest.json" />
      <link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      {page === "home" && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(lang)).replace(/</g, "\\u003c") }}
        />
      )}
    </>
  );
}
