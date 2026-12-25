/**
 * Trvale odstraněné stránky → HTTP 410 Gone (viz rewrites ve vercel.json).
 * Vyhledávače je díky tomu z indexu vyřadí rychleji než při 404.
 */
export default function handler(_req: any, res: any) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(410).send(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Stránka byla odstraněna | AUFIN AUTO</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#111215;color:#F2F0EC;font:17px/1.6 system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}h1{font-size:32px;line-height:1.2;margin:0 0 12px}a{color:#FF8A3D}</style></head><body><main><h1>Tento článek už na webu není</h1><p>Podívejte se na <a href="/">aktuální nabídku aut</a>, <a href="/vykup-auta">výkup aut</a> nebo <a href="/blog">další články</a>.</p></main></body></html>`);
}
