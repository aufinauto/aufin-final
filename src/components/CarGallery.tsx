/** Galerie vozu (velká fotka + náhledy) – auta k pronájmu i k prodeji. */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { thumb } from "../lib/siteData";

export default function CarGallery({ images, name, badge }: { images: string[]; name: string; badge?: string }) {
  const [active, setActive] = useState(0);
  const touchX = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const go = (dir: 1 | -1) => setActive((i) => (images.length ? (i + dir + images.length) % images.length : 0));

  // Šipky na klávesnici přepínají fotky (jen když se nepíše do formuláře).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Na mobilu jsou náhledy v jedné posuvné řadě – vybraný se sám posune doprostřed.
  useEffect(() => {
    const row = strip.current;
    const item = row?.children[active] as HTMLElement | undefined;
    if (row && item) row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.clientWidth) / 2, behavior: "smooth" });
  }, [active]);

  const arrow = "absolute top-1/2 -translate-y-1/2 w-11 h-11 md:w-12 md:h-12 rounded-full bg-night/70 hover:bg-brand text-white hover:text-on-brand flex items-center justify-center backdrop-blur transition-colors";
  const src = images[active];
  return (
    <div>
      <div
        className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-sand border border-line touch-pan-y select-none"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          // Přejetí prstem doleva/doprava = další/předchozí fotka
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        {src && (
          <img
            src={src}
            srcSet={thumb(src) !== src ? `${thumb(src)} 640w, ${src} 1600w` : undefined}
            sizes="(min-width: 1024px) 700px, 100vw"
            alt={`${name} – fotka ${active + 1}`}
            width={1600}
            height={1200}
            fetchPriority="high"
            className="w-full h-full object-cover"
            draggable={false}
          />
        )}
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Předchozí fotka" className={`${arrow} left-3`}><ChevronLeft className="w-6 h-6" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Další fotka" className={`${arrow} right-3`}><ChevronRight className="w-6 h-6" /></button>
            <span className="absolute bottom-4 right-4 px-3 py-1 rounded-full bg-night/80 text-white text-sm font-semibold">{active + 1} / {images.length}</span>
          </>
        )}
        {badge && <span className="absolute top-4 left-4 px-4 py-1.5 bg-night text-white text-sm font-bold uppercase rounded-full">{badge}</span>}
      </div>
      {images.length > 1 && (
        <div ref={strip} className="relative flex overflow-x-auto -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 sm:grid sm:grid-cols-6 sm:overflow-visible gap-2 mt-3">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Zobrazit fotku ${i + 1}`}
              aria-current={i === active}
              className={`shrink-0 w-[21%] sm:w-auto aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors ${i === active ? "border-brand" : "border-transparent hover:border-line"}`}
            >
              <img src={thumb(img)} alt="" width={160} height={120} loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
