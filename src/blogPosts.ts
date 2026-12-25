/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Statické články rádce. Články z administrace (Firestore) mají při stejné adrese přednost,
 * ostatní statické zůstávají. Sdílí je komponenta Blog i build (sitemap, předgenerované HTML).
 *
 * Formát pole `content`: prázdný řádek = nový odstavec, "## " = podnadpis,
 * "- " = položka seznamu, [text](/adresa) = odkaz.
 */

import { BlogPost } from "./types";

export const STATIC_POSTS: BlogPost[] = [
  {
    id: "static-2",
    slug: "auto-na-splatky-po-insolvenci",
    title: "Auto v insolvenci a po insolvenci: jaké máte možnosti",
    keyword: "auto po insolvenci",
    category: "Rádce",
    author: "AUFIN AUTO",
    isPublished: true,
    updatedAt: "2026-12-25",
    coverImage:
      "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&q=80&w=1200",
    excerpt:
      "Procházíte oddlužením nebo máte insolvenci za sebou a potřebujete auto? Vysvětlujeme, proč banky odmítají, co jde i tak a na co si dát pozor.",
    seo: {
      title: "Auto v insolvenci a po insolvenci: možnosti | AUFIN AUTO",
      description:
        "Auto v insolvenci, během oddlužení i po něm. Proč banky odmítají, co probrat s insolvenčním správcem a jak získat auto bez registru.",
    },
    content: `Auto po insolvenci i během ní získat jde, jen obvykle ne přes banku. Jednou z možností je firma, která registry dlužníků nekontroluje. Pokud ale oddlužením právě procházíte, musíte myslet na pravidla, která s ním souvisejí. Projdeme obě situace zvlášť.

## Proč banky a leasingovky odmítají

Při žádosti o úvěr nebo leasing se poskytovatelé obvykle dívají do registrů dlužníků a do insolvenčního rejstříku. Záznam v nich může zůstat vidět ještě roky po skončení insolvence. Automatické hodnocení pak žádost často zamítne bez ohledu na to, jak dobře na tom jste dnes.

## Auto během insolvence a oddlužení

Kdo prochází oddlužením, má omezený rozpočet a nemá na sebe brát nové závazky, které by nemohl včas platit. Proto doporučujeme:

- proberte auto i výši plateb předem se svým insolvenčním správcem
- vycházejte z částky, která vám po srážkách opravdu zbývá
- připočtěte pojištění, palivo a běžný provoz
- ověřte si, jestli auto potřebujete hlavně kvůli práci, a správci to vysvětlete

Neuspěchejte to. Raději skromnější auto, které zvládnete platit, než větší vůz a nový dluh.

## Auto po skončení insolvence

Po skončení oddlužení už vás jeho pravidla neomezují, ale záznam vás může brzdit dál. U nás starší insolvenci neřešíme jako automatický důvod k odmítnutí. Zajímá nás vaše současná situace a to, jestli pro vás bude měsíční platba dlouhodobě udržitelná.

## Jak to funguje v AUFIN AUTO

Nejsme banka a neposkytujeme úvěr. Vyberete si vůz, při převzetí zaplatíte počáteční platbu a potom každý měsíc sjednanou částku. Obě částky jsou uvedené v detailu každého auta. Pojištění se platí zvlášť.

Registry dlužníků nekontrolujeme a příjmy nemusíte dokládat. Stačí občanský průkaz, řidičský průkaz a čestné prohlášení. Schválení vyřídíme zpravidla do 30 minut. Celý postup popisuje článek [Podmínky krok za krokem](/blog/auto-na-splatky-podminky).

## Na co se zeptat před podpisem

- kolik přesně zaplatím při převzetí a kolik každý měsíc
- na jak dlouho se smlouva uzavírá a jak ji lze ukončit
- co se stane, když se s platbou opozdím
- kdo platí pojištění, servis a opravy
- co bude s vozem po skončení sjednané doby

Tyto body s vámi projdeme před podpisem. Pokud vám cokoli není jasné, nechte si smlouvu poslat předem a v klidu si ji přečtěte.

## Máte k insolvenci i exekuci?

Často jde obojí ruku v ruce. Co si v takové situaci spočítat, najdete na stránce [Auto i s exekucí](/auto-na-splatky-s-exekuci). Pokud si nejste jistí, zavolejte nám. Řekneme vám otevřeně, jestli se můžeme domluvit.`,
  },
  {
    id: "static-1",
    slug: "auto-na-splatky-podminky",
    title: "Dlouhodobý pronájem auta bez registru: podmínky",
    keyword: "dlouhodobý pronájem auta bez registru",
    category: "Rádce",
    author: "AUFIN AUTO",
    isPublished: true,
    updatedAt: "2026-12-25",
    coverImage:
      "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&q=80&w=1200",
    excerpt:
      "Kdo si může auto pronajmout, jaké doklady stačí, kolik se platí na začátku a co by mělo být ve smlouvě. Přehled podmínek krok za krokem.",
    seo: {
      title: "Dlouhodobý pronájem auta bez registru: podmínky | AUFIN AUTO",
      description:
        "Jaké jsou podmínky dlouhodobého pronájmu auta bez registru: potřebné doklady, počáteční platba, měsíční nájemné, pojištění a co má být ve smlouvě.",
    },
    content: `K dlouhodobému pronájmu auta bez registru u nás stačí občanský a řidičský průkaz. Registry dlužníků nekontrolujeme a příjmy nedokládáte. Při převzetí zaplatíte počáteční platbu a potom měsíční nájemné. V článku najdete podmínky bod po bodu.

## Kdo si může auto pronajmout

Dospělý člověk s platným řidičským průkazem. Záznam v registru dlužníků, exekuce ani insolvence nejsou automatický důvod k odmítnutí. Každého posuzujeme individuálně podle současné situace.

## Jaké doklady stačí

Potřebujete platný občanský průkaz a řidičský průkaz a podepíšete čestné prohlášení. Nepožadujeme:

- potvrzení o příjmu od zaměstnavatele
- daňové přiznání ani výpis z účtu
- výpis z registru dlužníků
- ručitele nebo spoludlužníka

## Kolik a kdy platíte

- při převzetí jednorázovou počáteční platbu, uvedenou v detailu každého vozu
- každý měsíc nájemné podle smlouvy
- pojištění zvlášť, v nájemném není zahrnuté

Konkrétní částky najdete v detailu každého auta. Jaké platby vás čekají, shrnuje stránka [Kolik zaplatíte při převzetí](/auto-na-splatky-bez-akontace).

## Jak pronájem probíhá

Vyberete si vůz a ozvete se přes formulář, telefon nebo WhatsApp. Zpravidla do 30 minut vám řekneme, jestli se domluvíme. Potom společně projdeme smlouvu. Po podpisu a zaplacení počáteční platby si auto převezmete, často ještě týž den.

## Co by mělo být ve smlouvě

- kdo smlouvu uzavírá a o jaké auto jde, včetně VIN a stavu tachometru
- výše počáteční platby a měsíčního nájemného
- délka pronájmu a způsob jeho ukončení
- co se stane, když se s platbou opozdíte
- kdo platí pojištění, servis a opravy
- co bude s vozem po skončení sjednané doby

Poslední bod nepřeskakujte. Pokud vám smlouva dává k vozu nějaká práva i po skončení pronájmu, musí v ní být jasně popsaná. Rádi vám ji před podpisem vysvětlíme.

## Nejste si jistí, jestli podmínky splníte?

Nejrychlejší je zeptat se. Pokud řešíte záznam v registru, přečtěte si [jak funguje auto bez registru](/auta-na-splatky-bez-registru). S exekucí vám pomůže stránka [Auto i s exekucí](/auto-na-splatky-s-exekuci).`,
  },
];

/** Články z databáze + statické; při stejné adrese má přednost databáze. */
export function mergePosts(dbPosts: BlogPost[] | null | undefined): BlogPost[] {
  const db = (dbPosts ?? []).filter((p) => p.slug && p.isPublished !== false);
  const taken = new Set(db.map((p) => p.slug));
  return [...db, ...STATIC_POSTS.filter((p) => p.isPublished !== false && !taken.has(p.slug))];
}
