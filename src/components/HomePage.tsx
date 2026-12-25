/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hlavní stránka – nabídka aut bez registru a doložení příjmů.
 */

import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight, Banknote, BookOpen, Car as CarIcon, CheckCircle2, ChevronRight, FileText, Gavel,
  HandCoins, RefreshCw, Scale, ShieldCheck, Wallet, Zap,
} from "lucide-react";
import { HOME_FAQS } from "../faqs";
import { STATIC_POSTS } from "../blogPosts";
import { SITE_URL } from "../lib/siteEnv";
import { monthlyRent } from "../lib/installment";
import { BUSINESS_SCHEMA, rentCarPath } from "../lib/rentCars";
import { useRentCars } from "../lib/useRentCars";
import RentCarCard from "./RentCarCard";
import RentForm from "./RentForm";
import FaqList, { faqSchema } from "./site/FaqList";
import { SiteHeader, SiteFooter, WhatsAppButton, PHONE_DISPLAY } from "./site/Chrome";

export const HOME_TITLE = "Auta bez registru a doložení příjmů | AUFIN AUTO";
export const HOME_DESCRIPTION =
  "Auta bez registru a doložení příjmů, i s exekucí nebo po insolvenci. Prohlédněte si aktuální nabídku vozidel k dlouhodobému pronájmu.";

const steps = [
  { icon: CarIcon, title: "Vyberte si vůz", text: "V detailu každého auta vidíte měsíční nájemné i počáteční platbu při převzetí." },
  { icon: FileText, title: "Schválení do 30 min", text: "Zpravidla do 30 minut vám řekneme, jestli se domluvíme. Registry nekontrolujeme, stačí dva doklady." },
  { icon: Zap, title: "Podepíšete a odjíždíte", text: "Projdeme smlouvu, auto si převezmete a můžete s ním odjet ještě ten den." },
];

const situations = [
  { icon: ShieldCheck, href: "/auta-na-splatky-bez-registru", title: "Mám záznam v registru", text: "Co kontrolujeme, co ne a jaké doklady vám stačí." },
  { icon: Gavel, href: "/auto-na-splatky-s-exekuci", title: "Mám exekuci", text: "Jak postupujeme a co si předem spočítat." },
  { icon: Scale, href: "/blog/auto-na-splatky-po-insolvenci", title: "Jsem v insolvenci nebo po ní", text: "Na co myslet během oddlužení a po jeho skončení." },
  { icon: Wallet, href: "/auto-na-splatky-bez-akontace", title: "Kolik zaplatím na začátku", text: "Jaké platby vás čekají a co se platí zvlášť." },
];

const NO_FILTER = { brand: "", maxPrice: 12000 };

