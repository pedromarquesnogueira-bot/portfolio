export const portfolioOrigin = "https://www.mrkz.com.br";

interface SeoSettings {
  name?: string | null;
  role?: string | null;
  role_en?: string | null;
  email?: string | null;
  linkedin?: string | null;
  behance?: string | null;
  about_pt?: string | null;
  about_en?: string | null;
  seo_title_pt?: string | null;
  seo_title_en?: string | null;
  seo_description_pt?: string | null;
  seo_description_en?: string | null;
}

const pages = {
  "/": {
    type: "home",
    language: "pt-BR",
    alternate: "/en/",
    title: "Pedro Marques | Diretor de Arte e Designer — MRKZ",
    description: "Portfólio de Pedro Marques, diretor de arte e designer em São Paulo. Projetos de comunicação visual, campanhas, design editorial e digital.",
  },
  "/works/": {
    type: "work",
    language: "pt-BR",
    alternate: "/en/work/",
    title: "Portfólio de Pedro Marques | Direção de Arte e Design",
    description: "Conheça os trabalhos de Pedro Marques: direção de arte, key visuals, campanhas, design editorial e digital para marcas e eventos.",
  },
  "/sobre-mim/": {
    type: "profile",
    language: "pt-BR",
    alternate: "/en/about/",
    title: "Sobre Pedro Marques | Diretor de Arte e Designer",
    description: "Conheça a trajetória profissional de Pedro Marques, diretor de arte e designer desde 2007, suas experiências e contatos profissionais.",
  },
  "/en/": {
    type: "home",
    language: "en",
    alternate: "/",
    title: "Pedro Marques | Art Director and Designer — MRKZ",
    description: "Portfolio of Pedro Marques, an art director and designer in São Paulo, Brazil. Explore visual communication, campaigns, editorial and digital design.",
  },
  "/en/work/": {
    type: "work",
    language: "en",
    alternate: "/works/",
    title: "Pedro Marques Portfolio | Art Direction and Design",
    description: "Selected work by Pedro Marques: art direction, key visuals, campaigns, editorial and digital design for brands and events.",
  },
  "/en/about/": {
    type: "profile",
    language: "en",
    alternate: "/sobre-mim/",
    title: "About Pedro Marques | Art Director and Designer",
    description: "Meet Pedro Marques, an art director and designer since 2007. Learn about his professional experience, background and contact details.",
  },
} as const;

function externalProfile(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.href;
  } catch {}
  return undefined;
}

export function portfolioSeo(pathname: string, settings?: SeoSettings | null) {
  const path = (pathname.replace(/\/+$/, "") || "") + "/";
  const page = pages[path as keyof typeof pages];
  if (!page) return null;

  const english = page.language === "en";
  const canonical = portfolioOrigin + path;
  const alternateUrl = portfolioOrigin + page.alternate;
  const portugueseUrl = english ? alternateUrl : canonical;
  const englishUrl = english ? canonical : alternateUrl;
  const title = page.type === "home"
    ? (english ? settings?.seo_title_en : settings?.seo_title_pt)?.trim() || page.title
    : page.title;
  const description = page.type === "home"
    ? (english ? settings?.seo_description_en : settings?.seo_description_pt)?.trim() || page.description
    : page.description;

  const personId = portfolioOrigin + "/#pedro-marques";
  const websiteId = portfolioOrigin + "/#website";
  const person = {
    "@type": "Person",
    "@id": personId,
    name: settings?.name?.trim() || "Pedro Marques",
    alternateName: "Pedro.MRKZ",
    url: portfolioOrigin + "/",
    image: portfolioOrigin + "/images/pedro.png",
    jobTitle: (english ? settings?.role_en : settings?.role)?.trim() || (english ? "Art Director" : "Diretor de Arte"),
    email: settings?.email?.trim() || undefined,
    sameAs: [externalProfile(settings?.linkedin), externalProfile(settings?.behance)].filter(Boolean),
    description: (english ? settings?.about_en : settings?.about_pt)?.trim() || undefined,
  };
  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    url: portfolioOrigin + "/",
    name: "Pedro Marques — MRKZ",
    alternateName: "MRKZ",
    inLanguage: ["pt-BR", "en"],
    publisher: { "@id": personId },
  };
  const webPage = {
    "@type": page.type === "profile" ? "ProfilePage" : page.type === "work" ? "CollectionPage" : "WebPage",
    "@id": canonical + "#webpage",
    url: canonical,
    name: title,
    description,
    inLanguage: page.language,
    isPartOf: { "@id": websiteId },
    ...(page.type === "profile" ? { mainEntity: { "@id": personId } } : { about: { "@id": personId } }),
  };

  return {
    title, description, canonical, portugueseUrl, englishUrl, language: page.language,
    locale: english ? "en_US" : "pt_BR",
    alternateLocale: english ? "pt_BR" : "en_US",
    imageAlt: english ? "PEDRO.MRKZ — Art Director" : "PEDRO.MRKZ — Diretor de arte",
    type: page.type,
    jsonLd: JSON.stringify({ "@context": "https://schema.org", "@graph": [person, website, webPage] })
      .replace(/</g, "\\u003c"),
  };
}

export type PortfolioSeoSettings = SeoSettings;
