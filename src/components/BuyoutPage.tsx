/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * /vykup-auta – krátká poptávka výkupu: vůz, telefon a nepovinně cena, e-mail a VIN.
 * Fotky zákazník pošle přes WhatsApp (tlačítko nahoře a po odeslání formuláře).
 */

import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { ArrowRight, Banknote, ChevronRight, FileCheck, RefreshCw } from "lucide-react";
import { SITE_URL } from "../lib/siteEnv";
import { isBot, submitLead } from "../lib/leads";
import { BUSINESS_SCHEMA } from "../lib/rentCars";
import FaqList, { faqSchema } from "./site/FaqList";
import { SiteHeader, SiteFooter, WhatsAppButton, PrivacyNote, HoneypotField, PHONE_INPUT, SubmitSuccess, SUBMIT_ERROR, ContactCards, whatsappHref } from "./site/Chrome";
import { trackContact } from "../lib/analytics";

const TITLE = "Výkup aut Praha a celá ČR – nezávazné nacenění | AUFIN AUTO";
const DESCRIPTION =
  "Výkup aut v Praze a po celé ČR. Vyplňte pár údajů o voze, připravíme nezávaznou nabídku. Vykupujeme i auta na úvěr nebo leasing, možnost protiúčtu.";
const CANONICAL = `${SITE_URL}/vykup-auta`;
const WA_TEXT = "Dobrý den, chci nabídnout auto k výkupu.";

const CURRENT_YEAR = new Date().getFullYear();

/** Časté dotazy jen o výkupu – záměrně bez témat pronájmu, ať stránka nekonkuruje hlavní stránce. */
const BUYOUT_FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: "Jak probíhá výkup auta?",
    a: "Pošlete nám základní údaje o voze přes formulář, nebo nám zavolejte. Připravíme vám nabídku a po případné prohlídce vozu ji s vámi doladíme. Když se dohodneme, podepíšeme kupní smlouvu, vyřídíme převod a vyplatíme vám peníze.",
    link: { href: "#formular-vykup", label: "Poslat údaje k výkupu" },
  },
  {
    q: "Jak rychle dostanu peníze za auto?",
    a: "Po dohodě, podpisu kupní smlouvy a převodu auta vám peníze vyplatíme bez zbytečného čekání – můžete je mít na účtu ještě ten samý den.",
  },
  {
    q: "Jaké vozy vykupujete?",
    a: "Vykupujeme osobní vozy různých značek, stáří i stavu. Každý vůz posoudíme individuálně a nabídneme vám férovou výkupní cenu.",
  },
  {
    q: "Vykoupíte i vůz, který je financovaný úvěrem nebo leasingem?",
    a: "Ano, i takový vůz můžeme vykoupit. Každý případ posoudíme individuálně podle způsobu financování a částky, která na něm zbývá uhradit.",
  },
  {
    q: "Vykupujete auta i mimo Prahu?",
    a: "Ano, výkup řešíme po celé České republice. Podle místa a vozu se s vámi domluvíme na prohlídce a předání.",
  },
  {
    q: "Co potřebuji k výkupu auta?",
    a: "K výkupu budete potřebovat doklady k vozidlu, platný doklad totožnosti a všechny klíče od vozu. Pokud máte servisní knížku, faktury nebo jiné doklady k servisní historii, vezměte je také s sebou.",
  },
  {
    q: "Mohu svůj vůz použít na protiúčet?",
    a: "Ano. Hodnotu vašeho vozu můžeme započítat proti kupní ceně jiného auta z naší nabídky.",
    link: { href: "/auta-k-prodeji", label: "Prohlédnout auta k prodeji" },
  },
  {
    q: "Musím s nabídkou na výkup souhlasit?",
    a: "Ne. Odeslání formuláře ani naše nabídka vás k ničemu nezavazují. O prodeji vozu se rozhodnete až vy.",
  },
];

const EMPTY = { brand: "", model: "", year: "", mileage: "", expectedPrice: "", phone: "", email: "", vin: "" };

