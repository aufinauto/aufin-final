/**
 * Rozbalovací časté dotazy. Odpovědi jsou v HTML vždy, sbalené se jen vizuálně skryjí
 * (nativní <details>) – funguje i bez JavaScriptu.
 */
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import type { Faq } from "../../faqs";

export interface FaqItem extends Faq {
  extra?: ReactNode;
}

export default function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="space-y-3">
      {items.map((faq, i) => (
        <details key={faq.q} open={i === 0} className="group bg-card rounded-2xl border border-line overflow-hidden">
          <summary className="flex items-center justify-between gap-4 p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <h3 className="font-bold text-[17px]">{faq.q}</h3>
            <Plus className="w-5 h-5 text-brand-deep shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <div className="px-5 pb-5 text-ink/75 leading-relaxed">
            {faq.a}
            {faq.extra}
          </div>
        </details>
      ))}
    </div>
  );
}

export const faqSchema = (items: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});
