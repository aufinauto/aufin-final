/**
 * POST /api/lead – upozornění na novou poptávku do Telegramu (Vercel serverová funkce).
 *
 * Token bota je jen v proměnných prostředí serveru (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID),
 * nikdy v kódu webu. Ochrana proti zneužití: jen z vlastní domény, kontrola a zkrácení polí
 * a limit počtu požadavků z jedné IP adresy. Do logů se nepíší údaje zákazníků ani token.
 */

const ALLOWED_ORIGINS = ["https://www.aufinauto.cz", "https://aufinauto.cz"];
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 6;
const hits = new Map<string, number[]>();

function rateLimited(ip: string, now = Date.now()): boolean {
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Metoda není povolena." });
  }
  if (!ALLOWED_ORIGINS.includes(String(req.headers?.origin || ""))) return res.status(403).json({ error: "Nepovolený původ požadavku." });

  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "?").split(",")[0].trim();
  if (rateLimited(ip)) return res.status(429).json({ error: "Příliš mnoho požadavků, zkuste to později." });

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const lead = {
    type: str(body.type, 40),
    name: str(body.name, 120),
    email: str(body.email, 160),
    phone: str(body.phone, 40),
    car: str(body.car, 200),
    text: str(body.text, 2500),
  };
  if (lead.name.length < 2 || lead.phone.replace(/\D/g, "").length < 9) return res.status(400).json({ error: "Chybí jméno nebo telefon." });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error("api/lead: chybí TELEGRAM_BOT_TOKEN nebo TELEGRAM_CHAT_ID v nastavení serveru.");
    return res.status(503).json({ error: "Upozornění nejsou nastavená." });
  }

  const text = `🚗 Nová poptávka AUFIN AUTO – ${lead.type || "web"}\n\n👤 ${lead.name}\n📧 ${lead.email || "—"}\n📞 ${lead.phone}\n🚘 ${lead.car || "—"}\n💬 ${lead.text || "—"}`;
  try {
    const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!tg.ok) {
      console.error(`api/lead: Telegram odpověděl ${tg.status}`);
      return res.status(502).json({ error: "Upozornění se nepodařilo doručit." });
    }
    return res.status(200).json({ ok: true });
  } catch {
    // Text chyby se neloguje – mohl by obsahovat adresu s tokenem.
    console.error("api/lead: Telegram nedostupný");
    return res.status(502).json({ error: "Upozornění se nepodařilo doručit." });
  }
}