export default function BuyoutPage() {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<null | { preview: boolean }>(null);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBot(e.currentTarget)) return setSubmitted({ preview: false });
    setSubmitting(true);
    try {
      const result = await submitLead({
        type: "buyout",
        // Jméno se ve zkráceném formuláři neptáme – v administraci a upozornění je místo něj tento popis.
        name: "Zájemce o výkup",
        phone: form.phone,
        email: form.email,
        car: `${form.brand} ${form.model}`.trim(),
        message: "",
        details: {
          "Rok výroby": form.year,
          "Nájezd (km)": form.mileage,
          "Představa o ceně (Kč)": form.expectedPrice || "neuvedeno",
          VIN: form.vin.trim().toUpperCase(),
        },
      });
      setSubmitted(result);
      setForm(EMPTY);
    } catch (err) {
      console.error("Chyba při odesílání poptávky výkupu:", err);
      alert(SUBMIT_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Domů", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Výkup auta", item: CANONICAL },
    ],
  };

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Výkup aut",
    serviceType: "Výkup ojetých aut",
    provider: BUSINESS_SCHEMA,
    areaServed: { "@type": "Country", name: "Česko" },
    description: DESCRIPTION,
    url: CANONICAL,
  };

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-brand selection:text-ink">
      <Helmet>
        <html lang="cs" />
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={CANONICAL} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={CANONICAL} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema(BUYOUT_FAQS))}</script>
        <script type="application/ld+json">{JSON.stringify(serviceSchema)}</script>
      </Helmet>

      <SiteHeader active="vykup" />

      <main>
        <section className="bg-sand">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-16">
            <nav aria-label="Drobečková navigace" className="text-sm text-ink/60 mb-4">
              <a href="/" className="hover:text-ink">Domů</a> <span aria-hidden="true">/</span> <span className="text-ink">Výkup auta</span>
            </nav>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">Výkup aut v Praze a po celé ČR</h1>
            <p className="text-lg text-ink/75 max-w-2xl mb-4">
              Prodejte své auto rychle, jednoduše a bez starostí. Vůz můžeme vykoupit ještě dnes, peníze získáte v den výkupu a veškerou administrativu vyřídíme za vás.
            </p>
            <p className="text-xl md:text-2xl font-bold mb-6">Auto vykoupíme <span className="text-brand-deep">ještě dnes</span>.</p>
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <a href="#formular-vykup" className="btn-primary text-lg">Nechat si nacenit auto <ChevronRight className="w-5 h-5" /></a>
              <a href={whatsappHref(WA_TEXT)} target="_blank" rel="noopener noreferrer" onClick={() => trackContact("click_whatsapp", "buyout_hero")} className="btn-secondary text-lg">Poslat fotky přes WhatsApp</a>
            </div>
            {/* Hlavní výhody výkupu */}
            <div className="grid md:grid-cols-3 gap-3 md:gap-4">
              {[
                { icon: Banknote, t: "Peníze ihned po výkupu", d: "Po podpisu kupní smlouvy a převodu auta můžete mít peníze na účtu ještě ten samý den." },
                { icon: FileCheck, t: "Vše vyřídíme za vás", d: "Postaráme se o potřebnou administrativu spojenou s výkupem." },
                { icon: RefreshCw, t: "Možnost protiúčtu", d: "Hodnotu vašeho vozu můžete využít při koupi jiného auta z naší nabídky." },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="flex md:block gap-4 p-4 md:p-5 rounded-2xl border border-line bg-card">
                  <div className="w-11 h-11 rounded-xl bg-brand-soft flex items-center justify-center shrink-0 md:mb-3">
                    <Icon className="w-5 h-5 text-brand-deep" />
                  </div>
                  <div>
                    <div className="font-bold mb-1">{t}</div>
                    <p className="text-ink/70 text-[15px]">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Průběh výkupu */}
        <section className="px-4 sm:px-6 pt-12 md:pt-16">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-8 lg:gap-14">
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-5">Jak výkup auta probíhá</h2>
              <ol className="space-y-4">
                {[
                  ["Vyplníte krátký formulář", "Stačí značka, model, rok, nájezd a telefon. Fotky nám můžete poslat přes WhatsApp, nabídka pak bude přesnější."],
                  ["Dostanete nezávaznou nabídku", "Vůz posoudíme a ozveme se vám s cenou. O prodeji rozhodujete vy."],
                  ["Domluvíme prohlídku", "Ověříme stav vozu a doklady a nabídku s vámi doladíme."],
                  ["Smlouva, převod a peníze", "Podepíšeme kupní smlouvu, vyřídíme převod a vyplatíme vám domluvenou částku."],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-4">
                    <span className="w-9 h-9 rounded-full bg-brand-soft text-brand-deep font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                    <span><strong className="block">{t}</strong><span className="text-ink/70">{d}</span></span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-5">Co ovlivní výkupní cenu</h2>
              <ul className="list-disc pl-6 space-y-2 text-ink/75 mb-8">
                {["značka, model, motor a výbava", "rok výroby a skutečný nájezd", "technický stav, koroze a poškození", "servisní historie a počet klíčů", "zbývající závazek z úvěru nebo leasingu"].map((x) => <li key={x}>{x}</li>)}
              </ul>
              <h2 className="text-2xl font-extrabold tracking-tight mb-3">Co si připravit k výkupu</h2>
              <p className="text-ink/75">Doklady k vozidlu, platný doklad totožnosti a všechny klíče. Pokud máte servisní knížku nebo faktury za opravy, vezměte je také.</p>
            </div>
          </div>
        </section>

        <section id="formular-vykup" className="py-12 md:py-16 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-8 lg:gap-12 lg:items-start">
            {/* Kontakt – na počítači drží při posouvání dlouhého formuláře na místě */}
            <div className="lg:sticky lg:top-28">
              <span className="text-brand-deep font-bold tracking-wider text-sm uppercase mb-2 block">Rychlé nacenění</span>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4">Nechte si nacenit svůj vůz</h2>
              <p className="text-ink/70 text-lg mb-8">Vyplňte krátký formulář, nebo nám rovnou zavolejte či napište.</p>
              <ContactCards waText={WA_TEXT} trackLabel="buyout_contact" />
            </div>

            <div>
            <div className="bg-card rounded-3xl border border-line p-5 sm:p-8 shadow-sm">
              {submitted ? (
                <SubmitSuccess preview={submitted.preview} onReset={() => setSubmitted(null)}>
                  Děkujeme, údaje o voze jsme přijali. Ozveme se vám s nabídkou. Přesnější cenu vám řekneme, když nám{" "}
                  <a href={whatsappHref("Dobrý den, posílám fotky auta k výkupu.")} target="_blank" rel="noopener noreferrer" onClick={() => trackContact("click_whatsapp", "buyout_photos")} className="text-brand-deep font-semibold underline underline-offset-2">
                    pošlete fotky přes WhatsApp
                  </a>.
                </SubmitSuccess>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <HoneypotField />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="b-brand" className="field-label">Značka *</label>
                      <input id="b-brand" required maxLength={60} placeholder="Škoda" className="field" value={form.brand} onChange={set("brand")} />
                    </div>
                    <div>
                      <label htmlFor="b-model" className="field-label">Model *</label>
                      <input id="b-model" required maxLength={80} placeholder="Octavia" className="field" value={form.model} onChange={set("model")} />
                    </div>
                    <div>
                      <label htmlFor="b-year" className="field-label">Rok výroby *</label>
                      <input id="b-year" type="number" inputMode="numeric" required min={1950} max={CURRENT_YEAR} placeholder="2015" className="field" value={form.year} onChange={set("year")} />
                    </div>
                    <div>
                      <label htmlFor="b-mileage" className="field-label">Nájezd (km) *</label>
                      <input id="b-mileage" type="number" inputMode="numeric" required min={0} max={2000000} placeholder="180000" className="field" value={form.mileage} onChange={set("mileage")} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="b-price" className="field-label">Vaše představa o ceně <span className="font-normal text-ink/50">(nepovinné)</span></label>
                    <div className="relative">
                      <input id="b-price" type="number" inputMode="numeric" min={0} className="field pr-12" value={form.expectedPrice} onChange={set("expectedPrice")} />
                      <span aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 text-ink/50 pointer-events-none">Kč</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5">
                    <div>
                      <label htmlFor="b-phone" className="field-label">Telefon *</label>
                      <input id="b-phone" {...PHONE_INPUT} className="field" value={form.phone} onChange={set("phone")} />
                    </div>
                    <div>
                      <label htmlFor="b-email" className="field-label">E-mail <span className="font-normal text-ink/50">(nepovinné)</span></label>
                      <input id="b-email" type="email" maxLength={160} autoComplete="email" className="field" value={form.email} onChange={set("email")} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="b-vin" className="field-label">VIN <span className="font-normal text-ink/50">(nepovinné, urychlí ocenění)</span></label>
                    <input id="b-vin" maxLength={20} autoComplete="off" autoCapitalize="characters" className="field uppercase" value={form.vin} onChange={set("vin")} />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-primary w-full text-lg">
                    {submitting ? <span className="w-6 h-6 border-2 border-ink/20 border-t-ink rounded-full animate-spin" /> : <>Zjistit výkupní cenu <ChevronRight className="w-5 h-5" /></>}
                  </button>
                  <PrivacyNote lead="Ocenění je zdarma a nezávazné." />
                </form>
              )}
            </div>
            </div>
          </div>
        </section>

        {/* Časté dotazy */}
        <section id="caste-dotazy" className="py-12 md:py-20 bg-sand px-4 sm:px-6">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <span className="text-brand-deep font-bold tracking-wider text-sm uppercase mb-2 block">Časté dotazy</span>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">Výkup auta – odpovědi</h2>
            </div>
            <FaqList
              items={BUYOUT_FAQS.map((f) => ({
                ...f,
                extra: f.link && (
                  <a href={f.link.href} className="mt-2 flex items-center gap-1 font-semibold text-brand-deep hover:underline underline-offset-4 w-fit">
                    {f.link.label} <ArrowRight className="w-4 h-4" />
                  </a>
                ),
              }))}
            />
          </div>
        </section>
      </main>

      <SiteFooter />
      <WhatsAppButton text={WA_TEXT} />
    </div>
  );
}
