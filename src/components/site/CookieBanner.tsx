/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Souhlas s analytickými cookies. Google Analytics se spustí až po kliknutí na „Povolit“;
 * odmítnutí je stejně snadné. Volbu lze kdykoli změnit odkazem „Cookies“ v patičce.
 */

import { useEffect, useState } from "react";
import { getConsent, setConsent } from "../../lib/analytics";

/** Událost pro znovuotevření lišty (odkaz „Cookies“ v patičce). */
export const OPEN_COOKIE_SETTINGS = "aufin:cookie-settings";

export default function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(getConsent() === null);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen);
  }, []);

  if (!open) return null;

  const choose = (granted: boolean) => {
    setConsent(granted);
    setOpen(false);
  };

  return (
    <div role="region" aria-label="Nastavení cookies" className="fixed inset-x-0 bottom-0 z-[70] p-3 sm:p-4 pointer-events-none">
      <div className="pointer-events-auto max-w-4xl mx-auto bg-card text-ink border border-line rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4">
        <p className="text-sm text-ink/80 leading-relaxed flex-1">
          Můžeme pomocí Google Analytics měřit, jak web používáte? Pomůže nám to ho zlepšovat. Bez souhlasu počítáme jen anonymní návštěvy bez cookies.{" "}
          <a href="/ochrana-osobnich-udaju" className="text-brand-deep underline underline-offset-2">Více informací</a>
        </p>
        <div className="grid grid-cols-2 gap-2 shrink-0">
          <button type="button" onClick={() => choose(false)} className="btn-secondary px-5 py-2.5 text-sm">Odmítnout</button>
          <button type="button" onClick={() => choose(true)} className="btn-primary px-5 py-2.5 text-sm">Povolit</button>
        </div>
      </div>
    </div>
  );
}
