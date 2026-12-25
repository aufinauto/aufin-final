# AUFIN AUTO V2 – nasazení

> Stav k 25. 12. 2026 (relaunch). Web běží na **Vercelu jako statický web**, nasazuje se z GitHubu (větev main).

## Před nasazením relaunche (jednorázově)

1. **Nový Telegram token.** V Telegramu otevřít `@BotFather` → `/mybots` → vybrat bota → *API Token* → *Revoke current token*. Starý token okamžitě přestane platit.
2. **Vercel → Settings → Environment Variables** (Production): `TELEGRAM_BOT_TOKEN` = nový token, `TELEGRAM_CHAT_ID` = ID chatu. Nikam jinam (ani do kódu, ani do chatu) token nedávat.
3. **Firebase konzole → Firestore → databáze `ai-studio-…` → Rules:** vložit obsah `firestore.rules` a publikovat.
4. **Právník** schválí odpověď „Co se stane s vozidlem po skončení sjednané doby?“ (`src/faqs.ts`) a stránku `/ochrana-osobnich-udaju`.

## Nasazení

1. `npm run build` → `npm run check:release` (musí skončit „Vše v pořádku“). Kontrola projde všechny stránky: obsah v HTML, unikátní meta a H1, odkazy, zakázané výrazy, tokeny, sitemap.
2. Push na GitHub → Vercel nasadí sám.
3. `npm run check:release -- https://www.aufinauto.cz` – ověří živý web (200 / 404 / 410, indexovatelnost).
4. Jedna skutečná poptávka z každého typu formuláře (pronájem, prodej, výkup, kontakt) → zkontrolovat Telegram a administraci.
5. Search Console: znovu odeslat sitemap, požádat o indexaci hlavních stránek.
6. Problém? Ve Vercelu *Instant Rollback*.

## Jak web funguje

- **Obsah v HTML:** `npm run build` = `vite build` → `vite build --ssr` (`src/entry-server.tsx`) → `scripts/prerender.ts`. Ten načte auta a články z Firestore, převede fotky na WebP a každou stránku uloží jako hotové HTML. Prohlížeč na něj jen naváže (`src/main.tsx`).
- **Změny z administrace** se na web dostanou tlačítkem „Publikovat změny na web“ (Deploy Hook).
- **Denní limit databáze:** stažení všech fotek jedním buildem spotřebuje velkou část denního limitu. Fotky se proto po prvním stažení drží v `node_modules/.cache/aufin-photos` (Vercel ji mezi buildy zachovává) a stahují se jen nové. Když je limit vyčerpaný, build záměrně skončí chybou a běží předchozí verze. Limit se obnovuje kolem 9:00 → *Redeploy*.
- **Poptávky:** Telegram (`api/lead.ts`, při výpadku se zkusí znovu) + Firestore pro administraci. E-mail se od 25. 12. 2026 neposílá. Výpadek databáze poptávku neztratí ani nezdrží.
- **Anonymní návštěvnost** (Vercel Web Analytics, bez cookies) běží u všech návštěvníků. Zapíná se ve Vercelu: *Analytics → Enable*, potom nové nasazení.
- **Google Analytics** se spustí až po souhlasu (`src/lib/analytics.ts`). Události: `generate_lead`, `click_phone`, `click_whatsapp`, `click_email`.
- **Odstraněný článek** `/blog/kupni-smlouva-…` vrací 410 (`api/gone.ts`, `vercel.json`).
- **SEO texty aut** v administraci nechávejte prázdné – vytvoří se z názvu, roku a ceny. Texty se zakázanými výrazy web ignoruje, u popisu vozu na ně build upozorní.

## Zakázané výrazy

Podle právníků nesmí být ve veřejných textech „splátky“ a „odkup“ (ani jiné tvary). Povolená výjimka jsou historické adresy stránek. Hlídá `npm run check:release`, vzor je v `src/lib/rentCars.ts` (`FORBIDDEN_WORDS`).

## Náhled (localhost, *.vercel.app)

Podle domény automaticky: noindex, formuláře nic neodesílají, Analytics i administrace vypnuté.
Hotový web lokálně: `npm run build`, potom `NODE_ENV=production PORT=3006 npx tsx server.ts`.
Bez čtení databáze: `SITE_DATA_JSON=data.json npm run build`.
