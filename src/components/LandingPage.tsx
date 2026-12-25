/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vstupní stránka z vyhledávání (obsah v landingConfig.ts) – texty, aktuální auta a poptávka.
 */

import { Helmet } from "react-helmet-async";
import { ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import type { LandingConfig } from "../landingConfig";
import { FAQ } from "../faqs";
import { SITE_URL } from "../lib/siteEnv";
import { useRentCars } from "../lib/useRentCars";
import RentCarCard from "./RentCarCard";
import RentForm from "./RentForm";
import FaqList, { faqSchema } from "./site/FaqList";
import { SiteHeader, SiteFooter, WhatsAppButton } from "./site/Chrome";

export default function LandingPage({ config }: { config: LandingConfig }) {
  const { cars } = useRentCars();
  const available = cars.filter((c) => !c.isComingSoon);
  const canonical = `${SITE_URL}/${config.slug}`;
  const pageFaqs = config.faqs.map((k) => FAQ[k]);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Domů", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: config.name, item: canonical },
    ],
  };
  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: config.name,
    serviceType: "Auta bez registru a doložení příjmů",
    provider: { "@type": "AutoRental", "@id": `${SITE_URL}/#firma`, name: "AUFIN AUTO", url: `${SITE_URL}/`, telephone: "+420731562211" },
    areaServed: { "@type": "Country", name: "Česko" },
    description: config.description,
    url: canonical,
  };

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-brand selection:text-ink">
      <Helmet>
        <html lang="cs" />
        <title>{config.title}</title>
        <meta name="description" content={config.description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={config.title} />
        <meta property="og:description" content={config.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(serviceSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema(pageFaqs))}</script>
      </Helmet>

      <SiteHeader />

      <main>
        <section className="bg-sand px-4 sm:px-6 pt-8 md:pt-12 pb-12 md:pb-16">
          <div className="max-w-5xl mx-auto">
            <nav aria-label="Drobečková navigace" className="text-sm text-ink/60 mb-6">
              <a href="/" className="hover:text-ink">Domů</a> <span aria-hidden="true">/</span> <span className="text-ink">{config.name}</span>
            </nav>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-5 leading-[1.08] max-w-3xl">{config.h1}</h1>
            <p className="text-lg md:text-xl text-ink/75 max-w-3xl mb-7 leading-relaxed">{config.lead}</p>
            <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 mb-8 max-w-3xl">
              {config.benefits.map((b) => (
                <li key={b} className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-brand-deep shrink-0 mt-0.5" /> {b}</li>
              ))}
            </ul>
            <div className="flex flex-col sm:flex-row gap-3">
              <a href="#auta" className="btn-primary text-lg">Prohlédnout auta <ChevronRight className="w-5 h-5" /></a>
              <a href="#formular" className="btn-secondary text-lg">Nezávazná poptávka</a>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16 px-4 sm:px-6">
          <div className="max-w-3xl mx-auto space-y-12">
            {config.sections.map((s) => (
              <div key={s.h2}>
                <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-4">{s.h2}</h2>
                <div className="space-y-4 text-ink/75 text-[17px] leading-relaxed">
                  {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
                  {s.bullets && <ul className="list-disc pl-6 space-y-2">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
                  {s.link && (
                    <a href={s.link.href} className="inline-flex items-center gap-1 font-semibold text-brand-deep hover:underline underline-offset-4">
                      {s.link.label} <ArrowRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="auta" className="py-12 md:py-16 px-4 sm:px-6 bg-sand">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-3">Aktuální nabídka aut</h2>
            <p className="text-ink/70 mb-8 max-w-2xl">V detailu každého vozu vidíte měsíční platbu i počáteční platbu při převzetí.</p>
            {available.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {available.slice(0, 4).map((c) => <RentCarCard key={c.id} car={c} />)}
              </div>
            ) : (
              <a href="/#nabidka-aut" className="btn-primary">Zobrazit nabídku <ChevronRight className="w-5 h-5" /></a>
            )}
          </div>
        </section>

        <RentForm
          title="Probereme vaši situaci"
          text="Nechte nám jméno a telefon. Ozveme se vám zpravidla do 30 minut. Poptávka vás k ničemu nezavazuje."
          waText={config.waText}
          trackLabel={`landing_${config.slug}`}
          cars={available}
        />

        <section className="py-12 md:py-20 px-4 sm:px-6 bg-sand">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-8 text-center">Časté dotazy</h2>
            <FaqList items={pageFaqs} />
          </div>
        </section>
      </main>

      <SiteFooter />
      <WhatsAppButton text={config.waText} />
    </div>
  );
}
