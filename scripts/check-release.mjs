#!/usr/bin/env node
/**
 * Kontrola před nasazením V2 – hlídá, aby omezení náhledu nepřešlo do ostrého webu.
 *
 *   npm run check:release                      → kontrola zdrojů a dist/ (po `npm run build`)
 *   npm run check:release -- https://www.aufinauto.cz   → navíc kontrola živého webu
 *
 * Skončí chybou (exit 1), pokud najde problém.
 */
import fs from "node:fs";

const errors = [];
const ok = (msg) => console.log("  ✔", msg);
const fail = (msg) => { errors.push(msg); console.log("  ✘", msg); };

const PROD_HOSTS = ["www.aufinauto.cz", "aufinauto.cz"];

console.log("1) Zdrojové soubory");
const siteEnv = fs.readFileSync("src/lib/siteEnv.ts", "utf8");
const indexHtml = fs.readFileSync("index.html", "utf8");
for (const h of PROD_HOSTS) {
  siteEnv.includes(`"${h}"`) ? ok(`siteEnv.ts obsahuje ${h}`) : fail(`siteEnv.ts neobsahuje ${h}`);
  indexHtml.includes(`"${h}"`) ? ok(`index.html obsahuje ${h}`) : fail(`index.html neobsahuje ${h}`);
}
/<meta name="robots" content="index, follow/.test(indexHtml)
  ? ok("index.html má výchozí robots „index, follow“")
  : fail("index.html nemá výchozí robots „index, follow“ – noindex nesmí být natvrdo v šabloně");

console.log("2) Build (dist/)");
if (fs.existsSync("dist/index.html")) {
  const dist = fs.readFileSync("dist/index.html", "utf8");
  /<meta name="robots" content="index, follow/.test(dist) ? ok("dist/index.html: index, follow") : fail("dist/index.html nemá „index, follow“");
  dist.includes("__AUFIN_PROD__") ? ok("dist/index.html obsahuje přepínač podle domény") : fail("dist/index.html je ze staré verze – spusťte npm run build");
  // Vercel = statický hosting: každá stránka musí mít vlastní HTML se správným canonical.
  for (const p of ["auta-k-prodeji", "vykup-auta", "kontakt", "auta-na-splatky-bez-registru", "blog"]) {
    const f = `dist/${p}.html`;
    fs.existsSync(f) && fs.readFileSync(f, "utf8").includes(`href="https://www.aufinauto.cz/${p}"`)
      ? ok(`${f} má vlastní canonical`)
      : fail(`${f} chybí nebo nemá správný canonical (prerender)`);
  }
  for (const f of ["dist/404.html", "dist/robots.txt", "dist/sitemap.xml"]) fs.existsSync(f) ? ok(`${f} existuje`) : fail(`${f} chybí`);
  if (fs.existsSync("dist/robots.txt") && /Disallow:\s*\/\s*$/m.test(fs.readFileSync("dist/robots.txt", "utf8"))) fail("dist/robots.txt zakazuje celý web");
} else {
  fail("dist/index.html neexistuje – spusťte npm run build");
}

