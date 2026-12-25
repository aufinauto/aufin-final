/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Odeslání poptávky ze všech formulářů webu (pronájem, auta k prodeji, výkup, kontakt).
 * Na ostrém webu: uložení do Firestore `inquiries` + EmailJS + Telegram (přes server /api/lead).
 * Kanály jsou na sobě nezávislé – výpadek jednoho (např. vyčerpaný limit databáze)
 * poptávku neztratí. V náhledu (viz siteEnv) se NIC neodesílá.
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

async function sendEmail(lead: LeadInput, text: string) {
  const { default: emailjs } = await import("@emailjs/browser");
  const label = carLabel(lead.car);
  await withTimeout(
    emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      {
        from_name: lead.name,
        from_email: lead.email || "(nevyplněn)",
        phone: lead.phone,
        car: lead.type === "installment" ? label : `[${LEAD_TYPE_LABELS[lead.type].toUpperCase()}] ${label}`,
        message: text,
      },
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY
    ),
    15_000
  );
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

/**
 * Vrací `{ preview: true }`, pokud běží náhled a nic se neodeslalo.
 * Výjimku vyhodí jen tehdy, když se poptávku nepodařilo předat žádnou cestou.
 */
export async function submitLead(lead: LeadInput): Promise<{ preview: boolean }> {
  const details = Object.fromEntries(Object.entries({ ...lead.details, ...leadSource() }).filter(([, v]) => v));

  if (IS_PREVIEW) {
    console.info("[NÁHLED] Poptávka NEBYLA odeslána (databáze/e-mail/Telegram vypnuto):", {
      ...lead,
      details,
      photos: lead.photos?.map((p) => `${Math.round(p.length / 1024)} kB`),
    });
    await new Promise((r) => setTimeout(r, 400));
    return { preview: true };
  }

  let photoNote = "";
  let saved = false;
  try {
    photoNote = await saveToDatabase(lead, details);
    saved = true;
  } catch (err) {
    console.error("Poptávku se nepodařilo uložit do databáze:", err);
    photoNote = "⚠ Poptávka není v administraci (databáze nedostupná).";
    if (lead.photos?.length) photoNote += " Fotky si vyžádejte od zákazníka.";
  }

  const text = [...Object.entries(details).map(([k, v]) => `${k}: ${v}`), photoNote, lead.message || "(bez zprávy)"].filter(Boolean).join("\n");
  const sent = await Promise.allSettled([sendEmail(lead, text), notify(lead, text)]);
  sent.forEach((r) => r.status === "rejected" && console.error("Kanál poptávky selhal:", r.reason));
  if (!saved && sent.every((r) => r.status === "rejected")) throw new Error("Poptávku se nepodařilo odeslat.");

  // Úspěšně odeslaný formulář (doporučená událost GA4). Jen typ a vůz, žádné osobní údaje.
  track("generate_lead", { event_category: "lead", lead_type: lead.type, event_label: lead.type === "installment" ? lead.car || "unspecified" : lead.type });
  return { preview: false };
}
