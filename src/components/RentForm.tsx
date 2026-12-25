/**
 * Krátká poptávka pronájmu – hlavní stránka, vstupní stránky, články i detail vozu.
 * Povinné je jen jméno a telefon; vůz se předvyplní podle stránky.
 */
import { useState, type FormEvent } from "react";
import { ChevronRight } from "lucide-react";
import type { Car } from "../types";
import { formatCzk, installmentTerms } from "../lib/installment";
import { rentCarPath } from "../lib/rentCars";
import { SITE_URL } from "../lib/siteEnv";
import { isBot, submitLead } from "../lib/leads";
import { PrivacyNote, ContactCards, HoneypotField, PHONE_INPUT, SUBMIT_ERROR, SubmitSuccess } from "./site/Chrome";

const EMPTY = { name: "", phone: "", email: "", car: "", message: "" };

interface Props {
  title: string;
  text: string;
  label?: string;
  waText: string;
  trackLabel: string;
  /** Vozy do výběru. */
  cars?: Car[];
  /** Konkrétní vůz (detail) – výběr se nahradí jeho názvem. */
  car?: Car;
  className?: string;
}

export default function RentForm({ title, text, label = "Nezávazná poptávka", waText, trackLabel, cars = [], car, className = "" }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<null | { preview: boolean }>(null);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBot(e.currentTarget)) return setSubmitted({ preview: false });
    setSubmitting(true);
    try {
      const t = car && installmentTerms(car);
      const result = await submitLead({
        type: "installment",
        ...form,
        car: car ? car.name : form.car,
        details: car
          ? {
              "Odkaz na vůz": `${SITE_URL}${rentCarPath(car)}`,
              ...(t?.monthly ? { "Nájemné od": formatCzk(t.monthly) } : {}),
              ...(t?.pickup ? { "Při převzetí": formatCzk(t.pickup) } : {}),
            }
          : undefined,
      });
      setSubmitted(result);
      setForm(EMPTY);
    } catch (err) {
      console.error("Chyba při odesílání poptávky:", err);
      alert(SUBMIT_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="formular" className={`py-14 md:py-20 px-4 sm:px-6 ${className}`}>
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-8 lg:gap-12 lg:items-center">
        <div>
          <span className="text-brand-deep font-bold tracking-wider text-sm uppercase mb-2 block">{label}</span>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">{title}</h2>
          <p className="text-ink/70 text-lg mb-8">{text}</p>
          <ContactCards waText={waText} trackLabel={trackLabel} />
        </div>

        <div className="bg-card rounded-3xl border border-line p-5 sm:p-8 shadow-sm">
          {submitted ? (
            <SubmitSuccess preview={submitted.preview} onReset={() => setSubmitted(null)}>
              Děkujeme za váš zájem. Ozveme se vám zpravidla do 30 minut.
            </SubmitSuccess>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <HoneypotField />
              {car && (
                <div className="rounded-xl border border-line px-4 py-3 text-sm">
                  <span className="text-ink/60">Vůz:</span> <strong>{car.name}{car.details?.year ? ` (${car.details.year})` : ""}</strong>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="f-name" className="field-label">Jméno a příjmení</label>
                  <input id="f-name" type="text" required minLength={2} maxLength={120} autoComplete="name" placeholder="Jan Novák" className="field" value={form.name} onChange={set("name")} />
                </div>
                <div>
                  <label htmlFor="f-phone" className="field-label">Telefon</label>
                  <input id="f-phone" {...PHONE_INPUT} className="field" value={form.phone} onChange={set("phone")} />
                </div>
                <div className={car ? "sm:col-span-2" : ""}>
                  <label htmlFor="f-email" className="field-label">E-mail <span className="font-normal text-ink/50">(volitelné)</span></label>
                  <input id="f-email" type="email" maxLength={160} autoComplete="email" placeholder="jan.novak@email.cz" className="field" value={form.email} onChange={set("email")} />
                </div>
                {!car && (
                  <div>
                    <label htmlFor="f-car" className="field-label">Mám zájem o vůz <span className="font-normal text-ink/50">(volitelné)</span></label>
                    <select id="f-car" className="field" value={form.car} onChange={set("car")}>
                      <option value="">Zatím nevím</option>
                      {cars.filter((c) => !c.isComingSoon).map((c) => (
                        <option key={c.id} value={c.name}>{c.name}{c.details?.year ? ` (${c.details.year})` : ""}</option>
                      ))}
                      <option value="other">Jiný vůz</option>
                    </select>
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="f-message" className="field-label">Zpráva <span className="font-normal text-ink/50">(volitelné)</span></label>
                <textarea id="f-message" rows={3} maxLength={2000} placeholder="Na co se chcete zeptat?" className="field resize-none" value={form.message} onChange={set("message")} />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full text-lg">
                {submitting ? <span className="w-6 h-6 border-2 border-ink/20 border-t-ink rounded-full animate-spin" /> : <>Odeslat poptávku <ChevronRight className="w-5 h-5" /></>}
              </button>
              <PrivacyNote />
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