// Všechny předgenerované stránky: obsah, meta, odkazy, zakázané výrazy.
if (fs.existsSync("dist/index.html")) {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  const files = walk("dist");
  const pages = files.filter((f) => f.endsWith(".html"));
  const has = new Set(files.map((f) => f.slice(4)));
  const exists = (p) => p === "/" || has.has(p) || has.has(`${p}.html`);
  // Povolená výjimka: historické adresy stránek. Jinde se výrazy vyskytovat nesmí.
  const URLS = /\/?(?:blog\/)?(?:aut[ao]|kupni-smlouva-auto)-na-splatky-[a-z-]+/g;
  const WORDS = /spl(?:á|a|\\xe1|\\u00e1)t(?!n)|odk(?:u|ou)p/gi;
  const titles = new Map(), descs = new Map(), h1s = new Map();
  let problems = 0;
  const bad = (m) => { problems++; fail(m); };
  for (const f of files.filter((f) => /\.(html|js|json|xml|txt|css)$/.test(f))) {
    // Vzor pro samotnou kontrolu výrazů (rentCars.ts) není text webu.
    const t = fs.readFileSync(f, "utf8").replace(URLS, "").replace(/spl\[[^\]]+\]t\(\?!n\)\|odk\[uo\]u\?p/g, "");
    for (const m of t.matchAll(WORDS)) bad(`${f}: zakázaný výraz „…${t.slice(Math.max(0, m.index - 30), m.index + 25).replace(/\s+/g, " ")}…“`);
    if (/\b\d{8,10}:[A-Za-z0-9_-]{30,}/.test(t) || t.includes("api.telegram.org")) bad(`${f}: token nebo adresa Telegramu ve veřejném kódu`);
  }
  for (const f of pages) {
    const h = fs.readFileSync(f, "utf8");
    const head = h.slice(0, h.indexOf("</head>"));
    const one = (re, what) => { const n = [...h.matchAll(re)].length; if (n !== 1) bad(`${f}: ${what} ${n}× (má být 1×)`); };
    one(/<title>/g, "title"); one(/<h1[\s>]/g, "H1"); one(/<meta name="robots"/g, "robots");
    if (f !== "dist/404.html") {
      one(/<meta name="description"/g, "description"); one(/rel="canonical"/g, "canonical"); one(/property="og:title"/g, "og:title"); one(/property="og:image"/g, "og:image");
      for (const [map, re] of [[titles, /<title>([^<]+)/], [descs, /name="description" content="([^"]+)/], [h1s, /<h1[^>]*>([\s\S]*?)<\/h1>/]]) {
        const v = h.match(re)?.[1].replace(/<[^>]+>/g, "");
        if (map.has(v)) bad(`${f}: stejný text jako ${map.get(v)}: „${v}“`);
        map.set(v, f);
      }
    }
    const text = h.slice(h.indexOf('id="root"')).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
    if (f !== "dist/404.html" && text.split(/\s+/).length < 120) bad(`${f}: v HTML je málo textu`);
    if (/opacity:\s*0[^.]/.test(h)) bad(`${f}: v HTML je neviditelný obsah`);
    for (const m of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const p = m[1].split(/[?#]/)[0];
      if (!exists(p)) bad(`${f}: odkaz na neexistující ${m[1]}`);
      const id = m[1].split("#")[1];
      if (id && !fs.readFileSync(p === "/" ? "dist/index.html" : `dist${p}.html`, "utf8").includes(`id="${id}"`)) bad(`${f}: chybí cíl kotvy ${m[1]}`);
    }
    for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { bad(`${f}: neplatná strukturovaná data`); }
  }
  const sm = [...fs.readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/www\.aufinauto\.cz([^<]*)/g)].map((m) => m[1]);
  for (const p of sm) if (!exists(p)) bad(`sitemap: ${p} neexistuje`);
  for (const f of pages) {
    const p = f.slice(4).replace(/\.html$/, "").replace(/^\/index$/, "/");
    const noindex = /name="robots" content="noindex/.test(fs.readFileSync(f, "utf8"));
    if (noindex === sm.includes(p)) bad(`sitemap: ${p} – neshoda s indexací`);
  }
  if (!problems) ok(`${pages.length} stránek: obsah v HTML, unikátní meta a H1, funkční odkazy, bez zakázaných výrazů a tokenů (${sm.length} adres v sitemap)`);
}

const vercel = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
vercel.cleanUrls === true ? ok("vercel.json: cleanUrls") : fail("vercel.json: chybí cleanUrls – podstránky by vracely 404");
const noindexRule = (vercel.headers || []).find((h) => h.headers?.some((x) => x.key === "X-Robots-Tag"));
noindexRule?.missing?.some((m) => m.type === "host" && /aufinauto/.test(m.value))
  ? ok("vercel.json: noindex jen mimo aufinauto.cz")
  : fail("vercel.json: pravidlo X-Robots-Tag musí platit jen MIMO produkční doménu");

const url = process.argv[2];
if (url) {
  console.log(`3) Živý web ${url}`);
  const paths = ["/", "/auta-k-prodeji", "/vykup-auta", "/kontakt", "/auta-na-splatky-bez-registru", "/auto-na-splatky-s-exekuci", "/auto-na-splatky-bez-akontace", "/blog", "/blog/auto-na-splatky-po-insolvenci", "/blog/auto-na-splatky-podminky", "/sitemap.xml", "/robots.txt"];
  for (const [p, code] of [["/blog/kupni-smlouva-auto-na-splatky-vzor", 410], ["/tato-stranka-neexistuje", 404], ["/auto/neexistuje", 404]]) {
    const { status } = await fetch(new URL(p, url));
    status === code ? ok(`${p}: HTTP ${status}`) : fail(`${p}: HTTP ${status}, má být ${code}`);
  }
  for (const p of paths) {
    try {
      const res = await fetch(new URL(p, url), { redirect: "follow" });
      const tag = res.headers.get("x-robots-tag") || "";
      const body = await res.text();
      if (res.status !== 200) fail(`${p}: HTTP ${res.status}`);
      else if (/noindex/i.test(tag)) fail(`${p}: hlavička X-Robots-Tag „${tag}“`);
      else if (p === "/robots.txt" && /Disallow:\s*\/\s*$/m.test(body)) fail("robots.txt zakazuje celý web");
      else if (/<meta name="robots" content="[^"]*noindex/i.test(body)) fail(`${p}: meta robots noindex v HTML`);
      else ok(`${p}: indexovatelné (HTTP 200)`);
    } catch (e) {
      fail(`${p}: ${e.message}`);
    }
  }
}

console.log(errors.length ? `\nNALEZENO PROBLÉMŮ: ${errors.length}` : "\nVše v pořádku.");
process.exit(errors.length ? 1 : 0);
