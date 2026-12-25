/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Odeslání poptávky ze všech formulářů webu (pronájem, auta k prodeji, výkup, kontakt).
 * Na ostrém webu: upozornění na Telegram (přes server /api/lead) + uložení do Firestore `inquiries`
 * pro administraci. E-mail se neposílá (rozhodnutí majitele 25. 12. 2026).
 * Cesty jsou na sobě nezávislé – výpadek databáze poptávku neztratí ani nezdrží.
 * V náhledu (viz siteEnv) se NIC neodesílá.
 */

import { IS_PREVIEW } from "./siteEnv";
import { leadSource, track } from "./analytics";
import type { InquiryType } from "../types";

export interface LeadInput {
  type: InquiryType;
  name: string;
  /** Nepovinný – prázdný text, když ho zákazník nevyplní. */
  email: string;
  phone: string;
  car: string;
  message: string;
  /** Doplňující údaje (výkup: rok, nájezd, očekávaná cena…). */
  details?: Record<string, string>;
  /** Fotky jako JPEG data URL (jen výkup). */
  photos?: string[];
}

export const LEAD_TYPE_LABELS: Record<InquiryType, string> = {
  installment: "Pronájem",
  cash: "Auta k prodeji",
  buyout: "Výkup auta",
  contact: "Obecný dotaz",
};

/** Název skrytého pole proti robotům (viz HoneypotField v Chrome.tsx). */
export const HONEYPOT = "aufin_kontrola";
/** true = formulář vyplnil robot (skryté pole člověk nevidí). */
export const isBot = (form: HTMLFormElement) => !!new FormData(form).get(HONEYPOT);

const carLabel = (car: string) => (car && car !== "other" ? car : "Nespecifikováno / individuální");

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Vypršel časový limit")), ms))]);

async function saveToDatabase(lead: LeadInput, details: Record<string, string>): Promise<string> {
  const [{ addDoc, collection, serverTimestamp }, { db }] = await Promise.all([import("firebase/firestore"), import("./firebase")]);
  const ref = await withTimeout(
    addDoc(collection(db, "inquiries"), {
      type: lead.type,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      car: lead.car,
      message: lead.message,
      details,
      ...(lead.photos?.length ? { photoCount: lead.photos.length } : {}),
      createdAt: serverTimestamp(),
    }),
    12_000
  );
  if (!lead.photos?.length) return "";
  // Každá fotka jako samostatný dokument navázaný na poptávku (limit 1 MB na dokument).
  const saved = await Promise.allSettled(
    lead.photos.map((data, index) =>
      withTimeout(addDoc(collection(db, "inquiryPhotos"), { inquiryId: ref.id, index, data, createdAt: serverTimestamp() }), 45_000)
    )
  );
  const ok = saved.filter((r) => r.status === "fulfilled").length;
  return `Fotky: ${ok} z ${lead.photos.length} uloženo v administraci`;
}

/** Upozornění na Telegram – token zná jen server (api/lead.ts). */
async function notify(lead: LeadInput, text: string) {
  const res = await withTimeout(
    fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: LEAD_TYPE_LABELS[lead.type], name: lead.name, email: lead.email, phone: lead.phone, car: carLabel(lead.car), text }),
    }),
    15_000
  );
  if (!res.ok) throw new Error(`Upozornění se neodeslalo (HTTP ${res.status})`);
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Telegram je jediné okamžité upozornění, proto se po výpadku zkusí ještě jednou (u chyb 4xx to nemá smysl). */
async function notifyWithRetry(lead: LeadInput, text: string) {
  try {
    await notify(lead, text);
  } catch (err) {
    if (err instanceof Error && /HTTP 4/.test(err.message)) throw err;
    console.warn("Upozornění se nepodařilo, zkouším znovu.");
    await sleep(1500);
    await notify(lead, text);
  }
}

/**
 * Vrací `{ preview: true }`, pokud běží náhled a nic se neodeslalo.
 * Výjimku vyhodí jen tehdy, když se poptávku nepodařilo předat žádnou cestou.
 */
export async function submitLead(lead: LeadInput): Promise<{ preview: boolean }> {
  const details = Object.fromEntries(Object.entries({ ...lead.details, ...leadSource() }).filter(([, v]) => v));

  if (IS_PREVIEW) {
    console.info("[NÁHLED] Poptávka NEBYLA odeslána (databáze/Telegram vypnuto):", {
      ...lead,
      details,
      photos: lead.photos?.map((p) => `${Math.round(p.length / 1024)} kB`),
    });
    await new Promise((r) => setTimeout(r, 400));
    return { preview: true };
  }

  // Na databázi se čeká nejvýš 3 sekundy, aby pomalá odpověď nezdržela upozornění ani zákazníka.
  const db: { note: string | null } = { note: null };
  const save = saveToDatabase(lead, details).then(
    (note) => { db.note = note; return true; },
    (err) => { console.error("Poptávku se nepodařilo uložit do databáze:", err); return false; }
  );
  await Promise.race([save, sleep(3000)]);
  const dbNote = db.note ?? `⚠ Poptávka možná není v administraci (databáze neodpověděla).${lead.photos?.length ? " Fotky si vyžádejte od zákazníka." : ""}`;

  const text = [...Object.entries(details).map(([k, v]) => `${k}: ${v}`), dbNote, lead.message || "(bez zprávy)"].filter(Boolean).join("\n");
  const notified = await notifyWithRetry(lead, text).then(
    () => true,
    (err) => { console.error("Upozornění na Telegram selhalo:", err); return false; }
  );
  if (!notified && !(await save)) throw new Error("Poptávku se nepodařilo odeslat.");

  // Úspěšně odeslaný formulář (doporučená událost GA4). Jen typ a vůz, žádné osobní údaje.
  track("generate_lead", { event_category: "lead", lead_type: lead.type, event_label: lead.type === "installment" ? lead.car || "unspecified" : lead.type });
  return { preview: false };
}
