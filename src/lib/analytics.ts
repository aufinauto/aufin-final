/**
 * Měření návštěvnosti, jen na ostrém webu:
 *  1. Anonymní počítání návštěv bez cookies (Vercel Web Analytics) – běží u všech, viz startVisitCounter.
 *  2. Google Analytics – spustí se AŽ po souhlasu návštěvníka.
 * Nikam se neposílá jméno, telefon, e-mail ani text zprávy.
 */
import { IS_PREVIEW } from "./siteEnv";

const GA_ID = "G-102H474013";
const CONSENT_KEY = "aufin-consent";
const CONSENT_DAYS = 180;
const SOURCE_KEY = "aufin-source";

export type Consent = "granted" | "denied" | null;

export function getConsent(): Consent {
  try {
    const raw = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null");
    if (!raw || Date.now() - raw.at > CONSENT_DAYS * 864e5) return null;
    return raw.analytics ? "granted" : "denied";
  } catch {
    return null;
  }
}

export function setConsent(granted: boolean) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: granted, at: Date.now() }));
  } catch {
    /* soukromé okno – zeptáme se znovu příště */
  }
  if (granted) {
    startAnalytics();
    return;
  }
  // Odvolání souhlasu: zastavit měření a smazat už uložené analytické cookies.
  (window as any)[`ga-disable-${GA_ID}`] = true;
  try { sessionStorage.removeItem(SOURCE_KEY); } catch { /* nic */ }
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0].trim();
    if (!name.startsWith("_ga")) continue;
    const base = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    document.cookie = base;
    document.cookie = `${base}; domain=.${location.hostname.replace(/^www\./, "")}`;
  }
}

/** Anonymní počítání návštěv bez cookies. Z adresy se posílá jen stránka, bez parametrů. */
export function startVisitCounter() {
  if (IS_PREVIEW) return;
  import("@vercel/analytics")
    .then(({ inject }) => inject({ mode: "production", beforeSend: (e) => ({ ...e, url: e.url.split(/[?#]/)[0] }) }))
    .catch(() => { /* měření nesmí ovlivnit web */ });
}

/** Spustí Google Analytics, pokud je souhlas. Volá se při načtení stránky a po udělení souhlasu. */
export function startAnalytics() {
  if (getConsent() !== "granted") return;
  rememberSource();
  const w = window as any;
  w[`ga-disable-${GA_ID}`] = false;
  if (IS_PREVIEW || w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function () { w.dataLayer.push(arguments); };
  w.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  w.gtag("js", new Date());
  w.gtag("config", GA_ID);
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

/** Událost do Analytics (bez souhlasu nedělá nic). */
export function track(event: string, params: Record<string, string> = {}) {
  (window as any).gtag?.("event", event, params);
}

export const trackContact = (event: "click_phone" | "click_whatsapp" | "click_email", label: string) =>
  track(event, { event_category: "contact", event_label: label });

/** Odkud návštěvník přišel (doména nebo UTM) – bez osobních údajů. */
function describeSource(): string {
  const q = new URLSearchParams(location.search);
  const utm = ["utm_source", "utm_medium", "utm_campaign"].map((k) => q.get(k)?.slice(0, 60)).filter(Boolean).join(" / ");
  if (utm) return utm;
  try {
    const host = new URL(document.referrer).hostname;
    return host && host !== location.hostname ? host : "";
  } catch {
    return "";
  }
}

/** Se souhlasem si první zdroj a vstupní stránku pamatuje po dobu návštěvy (sessionStorage). */
function rememberSource() {
  try {
    if (!sessionStorage.getItem(SOURCE_KEY))
      sessionStorage.setItem(SOURCE_KEY, JSON.stringify({ from: describeSource() || "přímo / neznámý", landing: location.pathname }));
  } catch {
    /* nic */
  }
}

/** Zdroj poptávky pro majitele (administrace, Telegram). */
export function leadSource(): Record<string, string> {
  let stored: { from?: string; landing?: string } = {};
  try {
    stored = JSON.parse(sessionStorage.getItem(SOURCE_KEY) || "{}");
  } catch {
    /* nic */
  }
  return {
    "Zdroj návštěvy": stored.from || describeSource() || "nezjištěno",
    ...(stored.landing ? { "Vstupní stránka": stored.landing } : {}),
    "Odesláno ze stránky": location.pathname,
  };
}
