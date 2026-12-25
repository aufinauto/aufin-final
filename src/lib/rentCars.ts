/**
 * Auta k pronájmu (kolekce `cars`): adresa, SEO texty a strukturovaná data na jednom místě.
 * Používá web i build (seo.ts), aby se meta po načtení Reactu neměnila.
 */
import type { Car } from "../types";
import { formatCzk, installmentTerms } from "./installment";
import { slugify } from "./saleCars";
import { SITE_URL } from "./siteEnv";

/** Výrazy, které se podle právního posouzení nesmí objevit ve veřejných textech. */
export const FORBIDDEN_WORDS = /spl[áa]t(?!n)|odk[uo]u?p/i;

const clean = (s?: string) => (s?.trim() && !FORBIDDEN_WORDS.test(s) ? s.trim() : "");

export const rentCarSlug = (car: Car) => car.seo?.slug || slugify(car.name || "");
export const rentCarPath = (car: Car) => `/auto/${rentCarSlug(car)}`;

export const sortRentCars = (cars: Car[]) =>
  cars
    .filter((c) => c.isVisible !== false)
    .sort((a, b) => Number(!!a.isComingSoon) - Number(!!b.isComingSoon) || installmentTerms(a).monthly - installmentTerms(b).monthly);

/** Titulek a popis: vlastní z administrace, pokud je v pořádku, jinak sestavený ze skutečných údajů vozu. */
export function rentCarMeta(car: Car): { title: string; description: string } {
  const t = installmentTerms(car);
  const year = car.details?.year ? ` (${car.details.year})` : "";
  const spec = [car.details?.engine, car.details?.fuel?.toLowerCase(), car.details?.transmission?.toLowerCase()].filter(Boolean).join(", ");
  const price = [
    t.monthly ? `Měsíční nájemné od ${formatCzk(t.monthly)}` : "",
    t.pickup ? `při převzetí ${formatCzk(t.pickup)}` : "",
  ].filter(Boolean).join(", ");
  return {
    title: clean(car.seo?.title) || `${car.name}${year} – pronájem bez registru | AUFIN AUTO`,
    description:
      clean(car.seo?.description) ||
      `${car.name}${year}${spec ? `, ${spec}` : ""}. Dlouhodobý pronájem bez kontroly registrů a doložení příjmů.${price ? ` ${price}.` : ""}`,
  };
}

/** Nabídka v JSON-LD: nájemné je cena za měsíc (LeaseOut), ne kupní cena vozu. */
export function rentCarSchema(car: Car) {
  const t = installmentTerms(car);
  const url = `${SITE_URL}${rentCarPath(car)}`;
  const abs = (src: string) => (src.startsWith("/") ? `${SITE_URL}${src}` : src);
  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: car.name,
    brand: { "@type": "Brand", name: car.brand },
    url,
    image: [car.image, ...(car.gallery || [])].filter(Boolean).slice(0, 6).map(abs),
    description: rentCarMeta(car).description,
    ...(car.details?.year ? { vehicleModelDate: car.details.year } : {}),
    ...(car.details?.fuel ? { fuelType: car.details.fuel } : {}),
    ...(car.details?.transmission ? { vehicleTransmission: car.details.transmission } : {}),
    ...(car.details?.color ? { color: car.details.color } : {}),
    ...(t.monthly
      ? {
          offers: {
            "@type": "Offer",
            url,
            businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
            availability: car.isComingSoon ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              minPrice: t.monthly,
              priceCurrency: "CZK",
              unitCode: "MON",
              unitText: "měsíc",
              name: "Měsíční nájemné",
            },
            seller: { "@id": `${SITE_URL}/#firma` },
          },
        }
      : {}),
  };
}

/** Údaje o firmě pro strukturovaná data – všude stejné. */
export const BUSINESS_SCHEMA = {
  "@type": "AutoRental",
  "@id": `${SITE_URL}/#firma`,
  name: "AUFIN AUTO",
  legalName: "AUFI s.r.o.",
  url: `${SITE_URL}/`,
  image: `${SITE_URL}/og-image.jpg`,
  telephone: "+420731562211",
  email: "aufin.auto@gmail.com",
  address: { "@type": "PostalAddress", addressLocality: "Praha", addressCountry: "CZ" },
  areaServed: { "@type": "Country", name: "Česko" },
  description: "Dlouhodobý pronájem aut bez kontroly registrů a doložení příjmů, výkup vozidel a prodej ojetých aut.",
};
