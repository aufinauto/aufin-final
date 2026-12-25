/**
 * /auto/<slug> – samostatná stránka auta k pronájmu (galerie, cena, parametry, poptávka).
 */
import { Helmet } from "react-helmet-async";
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Fuel, Palette, Phone, Settings, Wrench, Zap } from "lucide-react";
import { SITE_URL } from "../lib/siteEnv";
import { trackContact } from "../lib/analytics";
import { formatCzk, installmentTerms } from "../lib/installment";
import { rentCarMeta, rentCarPath, rentCarSchema, rentCarSlug } from "../lib/rentCars";
import { useRentCars } from "../lib/useRentCars";
import { FAQ } from "../faqs";
import CarGallery from "./CarGallery";
import RentCarCard from "./RentCarCard";
import RentForm from "./RentForm";
import FaqList from "./site/FaqList";
import NotFound from "./NotFound";
import { SiteHeader, SiteFooter, WhatsAppButton, PHONE_DISPLAY, PHONE_HREF } from "./site/Chrome";

export default function RentCarPage({ slug }: { slug: string }) {
  const { cars, loading } = useRentCars();
  const car = cars.find((c) => !c.isComingSoon && rentCarSlug(c) === slug);

  if (loading) {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <SiteHeader active="pronajem" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid lg:grid-cols-[1.4fr_1fr] gap-8">
          <div className="aspect-[4/3] rounded-3xl bg-sand animate-pulse" />
          <div className="h-80 rounded-3xl bg-sand animate-pulse" />
        </div>
      </div>
    );
  }
  if (!car) return <NotFound title="Tento vůz už v nabídce není" />;

  const t = installmentTerms(car);
  const meta = rentCarMeta(car);
  const canonical = `${SITE_URL}${rentCarPath(car)}`;
  const year = car.details?.year;
  const images = [...new Set([car.image, ...(car.gallery || [])].filter(Boolean))];
  const others = cars.filter((c) => c.id !== car.id && !c.isComingSoon).slice(0, 3);
  const waText = `Dobrý den, mám zájem o pronájem vozu ${car.name}${year ? ` (${year})` : ""}: ${canonical}`;
  const specs = [
    { icon: Calendar, label: "Rok výroby", value: year },
    { icon: Fuel, label: "Palivo", value: car.details?.fuel },
    { icon: Wrench, label: "Motor", value: car.details?.engine },
    { icon: Zap, label: "Výkon", value: car.details?.power },
    { icon: Settings, label: "Převodovka", value: car.details?.transmission },
    { icon: Palette, label: "Barva", value: car.details?.color },
  ].filter((s) => s.value);
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Domů", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: car.name, item: canonical },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink selection:bg-brand selection:text-ink">
      <Helmet>
        <html lang="cs" />
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
        {images[0]?.startsWith("/") && <meta property="og:image" content={`${SITE_URL}${images[0]}`} />}
        <script type="application/ld+json">{JSON.stringify(rentCarSchema(car))}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumb)}</script>
      </Helmet>

      <SiteHeader active="pronajem" />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 md:pt-10">
          <nav aria-label="Drobečková navigace" className="text-sm text-ink/60 mb-6 truncate">
            <a href="/" className="hover:text-ink">Domů</a> <span aria-hidden="true">/</span>{" "}
            <a href="/#nabidka-aut" className="hover:text-ink">Auta bez registru</a> <span aria-hidden="true">/</span>{" "}
            <span className="text-ink">{car.name}</span>
          </nav>
        </div>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 grid lg:grid-cols-[1.4fr_1fr] gap-8 lg:gap-x-10 lg:items-start">
          <div className="min-w-0 order-1 lg:order-none lg:col-start-1 lg:row-start-1">
            <CarGallery images={images} name={`${car.name}${year ? ` ${year}` : ""}`} />
          </div>

          <div className="min-w-0 order-3 lg:order-none lg:col-start-1 lg:row-start-2">
            {specs.length > 0 && (
              <>
                <h2 className="text-2xl font-extrabold mb-5">Parametry vozu</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {specs.map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-center gap-3 p-4 rounded-2xl border border-line bg-card">
                      <div className="hidden sm:flex w-10 h-10 rounded-xl bg-brand-soft items-center justify-center shrink-0"><Icon className="w-5 h-5 text-brand-deep" /></div>
                      <div className="min-w-0"><div className="text-xs text-ink/60">{label}</div><div className="font-bold break-words">{value}</div></div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {car.description?.trim() && (
              <div className="mt-10">
                <h2 className="text-2xl font-extrabold mb-4">Popis vozu</h2>
                <p className="text-ink/75 leading-relaxed whitespace-pre-line">{car.description}</p>
              </div>
            )}
            {car.equipment?.trim() && (
              <div className="mt-10">
                <h2 className="text-2xl font-extrabold mb-4">Výhody a výbava</h2>
                <p className="text-ink/75 leading-relaxed whitespace-pre-line">{car.equipment}</p>
              </div>
            )}
          </div>

          {/* Na mobilu je název nad fotkami a cena pod nimi, na počítači je obojí v jednom panelu vpravo. */}
          <aside className="contents lg:block lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-start lg:sticky lg:top-28 lg:bg-card lg:rounded-3xl lg:border lg:border-line lg:p-7 lg:shadow-sm">
            <div className="order-first lg:order-none min-w-0 -mb-3 lg:mb-6">
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">{car.name}{year ? ` (${year})` : ""}</h1>
              <p className="text-ink/60">{[car.details?.engine, car.details?.fuel].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="order-2 lg:order-none min-w-0 bg-card rounded-3xl border border-line p-5 sm:p-7 shadow-sm lg:bg-transparent lg:rounded-none lg:border-0 lg:p-0 lg:shadow-none">
              {/* Na mobilu dva řádky (popisek vlevo, částka vpravo), na počítači dva rámečky pod sebou. */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-line lg:block lg:rounded-2xl lg:border lg:bg-sand lg:p-5 lg:mb-3">
                <div className="text-ink/70 lg:text-sm">Měsíčně</div>
                <div className="text-3xl max-[359px]:text-2xl lg:text-4xl font-extrabold whitespace-nowrap">{t.monthly ? `od ${formatCzk(t.monthly)}` : "Na dotaz"}</div>
              </div>
              <div className="flex items-center justify-between gap-4 pt-4 lg:block lg:rounded-2xl lg:border lg:border-brand/40 lg:bg-brand-soft lg:p-5">
                <div className="max-w-36 lg:max-w-none leading-snug lg:text-sm text-brand-deep font-semibold">Počáteční platba při převzetí</div>
                <div className="text-2xl font-extrabold whitespace-nowrap">{t.pickup ? formatCzk(t.pickup) : "Na dotaz"}</div>
              </div>
              <p className="text-xs text-ink/60 mt-3 lg:mt-2 mb-5 lg:mb-6">Cena nezahrnuje pojištění.</p>
              <div className="grid gap-3 mb-6">
                <a href="#formular" className="btn-primary w-full text-lg">Mám zájem o tento vůz <ArrowRight className="w-5 h-5" /></a>
                <a href={PHONE_HREF} onClick={() => trackContact("click_phone", "car_detail")} className="btn-secondary w-full"><Phone className="w-4 h-4" /> {PHONE_DISPLAY}</a>
              </div>
              <ul className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-1 lg:text-[15px]">
                {["Vůz je k dispozici", "Bez kontroly registrů", "Bez doložení příjmů", "Schválení zpravidla do 30 minut"].map((x) => (
                  <li key={x} className="flex items-center gap-2 lg:gap-3 leading-snug"><CheckCircle2 className="w-5 h-5 text-brand-deep shrink-0" /> {x}</li>
                ))}
              </ul>
            </div>
          </aside>
        </section>

        <RentForm
          className="bg-sand"
          label="Máte zájem?"
          title={`Poptat ${car.name}`}
          text="Nechte nám jméno a telefon. Ozveme se vám, probereme podmínky a domluvíme prohlídku."
          waText={waText}
          trackLabel="car_detail_form"
          car={car}
        />

        <section className="py-12 md:py-16 px-4 sm:px-6">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-6">Na co se zákazníci ptají</h2>
            <FaqList items={[FAQ.platba, FAQ.registr, FAQ.doklady, FAQ.konec]} />
          </div>
        </section>

        {others.length > 0 && (
          <section className="pb-12 md:pb-16 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-6">Další auta v nabídce</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {others.map((c) => <RentCarCard key={c.id} car={c} />)}
              </div>
              <a href="/#nabidka-aut" className="mt-8 inline-flex items-center gap-2 font-semibold hover:text-brand-deep"><ArrowLeft className="w-4 h-4" /> Zpět na celou nabídku</a>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
      <WhatsAppButton text={waText} />
    </div>
  );
}
