/**
 * Po `vite build`: připraví statický web pro Vercel (hosting bez Node serveru).
 *
 *  - jednou přečte z Firestore auta, auta k prodeji a články a uloží je do webu
 *    jako dist/data/*.json – návštěvníci pak databázi vůbec nečtou (denní limit),
 *  - fotky uložené v databázi jako text (data URL) převede na WebP ve dvou velikostech (dist/img/*),
 *  - pro každou stránku vytvoří HTML s celým obsahem i se správným title/description/canonical
 *    (dist/kontakt.html → /kontakt díky `cleanUrls` ve vercel.json),
 *  - 404.html (Vercel ji vrací se skutečným HTTP 404), robots.txt a sitemap.xml.
 *
 * Když se auta z databáze přečíst nepodaří, build SKONČÍ CHYBOU – Vercel pak nechá
 * běžet předchozí verzi webu, místo aby nasadil web bez nabídky.
 * (Lokálně lze vynutit pokračování: ALLOW_MISSING_DATA=1 npm run build,
 *  nebo test nad uloženými daty: SITE_DATA_JSON=data.json npm run build.)
 *
 * Indexace náhledů (*.vercel.app) se řeší podle domény: hlavička X-Robots-Tag
 * ve vercel.json + skript v index.html – nic z toho se nepřepíná ručně.
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { pathToFileURL } from "url";
import sharp from "sharp";
import { ROUTE_META, NOT_FOUND_META, ROBOTS_TXT, injectMeta, getDynamicPages, buildSitemapXml, loadSiteData, forbiddenMatches, type RouteMeta } from "../seo";
import { FORBIDDEN_WORDS } from "../src/lib/rentCars";

// Stránky vykreslené Reactem – sestaví předchozí krok `vite build --ssr` (viz package.json).
const { renderPage } = (await import(pathToFileURL(path.join(process.cwd(), ".ssr/entry-server.js")).href)) as typeof import("../src/entry-server");

const dist = path.join(process.cwd(), "dist");
const template = fs.readFileSync(path.join(dist, "index.html"), "utf-8");

// ---- 1) Data z Firestore ----
// SITE_DATA_JSON=soubor.json – lokální test buildu nad uloženými daty (bez čtení Firestore).
let data = process.env.SITE_DATA_JSON
  ? { errors: {}, ...JSON.parse(fs.readFileSync(process.env.SITE_DATA_JSON, "utf-8")) }
  : await loadSiteData();
// Záloha dat (data-zaloha.json): použije se JEN když databáze odmítne čtení kvůli limitu a záloha
// není starší než 3 dny – pozdější buildy by jinak mohly tiše nasadit zastaralou nabídku.
const BACKUP = "data-zaloha.json";
if (["cars", "saleCars"].some((k) => /exhausted/.test(data.errors[k] || "")) && fs.existsSync(BACKUP)) {
  const backup = JSON.parse(fs.readFileSync(BACKUP, "utf-8"));
  const ageDays = (Date.now() - Date.parse(backup.savedAt)) / 864e5;
  if (ageDays <= 3) {
    console.warn(`\n⚠ Limit databáze je vyčerpaný – web se sestaví ze zálohy z ${backup.savedAt.slice(0, 10)}. Změny provedené později v administraci na něm nebudou.\n`);
    data = { ...backup, errors: {} };
  }
}
const required = ["cars", "saleCars"].filter((k) => data.errors[k]);
if (required.length) {
  const msg = `Nepodařilo se načíst ${required.map((k) => `${k} (${data.errors[k]})`).join(", ")} z Firestore.`;
  if (process.env.ALLOW_MISSING_DATA !== "1") {
    console.error(`\n✘ ${msg}\n  Build se zastavil, aby se nenasadil web bez nabídky aut. ${required.some((k) => /exhausted/.test(data.errors[k])) ? "Denní limit databáze je vyčerpaný, obnoví se kolem 9:00 našeho času. Pak dejte ve Vercelu Redeploy." : "Zkuste nasazení zopakovat později."}\n`);
    process.exit(1);
  }
  console.warn(`⚠ ${msg} Pokračuji bez nich (ALLOW_MISSING_DATA=1).`);
}
if (data.errors.posts) console.warn(`⚠ Články z Firestore nenačteny (${data.errors.posts}) – použijí se statické.`);

// ---- 2) Fotky z databáze → soubory (název podle obsahu = bezpečné dlouhé cachování) ----
const imgDir = path.join(dist, "img");
fs.mkdirSync(imgDir, { recursive: true });
let imageCount = 0;
async function toFile(src: unknown): Promise<unknown> {
  if (typeof src !== "string") return src;
  const m = src.match(/^data:image\/(?:jpeg|jpg|png|webp|gif);base64,(.+)$/s);
  if (!m) return src; // běžná URL zůstává
  const buf = Buffer.from(m[1], "base64");
  const name = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 16);
  const big = path.join(imgDir, `${name}.webp`);
  if (!fs.existsSync(big)) {
    await sharp(buf).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toFile(big);
    await sharp(buf).rotate().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(imgDir, `${name}-640.webp`));
    imageCount++;
  }
  return `/img/${name}.webp`;
}
/** Fotky → soubory; pryč s interními poli, která na webu nemají co dělat. */
async function publicItem(item: any) {
  const { photoIds, sautoUrl, priceValue, ...rest } = item;
  const out = { ...rest };
  for (const k of ["image", "coverImage"]) if (out[k] !== undefined) out[k] = await toFile(out[k]);
  if (Array.isArray(out.gallery)) out.gallery = await Promise.all(out.gallery.map(toFile));
  // Vlastní SEO texty se zakázanými výrazy se nepoužijí – web si vytvoří správné z údajů vozu.
  if (out.seo) out.seo = Object.fromEntries(Object.entries(out.seo).filter(([k, v]) => k === "slug" || (typeof v === "string" && v && !FORBIDDEN_WORDS.test(v))));
  return out;
}
const publicList = (items: any[]) => Promise.all(items.map(publicItem));

