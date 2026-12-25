/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vstupní stránky z vyhledávání. Každá odpovídá na jinou otázku, aby si nekonkurovaly:
 *   hlavní stránka  – nabídka aut bez registru a doložení příjmů
 *   bez registru    – jak to funguje, co se kontroluje a co ne
 *   s exekucí       – situace lidí s exekucí a dluhy
 *   bez akontace    – kolik se platí na začátku
 *   (insolvenci řeší článek /blog/auto-na-splatky-po-insolvenci)
 *
 * Adresy (slug) se kvůli zachování pozic ve vyhledávání nemění.
 */
import type { FaqKey } from "./faqs";

export interface LandingSection {
  h2: string;
  paragraphs: string[];
  bullets?: string[];
  link?: { href: string; label: string };
}

export interface LandingConfig {
  slug: string;
  /** Krátký název pro drobečkovou navigaci. */
  name: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
  benefits: string[];
  sections: LandingSection[];
  faqs: FaqKey[];
  /** Text předvyplněné zprávy na WhatsApp. */
  waText: string;
}

export const LANDING_PAGES: Record<string, LandingConfig> = {
  "auta-na-splatky-bez-registru": {
    slug: "auta-na-splatky-bez-registru",
    name: "Auto bez registru",
    title: "Auto bez registru: jak to funguje a co potřebujete | AUFIN AUTO",
    description:
      "Auto bez registru i se záznamem v SOLUS, BRKI nebo NRKI. Registry dlužníků nekontrolujeme, příjmy nedokládáte. Přečtěte si, co potřebujete a jak to probíhá.",
    h1: "Auto bez registru: co kontrolujeme a co ne",
    lead:
      "Bojíte se, že vás kvůli záznamu v registru dlužníků nikde neschválí? U nás do registrů nenahlížíme. Vyberete si vůz z nabídky, domluvíme podmínky a po podpisu smlouvy a zaplacení počáteční platby odjíždíte.",
    benefits: [
      "Bez nahlížení do registrů SOLUS, BRKI a NRKI",
      "Bez potvrzení o příjmu a bez ručitele",
      "Schválení zpravidla do 30 minut",
      "Počáteční i měsíční platba uvedené předem",
    ],
    sections: [
      {
        h2: "Co znamená auto bez registru",
        paragraphs: [
          "Registry dlužníků jsou databáze, ve kterých banky a další firmy sledují, jak lidé platí své závazky. Při žádosti o úvěr nebo leasing se do nich obvykle dívají a i starší záznam může znamenat zamítnutí.",
          "Nejsme banka a neposkytujeme úvěr. Záznam v registru proto nezjišťujeme a neptáme se na něj. Zajímá nás, jestli pro vás bude měsíční platba dlouhodobě zvládnutelná.",
        ],
      },
      {
        h2: "Co od vás potřebujeme a co ne",
        paragraphs: ["K vyřízení stačí občanský průkaz, řidičský průkaz a vaše čestné prohlášení. Naopak nepotřebujeme:"],
        bullets: [
          "výpis z registru dlužníků",
          "potvrzení o příjmu od zaměstnavatele",
          "daňové přiznání ani výpis z účtu",
          "ručitele nebo spoludlužníka",
        ],
        link: { href: "/blog/auto-na-splatky-podminky", label: "Podmínky krok za krokem" },
      },
      {
        h2: "Auto bez registru krok za krokem",
        paragraphs: [
          "Vyberte si vůz a pošlete nám krátkou poptávku, zavolejte nebo napište na WhatsApp. Probereme vaši situaci a zpravidla do 30 minut vám řekneme, jestli se domluvíme.",
          "Potom projdeme smlouvu: výši plateb, délku smlouvy, pojištění i to, co se s vozem stane po skončení sjednané doby. Teprve když vám podmínky vyhovují, podepisujete.",
        ],
      },
      {
        h2: "Auta bez registru po celé ČR",
        paragraphs: [
          "Sídlíme v Praze, ale vozy předáváme zákazníkům z celé České republiky, například z Brna, Ostravy, Olomouce nebo Plzně. Místo a termín předání domluvíme individuálně.",
        ],
      },
      {
        h2: "Máte exekuci nebo insolvenci?",
        paragraphs: ["Ani to pro nás není automatický důvod k odmítnutí. Připravili jsme samostatné stránky, kde najdete, na co v takové situaci myslet."],
        link: { href: "/auto-na-splatky-s-exekuci", label: "Auto i s exekucí" },
      },
    ],
    faqs: ["registr", "prijem", "doklady", "schvaleni", "predani", "konec"],
    waText: "Dobrý den, mám zájem o auto bez registru od AUFIN AUTO.",
  },

  "auto-na-splatky-s-exekuci": {
    slug: "auto-na-splatky-s-exekuci",
    name: "Auto i s exekucí",
    title: "Auto i s exekucí, bez registru a doložení příjmů | AUFIN AUTO",
    description:
      "Auto pro lidi s exekucí: registry nekontrolujeme, příjmy nedokládáte a vaši situaci posoudíme individuálně. Výši plateb znáte předem.",
    h1: "Auto i s exekucí",
    lead:
      "Potřebujete auto do práce nebo pro rodinu, ale kvůli exekuci vás jinde odmítli? Exekuce pro nás není automatické „ne“. Vaši situaci posoudíme individuálně, do registrů nenahlížíme a příjmy nemusíte dokládat.",
    benefits: [
      "Exekuce není automatický důvod k odmítnutí",
      "Registry dlužníků nekontrolujeme",
      "Bez doložení příjmů a bez ručitele",
      "Schválení zpravidla do 30 minut",
    ],
    sections: [
      {
        h2: "Auto pro lidi s exekucí: jak to u nás funguje",
        paragraphs: [
          "S probíhající exekucí je běžný úvěr nebo leasing na auto obvykle nedostupný. My nejsme banka a úvěr neposkytujeme. Záznamy v registrech proto nezjišťujeme a mluvíme s vámi o tom, jak na tom jste teď.",
          "Při převzetí zaplatíte počáteční platbu a potom každý měsíc sjednanou částku. Obě částky vidíte předem v detailu každého vozu. Podpisem smlouvy se nestáváte vlastníkem vozu.",
        ],
      },
      {
        h2: "Na co myslet, než si s exekucí auto vezmete",
        paragraphs: ["Měsíční platba je pravidelný výdaj, který musíte zvládnout i vedle srážek ze mzdy. Než se rozhodnete, spočítejte si:"],
        bullets: [
          "kolik vám po srážkách skutečně zůstává na měsíc",
          "měsíční platbu za konkrétní vůz",
          "pojištění, které se platí zvlášť",
          "palivo a běžný provoz",
          "počáteční platbu při převzetí",
        ],
      },
      {
        h2: "Co říct na rovinu",
        paragraphs: [
          "Nemusíte nosit výpisy ani potvrzení. Pomůže nám ale, když otevřeně řeknete, kolik exekucí řešíte a jakou částku měsíčně zvládnete. Najdeme podle toho vůz, který vás nebude zbytečně zatěžovat. Když by to nedávalo smysl, řekneme vám to.",
        ],
      },
      {
        h2: "Auto pro dlužníky se záznamem v registru",
        paragraphs: ["Exekuci nemáte, ale jste v registru dlužníků? I v tom případě se můžeme domluvit. Jak postupujeme a jaké doklady stačí, popisujeme na samostatné stránce."],
        link: { href: "/auta-na-splatky-bez-registru", label: "Auto bez registru: co kontrolujeme a co ne" },
      },
      {
        h2: "Procházíte insolvencí nebo ji máte za sebou?",
        paragraphs: ["Insolvence má vlastní pravidla a při oddlužení je dobré nový závazek probrat s insolvenčním správcem. Podrobnosti najdete v článku."],
        link: { href: "/blog/auto-na-splatky-po-insolvenci", label: "Auto v insolvenci a po insolvenci" },
      },
    ],
    faqs: ["registr", "prijem", "platba", "schvaleni", "doklady", "konec"],
    waText: "Dobrý den, mám zájem o auto a mám exekuci. Můžeme probrat možnosti?",
  },

  "auto-na-splatky-bez-akontace": {
    slug: "auto-na-splatky-bez-akontace",
    name: "Platba při převzetí",
    title: "Auto bez akontace? Kolik zaplatíte při převzetí | AUFIN AUTO",
    description:
      "Akontaci z ceny vozu u nás neplatíte, ale počáteční platbu při převzetí ano. Přečtěte si, jaké platby vás čekají a co se platí zvlášť.",
    h1: "Auto bez akontace? Kolik zaplatíte při převzetí",
    lead:
      "Řekneme to rovnou: úplně bez platby na začátku to nejde. Neplatíte akontaci počítanou procentem z ceny vozu, ale při převzetí skládáte počáteční platbu. Její výši vidíte předem v detailu každého auta.",
    benefits: [
      "Počáteční platba uvedená v detailu každého vozu",
      "Měsíční platba podle smlouvy",
      "Pojištění se platí zvlášť",
      "Bez kontroly registrů a doložení příjmů",
    ],
    sections: [
      {
        h2: "Jaké platby vás čekají",
        paragraphs: ["Aby vás nic nepřekvapilo, počítejte s těmito výdaji:"],
        bullets: [
          "počáteční platba – jednorázově při převzetí vozu",
          "měsíční platba – pravidelně podle smlouvy",
          "pojištění vozu – zvlášť, v měsíční platbě není zahrnuté",
          "palivo a běžný provoz",
        ],
      },
      {
        h2: "Nemáte celou částku pohromadě?",
        paragraphs: ["Ozvěte se nám dřív, než auto zavrhnete. Počáteční platba se u jednotlivých vozů liší a poradíme vám, který odpovídá vašemu rozpočtu."],
        link: { href: "/#nabidka-aut", label: "Porovnat auta v nabídce" },
      },
    ],
    faqs: ["akontace", "platba", "pojisteni", "prijem", "registr", "konec"],
    waText: "Dobrý den, chci se zeptat na počáteční platbu u auta z vaší nabídky.",
  },
};