export default function HomePage({ onAdmin }: { onAdmin?: () => void }) {
  const { cars, loading, error } = useRentCars();
  const [filters, setFilters] = useState(NO_FILTER);

  // Nabídka: na počítači max. 2 řádky vozů, zbytek po kliknutí na „Zobrazit vše“.
  const [showAllCars, setShowAllCars] = useState(false);
  const [gridCols, setGridCols] = useState(4);
  useEffect(() => {
    // Stejné zlomy jako mřížka: sm 640 = 2, lg 1024 = 3, xl 1280 = 4 sloupce
    const update = () => {
      const w = window.innerWidth;
      setGridCols(w >= 1280 ? 4 : w >= 1024 ? 3 : w >= 640 ? 2 : 1);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const carLimit = Math.max(gridCols * 2, 4);

  const filtered = cars.filter((c) => (!filters.brand || c.brand === filters.brand) && monthlyRent(c) <= filters.maxPrice);
  const brands = [...new Set(cars.map((c) => c.brand).filter(Boolean))];

  const websiteSchema = {
    "@context": "https://schema.org",
    "@graph": [
      BUSINESS_SCHEMA,
      { "@type": "WebSite", "@id": `${SITE_URL}/#web`, url: `${SITE_URL}/`, name: "AUFIN AUTO", inLanguage: "cs", publisher: { "@id": `${SITE_URL}/#firma` } },
    ],
  };
  const carListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Auta k dlouhodobému pronájmu",
    itemListElement: cars.filter((c) => !c.isComingSoon).map((c, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}${rentCarPath(c)}`, name: c.name })),
  };

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-brand selection:text-ink">
      <Helmet>
        <html lang="cs" />
        <title>{HOME_TITLE}</title>
        <meta name="description" content={HOME_DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta property="og:title" content={HOME_TITLE} />
        <meta property="og:description" content={HOME_DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(websiteSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(carListSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema(HOME_FAQS))}</script>
      </Helmet>

      <SiteHeader active="pronajem" />

      <main>
        {/* Úvod */}
        <section className="relative overflow-hidden bg-sand">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-20 grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-center">
            <div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-5">
                Auta <span className="text-brand-deep">bez registru a doložení příjmů</span>
              </h1>
              <p className="text-lg text-ink/75 max-w-xl mb-4 leading-relaxed">
                Potřebujete auto, ale máte záznam v registru, exekuci nebo insolvenci? U nás rozhoduje individuální přístup.
              </p>
              <p className="text-xl md:text-2xl font-bold mb-6">Odjeďte s autem <span className="text-brand-deep">ještě dnes</span>.</p>

              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 mb-8 text-[15px]">
                {["Bez kontroly registrů", "Bez doložení příjmů", "Rychlé vyřízení", "Transparentní podmínky"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-brand-deep shrink-0" /> {t}
                  </li>
                ))}
              </ul>

              <a href="#nabidka-aut" className="btn-primary w-full sm:w-auto text-lg px-8">
                Prohlédnout nabídku vozidel <ChevronRight className="w-5 h-5" />
              </a>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink/70">
                <a href="/vykup-auta" className="inline-flex items-center gap-1 whitespace-nowrap hover:text-brand-deep underline-offset-4 hover:underline">
                  Chcete prodat své auto? <strong className="text-ink">Výkup vozů</strong> <ArrowRight className="w-4 h-4" />
                </a>
                <a href="/auta-k-prodeji" className="inline-flex items-center gap-1 whitespace-nowrap hover:text-brand-deep underline-offset-4 hover:underline">
                  Chcete auto rovnou koupit? <strong className="text-ink">Auta k prodeji</strong> <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <img
              src="/hero-960.webp"
              srcSet="/hero-640.webp 640w, /hero-960.webp 960w, /hero-1536.webp 1536w"
              sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw"
              alt="Bílá Škoda Octavia s registrační značkou AUFINAUTO.CZ"
              width={1536}
              height={1152}
              fetchPriority="high"
              className="w-full aspect-[4/3] object-cover rounded-3xl shadow-xl"
            />
          </div>
        </section>

        {/* Nabídka */}
        <section id="nabidka-aut" className="py-16 md:py-24 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8">
              <div>
                <span className="text-brand-deep font-bold tracking-wider text-sm uppercase mb-2 block">Aktuální nabídka</span>
                <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">Nabídka aut</h2>
                <p className="text-lg font-semibold mt-3">Odjeďte s autem <span className="text-brand-deep">ještě dnes</span>.</p>
              </div>
            </div>

            {/* Filtry mají smysl až u větší nabídky */}
            {cars.length > 4 && (
              <div className="mb-8 p-4 sm:p-5 bg-sand rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4 sm:gap-6 items-end">
                <div>
                  <label htmlFor="filter-brand" className="field-label">Značka</label>
                  <select id="filter-brand" value={filters.brand} onChange={(e) => setFilters({ ...filters, brand: e.target.value })} className="field">
                    <option value="">Všechny značky</option>
                    {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-price" className="field-label">Nájemné do {filters.maxPrice.toLocaleString("cs-CZ")} Kč / měsíc</label>
                  <input id="filter-price" type="range" min="1000" max="12000" step="500" value={filters.maxPrice}
                    onChange={(e) => setFilters({ ...filters, maxPrice: parseInt(e.target.value) })} className="w-full accent-brand h-11" />
                </div>
                <button type="button" onClick={() => setFilters(NO_FILTER)} className="btn-secondary py-3">Resetovat</button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-96 rounded-2xl bg-sand animate-pulse" />)
                : (showAllCars ? filtered : filtered.slice(0, carLimit)).map((car) => <RentCarCard key={car.id} car={car} />)}
            </div>

            {!loading && filtered.length > carLimit && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  aria-expanded={showAllCars}
                  onClick={() => {
                    if (showAllCars) document.getElementById("nabidka-aut")?.scrollIntoView({ behavior: "smooth" });
                    setShowAllCars(!showAllCars);
                  }}
                  className="btn-secondary"
                >
                  {showAllCars ? "Zobrazit méně" : `Zobrazit vše (${filtered.length})`} <ChevronRight className={`w-5 h-5 ${showAllCars ? "-rotate-90" : "rotate-90"}`} />
                </button>
              </div>
            )}

            {!loading && filtered.length === 0 && (
              <div className="text-center py-12 px-6 bg-sand rounded-2xl border border-line">
                <p className="text-lg font-semibold mb-2">
                  {cars.length ? "Filtru neodpovídá žádný vůz." : error ? "Nabídku vozů se teď nepodařilo načíst." : "Nabídku vozů právě aktualizujeme."}
                </p>
                <p className="text-ink/70 mb-5">
                  {error ? `Zkuste stránku obnovit později, nebo nám zavolejte na ${PHONE_DISPLAY}. Aktuální vozy vám řekneme.` : "Napište nám, jaké auto hledáte. Ozveme se s aktuální nabídkou."}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  {cars.length > 0 && <button type="button" onClick={() => setFilters(NO_FILTER)} className="btn-secondary">Zrušit filtr</button>}
                  <a href="#formular" className="btn-primary">Poslat poptávku</a>
                </div>
              </div>
            )}

            <a href="/auta-k-prodeji" className="group mt-8 flex items-center gap-4 p-5 rounded-2xl border border-line hover:border-ink/30 bg-card transition-colors">
              <span className="w-11 h-11 rounded-xl bg-sand flex items-center justify-center shrink-0"><Banknote className="w-5 h-5 text-brand-deep" /></span>
              <span className="flex-1">
                <span className="block font-bold mb-0.5">Chcete auto koupit?</span>
                <span className="block text-sm text-ink/70">Prohlédněte si ojeté vozy k přímému prodeji.</span>
              </span>
              <ChevronRight className="w-5 h-5 text-ink/40 group-hover:text-brand-deep" />
            </a>
          </div>
        </section>

        {/* Jak to funguje */}
        <section id="jak-to-funguje" className="py-16 md:py-24 bg-sand px-4 sm:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <span className="text-brand-deep font-bold tracking-wider text-sm uppercase mb-2 block">Jednoduchý proces</span>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">Jak to u nás funguje</h2>
            </div>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="bg-card p-6 md:p-8 rounded-2xl border border-line">
                  <div className="flex items-center justify-between mb-5">
                    <span className="w-14 h-14 rounded-2xl bg-brand-soft flex items-center justify-center"><Icon className="w-7 h-7 text-brand-deep" /></span>
                    <span className="text-4xl font-extrabold text-ink/15" aria-hidden="true">{i + 1}</span>
                  </div>
                  <h3 className="text-xl font-bold mb-2">{title}</h3>
                  <p className="text-ink/70">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Výkup */}
        <section className="px-4 sm:px-6 pt-16 md:pt-24">
          <div className="max-w-7xl mx-auto rounded-3xl border border-brand/40 bg-brand-soft p-6 sm:p-10 lg:p-12 grid lg:grid-cols-[1.4fr_1fr] gap-8 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-3">Výkup aut v Praze a po celé ČR</h2>
              <p className="text-ink/75 text-lg max-w-xl mb-6">Prodejte své auto rychle, jednoduše a bez starostí. Vůz můžeme vykoupit ještě dnes, peníze získáte v den výkupu a veškerou administrativu vyřídíme za vás.</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <a href="/vykup-auta#formular-vykup" className="btn-primary">Nechat si nacenit auto <ChevronRight className="w-5 h-5" /></a>
                <a href="/vykup-auta" className="btn-secondary">Jak výkup probíhá</a>
              </div>
            </div>
            <ul className="space-y-4">
              {[
                { icon: HandCoins, t: "Výkup možný ještě dnes" },
                { icon: Banknote, t: "Peníze ihned po výkupu" },
                { icon: RefreshCw, t: "Možnost protiúčtu" },
              ].map(({ icon: Icon, t }) => (
                <li key={t} className="flex items-center gap-3 font-semibold"><Icon className="w-6 h-6 text-brand-deep shrink-0" /> {t}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Rozcestník podle situace */}
        <section className="pt-16 md:pt-24 pb-4 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-2xl mb-10">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Jaká je vaše situace?</h2>
              <p className="text-ink/70 text-lg">Nabízíme auta bez kontroly registrů, i pro zákazníky s exekucí, v insolvenci nebo po jejím skončení. Ke každému přistupujeme individuálně.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {situations.map(({ icon: Icon, href, title, text }) => (
                <a key={href} href={href} className="group p-6 rounded-2xl border border-line bg-card hover:border-brand transition-colors flex flex-col">
                  <Icon className="w-7 h-7 text-brand-deep mb-4" />
                  <h3 className="font-bold text-lg mb-1">{title}</h3>
                  <p className="text-ink/70 text-[15px] mb-4">{text}</p>
                  <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-brand-deep">Přečíst <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <RentForm
          title="Získejte auto ještě dnes"
          text="Nechte nám jméno a telefon. Ozveme se vám zpravidla do 30 minut s nezávaznou nabídkou."
          waText="Dobrý den, mám zájem o auto z nabídky AUFIN AUTO."
          trackLabel="contact_section"
          cars={cars}
        />

        {/* Časté dotazy */}
        <section id="caste-dotazy" className="py-16 md:py-24 bg-sand px-4 sm:px-6">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-center mb-10">Auta bez registru – časté dotazy</h2>
            <FaqList items={HOME_FAQS} />
            <div className="mt-10 text-center">
              <a href="#formular" className="btn-primary">Mám dotaz – kontaktujte mě <ChevronRight className="w-5 h-5" /></a>
            </div>
          </div>
        </section>

        {/* Rádce */}
        <section className="py-16 md:py-20 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between gap-4 mb-8">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">Rádce</h2>
              <a href="/blog" className="font-semibold text-brand-deep hover:underline underline-offset-4 whitespace-nowrap">Všechny články</a>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              {STATIC_POSTS.map((p) => (
                <a key={p.slug} href={`/blog/${p.slug}`} className="group flex gap-4 p-6 rounded-2xl border border-line bg-card hover:border-ink/30 transition-colors">
                  <BookOpen className="w-6 h-6 text-brand-deep shrink-0 mt-0.5" />
                  <span>
                    <span className="block font-bold text-lg mb-1 group-hover:text-brand-deep transition-colors">{p.title}</span>
                    <span className="block text-ink/70 text-[15px]">{p.excerpt}</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter onAdmin={onAdmin} />
      <WhatsAppButton />
    </div>
  );
}
