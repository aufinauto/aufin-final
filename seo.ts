/**
 * Sdílené SEO pro server.ts (lokální běh) i scripts/prerender.ts (build pro Vercel).
 * Jediné místo, kde jsou title/description/canonical jednotlivých stránek,
 * robots.txt a sitemap – server i statický build tak nemůžou mít jiná data.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, getDoc, getDocs } from "firebase/firestore";
import { LANDING_PAGES } from "./src/landingConfig";
import { mergePosts } from "./src/blogPosts";
import { formatKm, saleCarPath } from "./src/lib/saleCars";
import { formatCzk } from "./src/lib/installment";
import { FORBIDDEN_WORDS, rentCarMeta, rentCarPath } from "./src/lib/rentCars";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const SITE_URL = "https://www.aufinauto.cz";

export interface RouteMeta {
  title: string;
  description: string;
  canonical: string;
  robots?: string;
}

// Mapa reálných HTML rout → SEO meta. Hodnoty se vkládají do index.html ještě
// před spuštěním Reactu, takže je crawler vidí i bez JS.
export const ROUTE_META: Record<string, RouteMeta> = {
  "/": {
    title: "Auta bez registru a doložení příjmů | AUFIN AUTO",
    description:
      "Auta bez registru a doložení příjmů, i s exekucí nebo po insolvenci. Prohlédněte si aktuální nabídku vozidel k dlouhodobému pronájmu.",
    canonical: `${SITE_URL}/`,
  },
};
for (const cfg of Object.values(LANDING_PAGES)) {
  ROUTE_META[`/${cfg.slug}`] = {
    title: cfg.title,
    description: cfg.description,
    canonical: `${SITE_URL}/${cfg.slug}`,
  };
}
ROUTE_META["/auta-k-prodeji"] = {
  title: "Ojetá auta na prodej Praha | AUFIN AUTO",
  description:
    "Ojetá auta na prodej v Praze. Prohlédněte si aktuální nabídku vozů AUFIN AUTO. Prověřené vozy, férové ceny a možnost rychlého převzetí.",
  canonical: `${SITE_URL}/auta-k-prodeji`,
};
ROUTE_META["/vykup-auta"] = {
  title: "Výkup aut Praha a celá ČR – nezávazné nacenění | AUFIN AUTO",
  description:
    "Výkup aut v Praze a po celé ČR. Vyplňte pár údajů o voze, připravíme nezávaznou nabídku. Vykupujeme i auta na úvěr nebo leasing, možnost protiúčtu.",
  canonical: `${SITE_URL}/vykup-auta`,
};
ROUTE_META["/kontakt"] = {
  title: "Kontakt | AUFIN AUTO",
  description:
    "Kontaktujte AUFIN AUTO: auta bez registru, auta k prodeji a výkup aut. Zavolejte, napište na WhatsApp nebo vyplňte krátký formulář.",
  canonical: `${SITE_URL}/kontakt`,
};
ROUTE_META["/ochrana-osobnich-udaju"] = {
  title: "Ochrana osobních údajů (GDPR) | AUFIN AUTO",
  description:
    "Zásady zpracování a ochrany osobních údajů společnosti AUFI s.r.o. (AUFIN AUTO) v souladu s GDPR.",
  canonical: `${SITE_URL}/ochrana-osobnich-udaju`,
  robots: "noindex, follow",
};
ROUTE_META["/blog"] = {
  title: "Rádce: auta bez registru, exekuce a insolvence | AUFIN AUTO",
  description:
    "Praktické články o autech bez registru: podmínky pronájmu, auto v insolvenci a po insolvenci, platby a na co si dát pozor před podpisem smlouvy.",
  canonical: `${SITE_URL}/blog`,
};

export const NOT_FOUND_META: RouteMeta = {
  title: "Stránka nenalezena (404) | AUFIN AUTO",
  description: "Požadovaná stránka neexistuje.",
  canonical: SITE_URL,
  robots: "noindex, follow",
};

export const PREVIEW_ROBOTS = "noindex, nofollow";

export const ROBOTS_TXT =
  "User-agent: *\n" + "Allow: /\n" + "Disallow: /api/\n" + `Sitemap: ${SITE_URL}/sitemap.xml\n`;
export const PREVIEW_ROBOTS_TXT = "# Náhled – neindexovat\nUser-agent: *\nDisallow: /\n";

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

/** Vloží do HTML šablony per-route <title>, description, canonical a OG tagy. */
export function injectMeta(html: string, meta: RouteMeta, preview = false): string {
  if (preview) meta = { ...meta, robots: PREVIEW_ROBOTS };
  const og =
    `<meta property="og:title" content="${escapeAttr(meta.title)}" />\n    ` +
    `<meta property="og:description" content="${escapeAttr(meta.description)}" />\n    ` +
    `<meta property="og:url" content="${meta.canonical}" />`;
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(meta.title)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeAttr(meta.description)}" />`
    )
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${meta.canonical}" />\n    ${og}`);
  if (meta.robots) {
    out = out.replace(
      /<meta name="robots" content="[^"]*"\s*\/>/,
      `<meta name="robots" content="${escapeAttr(meta.robots)}" />`
    );
  }
  return out;
}

