/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sdílená data častých dotazů – používá hlavní stránka i vstupní stránky.
 */

export interface Faq {
  q: string;
  a: string;
}

export const FAQ = {
  prijem: {
    q: "Potřebuji k autu bez registru doložit příjem?",
    a: "Ne. Auto u nás získáte bez doložení příjmů. Nepožadujeme potvrzení od zaměstnavatele ani daňové přiznání. Stačí občanský průkaz, řidičský průkaz a vaše čestné prohlášení.",
  },
  registr: {
    q: "Co když jsem v registru dlužníků nebo mám exekuci?",
    a: "Není to překážka. Do registrů dlužníků nenahlížíme a záznam v nich neřešíme. Každého zákazníka posuzujeme individuálně podle jeho současné situace, i když má exekuci nebo prochází insolvencí.",
  },
  schvaleni: {
    q: "Jak rychle proběhne schválení?",
    a: "Zpravidla do 30 minut. Po podpisu smlouvy a zaplacení počáteční platby můžete autem odjet ještě týž den.",
  },
  platba: {
    q: "Kolik zaplatím při převzetí vozu?",
    a: "Při převzetí zaplatíte jednorázovou počáteční platbu a dál každý měsíc sjednanou částku. Obě částky najdete v detailu každého vozu. Pojištění v ceně není, platí se zvlášť.",
  },
  doklady: {
    q: "Jaké doklady k vyřízení potřebuji?",
    a: "Platný občanský průkaz a řidičský průkaz. Výpis z registru, potvrzení o příjmu ani ručitele nechceme.",
  },
  // PRÁVNÍ KONTROLA: přesné znění této odpovědi má před nasazením schválit právník.
  konec: {
    q: "Co se stane s vozidlem po skončení sjednané doby?",
    a: "Záleží na tom, co máte sjednáno ve smlouvě. Ta určuje, kdy a jak končí, jestli vůz vracíte, nebo jestli a za jakých podmínek se můžete stát jeho vlastníkem. Co máte ve smlouvě garantované, to platí. Všechny tyto podmínky s vámi projdeme před podpisem.",
  },
  akontace: {
    q: "Je auto opravdu bez akontace?",
    a: "Neplatíte akontaci počítanou procentem z ceny vozu jako u leasingu. Při převzetí ale skládáte počáteční platbu, jejíž výši vidíte předem v detailu každého vozu. Bez ní vůz předat nelze.",
  },
  pojisteni: {
    q: "Je v měsíční platbě pojištění?",
    a: "Ne. Pojistné se platí zvlášť, mimo měsíční platbu.",
  },
  insolvence: {
    q: "Můžu si auto pronajmout během oddlužení?",
    a: "Insolvence pro nás není automatický důvod k odmítnutí a posoudíme ji individuálně. Pokud oddlužením právě procházíte, proberte nový pravidelný závazek nejdřív se svým insolvenčním správcem.",
  },
  predani: {
    q: "Předáváte auta i mimo Prahu?",
    a: "Ano. Sídlíme v Praze a vozy předáváme zákazníkům z celé České republiky. Místo a termín domluvíme po telefonu nebo přes WhatsApp.",
  },
} satisfies Record<string, Faq>;

export type FaqKey = keyof typeof FAQ;

/** Dotazy na hlavní stránce (pořadí dle zadání). */
export const HOME_FAQS: Faq[] = [FAQ.prijem, FAQ.registr, FAQ.schvaleni, FAQ.platba, FAQ.doklady, FAQ.konec];