// ---- 3) Veřejná data pro web (jen viditelné / publikované položky) ----
const byNumber = (k: string) => (a: any, b: any) => (Number(a[k]) || 0) - (Number(b[k]) || 0);
const byDateDesc = (a: any, b: any) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
const publicData = {
  cars: await publicList(data.cars.filter((c: any) => c.isVisible !== false).sort(byNumber("priceValue"))),
  "sale-cars": await publicList(data.saleCars.filter((c: any) => c.isVisible !== false)),
  posts: (await publicList(data.posts.filter((p: any) => p.isPublished !== false))).sort(byDateDesc),
};
const dataDir = path.join(dist, "data");
fs.mkdirSync(dataDir, { recursive: true });
for (const [name, items] of Object.entries(publicData)) fs.writeFileSync(path.join(dataDir, `${name}.json`), JSON.stringify(items));
fs.writeFileSync(path.join(dataDir, "meta.json"), JSON.stringify({ builtAt: new Date().toISOString() }));

// ---- 4) HTML stránky, 404, robots, sitemap ----
function write(route: string, html: string) {
  const file = route === "/" ? "index.html" : `${route.replace(/^\//, "")}.html`;
  const target = path.join(dist, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
  return file;
}

/** Data, která stránka potřebuje hned – vloží se přímo do HTML. */
function dataFor(route: string): Record<string, unknown[]> {
  if (route.startsWith("/auta-k-prodeji")) return { saleCars: publicData["sale-cars"] };
  if (route.startsWith("/blog")) return { posts: publicData.posts, cars: publicData.cars };
  if (["/kontakt", "/ochrana-osobnich-udaju", "/vykup-auta", "/404"].includes(route)) return {};
  return { cars: publicData.cars };
}

/** Celá stránka: šablona + obsah vykreslený Reactem + data pro prohlížeč. */
async function buildPage(route: string, meta: RouteMeta): Promise<string> {
  const pageData = dataFor(route);
  const rendered = await renderPage(route, pageData);
  // React dává <title>, <meta> a <link> na začátek výstupu – patří do <head>.
  const start = rendered.search(/<(?!title|\/title|meta|link)[a-z!]/);
  const hoisted = rendered.slice(0, start);
  const body = rendered.slice(start);
  if (body.includes("<template") || !/<h1[\s>]/.test(body)) throw new Error(`Stránka ${route} se nevykreslila celá.`);

  let html = injectMeta(template, meta);
  // Značky, které stránka nastavuje sama, ze šablony odstranit (žádné duplicity).
  html = html.replace(/\s*<title>[\s\S]*?<\/title>/, "").replace(/\s*<link rel="canonical"[^>]*>/, "");
  const tags = hoisted.match(/<title>[\s\S]*?<\/title>|<(?:meta|link)[^>]*>/g) ?? [];
  const seen = new Set<string>();
  const keep = tags.filter((t) => {
    const key = t.match(/(?:name|property)="([^"]+)"/)?.[1];
    if (key === "robots") return false; // řeší šablona (injectMeta)
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    html = html.replace(new RegExp(`\\s*<meta (?:name|property)="${key}"[^>]*>`, "g"), "");
    return true;
  });
  const title = keep.find((t) => t.startsWith("<title>"));
  if (route !== "/404" && title !== `<title>${meta.title.replace(/&/g, "&amp;")}</title>`) throw new Error(`Titulek ${route} se liší od seo.ts: ${title}`);

  const json = JSON.stringify(pageData).replace(/</g, "\\u003c");
  html = html
    .replace("</head>", () => `  ${keep.join("\n    ")}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root" data-path="${route}">${body}</div>\n    <script type="application/json" id="site-data">${json}</script>`);
  const bad = forbiddenMatches(html);
  if (bad.length) forbidden.push(...bad.map((x) => `${route}: …${x}…`));
  return html;
}

const forbidden: string[] = [];
const written: string[] = [];
for (const [route, meta] of Object.entries(ROUTE_META)) written.push(write(route, await buildPage(route, meta)));

const dynamic = await getDynamicPages({ ...data, cars: publicData.cars, saleCars: publicData["sale-cars"], posts: publicData.posts });
for (const page of dynamic) written.push(write(page.path, await buildPage(page.path, page.meta)));

fs.writeFileSync(path.join(dist, "404.html"), await buildPage("/404", NOT_FOUND_META));
fs.writeFileSync(path.join(dist, "robots.txt"), ROBOTS_TXT);
fs.writeFileSync(path.join(dist, "sitemap.xml"), await buildSitemapXml(dynamic));

console.log(
  `Data: ${publicData.cars.length} aut k pronájmu, ${publicData["sale-cars"].length} aut k prodeji, ${publicData.posts.length} článků z databáze, ${imageCount} fotek → dist/img`
);
console.log(`Prerender: ${written.length} stránek (${dynamic.length} článků/vozů) + 404.html, robots.txt, sitemap.xml`);
// Zakázané výrazy mohou přijít jen z textů zadaných v administraci – build upozorní, ale web nezablokuje.
if (forbidden.length) console.warn(`\n⚠ POZOR: na webu zůstaly výrazy zakázané právníky (opravte text v administraci):\n  ${forbidden.join("\n  ")}\n`);
// Firestore drží otevřené spojení – build musí skončit.
process.exit(0);