// Lazy inicializace Firestore – jen pro čtení článků a vozů (sitemap, prerender).
let firestore: ReturnType<typeof getFirestore> | null = null;
function getDb() {
  if (!firestore) {
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "firebase-applet-config.json"), "utf-8"));
    firestore = getFirestore(initializeApp(cfg), cfg.firestoreDatabaseId);
  }
  return firestore;
}

export interface DynamicPage {
  path: string;
  meta: RouteMeta;
  /** Datum poslední skutečné změny (YYYY-MM-DD) pro sitemap. */
  lastmod?: string;
}

/** Datum poslední úpravy textů na pevných stránkách – změňte při úpravě obsahu. */
const CONTENT_UPDATED = "2026-12-25";
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : undefined);

/** Data webu z Firestore. `errors` = kolekce, které se nepodařilo přečíst. */
export interface SiteData {
  cars: any[];
  saleCars: any[];
  posts: any[];
  errors: Record<string, string>;
}

/** Firestore Timestamp → ISO text (aby šel uložit do JSON). */
function plain(value: any): any {
  if (value && typeof value.toDate === "function") return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
  return value;
}

/**
 * Fotka vozu. Dokument fotky se nikdy nemění (nová fotka = nové ID), proto se po prvním stažení
 * drží v node_modules/.cache – Vercel tuto složku mezi buildy zachovává. Bez toho by každý build
 * stahoval všechny fotky znovu a po několika buildech vyčerpal denní limit databáze.
 */
const PHOTO_CACHE = path.join(__dirname, "node_modules", ".cache", "aufin-photos");
async function loadPhoto(id: string): Promise<string> {
  const file = path.join(PHOTO_CACHE, `${id.replace(/[^A-Za-z0-9_-]/g, "")}.txt`);
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf-8");
  const snap = await getDoc(doc(getDb(), "vehiclePhotos", id));
  const photo = (snap.data() as { data?: string } | undefined)?.data ?? "";
  if (photo) {
    fs.mkdirSync(PHOTO_CACHE, { recursive: true });
    fs.writeFileSync(`${file}.tmp`, photo);
    fs.renameSync(`${file}.tmp`, file); // zápis naráz – přerušený build nenechá poškozenou fotku
  }
  return photo;
}

/** Jedno čtení všech veřejných kolekcí – používá build (data pro web, prerender, sitemap) i server. */
export async function loadSiteData(): Promise<SiteData> {
  const data: SiteData = { cars: [], saleCars: [], posts: [], errors: {} };
  for (const name of ["cars", "saleCars", "posts"] as const) {
    try {
      const snap = await getDocs(collection(getDb(), name));
      data[name] = snap.docs.map((d) => plain({ id: d.id, ...d.data() }));
    } catch (err: any) {
      data.errors[name] = err?.code || err?.message || String(err);
    }
  }

  // Fotky vozů jsou samostatné dokumenty (vehiclePhotos) – doplní se do image + gallery
  // ve stejném tvaru, jaký web zná (první fotka = hlavní).
  const needsPhotos = [...data.cars, ...data.saleCars].some((c) => c.photoIds?.length);
  if (needsPhotos) {
    try {
      for (const car of [...data.cars, ...data.saleCars]) {
        if (!car.photoIds?.length) continue;
        const list = (await Promise.all(car.photoIds.map(loadPhoto))).filter(Boolean) as string[];
        car.image = list[0] ?? "";
        car.gallery = list.slice(1);
      }
    } catch (err: any) {
      // Bez fotek by se nasadila auta bez obrázků – build se zastaví (viz prerender.ts).
      data.errors.cars = data.errors.cars || `vehiclePhotos: ${err?.code || err?.message || err}`;
    }
  }
  return data;
}

