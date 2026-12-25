/** Karta auta k pronájmu – skutečný odkaz na stránku vozu. */
import { ChevronRight } from "lucide-react";
import type { Car } from "../types";
import { formatCzk, installmentTerms } from "../lib/installment";
import { rentCarPath } from "../lib/rentCars";
import { thumb } from "../lib/siteData";

export default function RentCarCard({ car, eager = false }: { car: Car; eager?: boolean; key?: string }) {
  const t = installmentTerms(car);
  const inner = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        {car.image && (
          <img
            src={thumb(car.image)}
            alt={[car.name, car.details?.year, car.details?.color?.toLowerCase()].filter(Boolean).join(", ")}
            width={640}
            height={480}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {car.isComingSoon && <span className="absolute top-3 left-3 px-3 py-1 text-xs font-bold rounded-full bg-night text-white">Již brzy</span>}
      </div>
      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-lg font-bold leading-snug">{car.name}</h3>
        <div className="text-sm text-ink/60 mb-4">
          {[car.details?.engine, car.details?.fuel].filter(Boolean).join(" · ")}
        </div>
        <div className="mt-auto pt-4 border-t border-line">
          <div className="text-xs text-ink/60">Měsíčně od</div>
          <div className="text-2xl font-extrabold">{t.monthly ? formatCzk(t.monthly) : "Na dotaz"}</div>
        </div>
        {!car.isComingSoon && (
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand-deep">
            Podmínky a detail <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        )}
      </div>
    </>
  );
  const box = "group bg-card rounded-2xl overflow-hidden border border-line flex flex-col transition-shadow";
  return car.isComingSoon ? (
    <article className={`${box} opacity-60`}>{inner}</article>
  ) : (
    <article className="flex">
      <a href={rentCarPath(car)} className={`${box} flex-1 hover:shadow-lg hover:border-ink/30`}>{inner}</a>
    </article>
  );
}