/** Blogové články (Firestore + statické), detaily vozů a auta k prodeji – pro sitemap i prerender. */
export async function getDynamicPages(data?: SiteData): Promise<DynamicPage[]> {
  const { cars, saleCars, posts: dbPosts } = data ?? (await loadSiteData());
  const pages: DynamicPage[] = [];

  for (const p of mergePosts(dbPosts))
    pages.push({
      path: `/blog/${p.slug}`,
      meta: {
        title: p.seo?.title || `${p.title} | AUFIN AUTO`,
        description: p.seo?.description || p.excerpt || ROUTE_META["/blog"].description,
        canonical: `${SITE_URL}/blog/${p.slug}`,
      },
      lastmod: day(p.updatedAt),
    });

  // Auta k pronájmu.
  for (const c of cars) {
    if (c.isVisible === false || c.isComingSoon) continue;
    if (rentCarPath(c) === "/auto/") continue;
    pages.push({ path: rentCarPath(c), meta: { ...rentCarMeta(c), canonical: `${SITE_URL}${rentCarPath(c)}` }, lastmod: day(c.updatedAt) });
  }

  // Auta k prodeji – vlastní stránky; prodané vozy se do sitemap nedávají (jsou noindex).
  for (const c of saleCars) {
    if (c.isVisible === false || c.isSold) continue;
    const summary = [c.details?.year, formatKm(c.details?.mileage), c.details?.fuel, c.details?.transmission].filter(Boolean).join(" · ");
    // Stejně jako v SaleCarDetailPage (Helmet), ať se meta po načtení Reactu nemění.
    pages.push({
      path: saleCarPath(c),
      meta: {
        title: `${c.name}${c.details?.year ? ` (${c.details.year})` : ""} na prodej | AUFIN AUTO`,
        description: `${c.name} na prodej v Praze${summary ? ` – ${summary}` : ""}. Cena ${c.price ? formatCzk(c.price) : "na dotaz"}. Prověřený vůz od AUFIN AUTO.`,
        canonical: `${SITE_URL}${saleCarPath(c)}`,
      },
      lastmod: day(c.updatedAt),
    });
  }

  // Dva vozy se stejným názvem by měly stejnou URL – do sitemap/prerenderu jen jednou.
  const seen = new Set<string>();
  return pages.filter((p) => !seen.has(p.path) && seen.add(p.path));
}

/** Celá sitemap.xml – pevné stránky + články + vozy (stejný seznam, jaký build předgeneruje). */
export async function buildSitemapXml(dynamic?: DynamicPage[]): Promise<string> {
  const urls = [
    ...Object.values(ROUTE_META).filter((m) => !m.robots).map((m) => ({ loc: m.canonical, lastmod: CONTENT_UPDATED as string | undefined })),
    ...(dynamic ?? (await getDynamicPages())).map((p) => ({ loc: p.meta.canonical, lastmod: p.lastmod })),
  ];
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n${u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ""}  </url>`).join("\n") +
    `\n</urlset>\n`
  );
}

/** Místa ve veřejném textu, kde zůstal výraz zakázaný právníky (adresy stránek jsou povolená výjimka). */
export function forbiddenMatches(html: string): string[] {
  const text = html.replace(/(?:https:\/\/www\.aufinauto\.cz)?\/(?:blog\/)?aut[ao]-na-splatky-[a-z-]+/g, "");
  const re = new RegExp(FORBIDDEN_WORDS.source, "gi");
  return [...text.matchAll(re)].map((m) => text.slice(Math.max(0, m.index! - 40), m.index! + 40).replace(/\s+/g, " "));
}
