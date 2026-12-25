/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Blog – výpis článků (/blog) i detail článku (/blog/:slug).
 * Data se načítají z Firestore kolekce `posts`; dokud žádné nejsou,
 * použijí se startovní články ze STATIC_POSTS.
 */

import { useEffect, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { initialData, loadPublished } from "../lib/siteData";
import { currentPath } from "../lib/route";
import { useRentCars } from "../lib/useRentCars";
import { BUSINESS_SCHEMA } from "../lib/rentCars";
import { BlogPost } from "../types";
import { mergePosts } from "../blogPosts";
import RentForm from "./RentForm";
import { SiteHeader, SiteFooter, WhatsAppButton } from "./site/Chrome";

const BASE_URL = "https://www.aufinauto.cz";
export const BLOG_TITLE = "Rádce: auta bez registru, exekuce a insolvence | AUFIN AUTO";
export const BLOG_DESCRIPTION =
  "Praktické články o autech bez registru: podmínky pronájmu, auto v insolvenci a po insolvenci, platby a na co si dát pozor před podpisem smlouvy.";

/** Odkazy [text](/adresa) v odstavci. */
const withLinks = (text: string): ReactNode[] =>
  text.split(/(\[[^\]]+\]\([^)\s]+\))/).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)$/);
    return m ? <a key={i} href={m[2]} className="text-brand-deep font-semibold underline underline-offset-4">{m[1]}</a> : part;
  });

const formatDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d}. ${m}. ${y}`;
};

/** Vykreslí tělo článku: "## " = podnadpis, "- " = seznam, jinak odstavec. */
function renderContent(content: string) {
  const blocks = content.split(/\n\s*\n/);
  return blocks.map((block, i) => {
    const trimmed = block.trim();
    if (trimmed.startsWith("## ")) {
      return (
        <h2 key={i} className="text-2xl md:text-3xl font-bold text-ink mt-12 mb-4">
          {trimmed.slice(3)}
        </h2>
      );
    }
    const lines = trimmed.split("\n");
    if (lines.every((l) => l.trim().startsWith("- "))) {
      return (
        <ul key={i} className="list-disc pl-6 space-y-2 my-4">
          {lines.map((l, j) => (
            <li key={j}>{withLinks(l.trim().slice(2))}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={i} className="my-4">
        {withLinks(trimmed)}
      </p>
    );
  });
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-brand selection:text-ink">
      <SiteHeader />
      {children}
      <SiteFooter />
      <WhatsAppButton />
    </div>
  );
}

export default function Blog() {
  const [posts, setPosts] = useState<BlogPost[]>(() => mergePosts(initialData<BlogPost>("posts")));
  const { cars } = useRentCars();

  useEffect(() => {
    // Publikované články ze souboru /data/posts.json (bez čtení Firestore), viz lib/siteData.ts.
    let alive = true;
    loadPublished<BlogPost>("posts")
      .then((list) => {
        if (alive && list.length) setPosts(mergePosts(list));
      })
      .catch(() => {/* offline / chybí oprávnění – ponecháme statické články */});
    return () => { alive = false; };
  }, []);

  const published = posts.filter((p) => p.isPublished !== false);
  const path = currentPath();
  const slug = path.startsWith("/blog/") ? path.replace(/^\/blog\/|\/$/g, "") : null;

  // ---- Detail článku ----
  if (slug) {
    const post = published.find((p) => p.slug === slug);
    if (!post) {
      return (
        <Shell>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 pb-24 text-center">
            <Helmet><title>Článek nenalezen | AUFIN AUTO</title><meta name="robots" content="noindex" /></Helmet>
            <h1 className="text-3xl font-bold mb-6">Článek nenalezen</h1>
            <a href="/blog" className="text-brand-deep hover:underline">← Zpět na blog</a>
          </div>
        </Shell>
      );
    }
    const canonical = `${BASE_URL}/blog/${post.slug}`;
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      image: post.coverImage,
      inLanguage: "cs",
      ...(typeof post.updatedAt === "string" ? { dateModified: post.updatedAt } : {}),
      author: { "@type": "Organization", name: post.author || "AUFIN AUTO", url: `${BASE_URL}/` },
      publisher: BUSINESS_SCHEMA,
      description: post.excerpt,
      mainEntityOfPage: canonical,
    };
    return (
      <Shell>
        <Helmet>
          <html lang="cs" />
          <title>{post.seo?.title || `${post.title} | AUFIN AUTO`}</title>
          <meta name="description" content={post.seo?.description || post.excerpt} />
          <link rel="canonical" href={canonical} />
          <meta property="og:title" content={post.title} />
          <meta property="og:description" content={post.excerpt} />
          <meta property="og:type" content="article" />
          <meta property="og:url" content={canonical} />
          <meta property="og:image" content={post.coverImage} />
          <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>
        </Helmet>
        <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 md:pt-16 pb-20">
          <a href="/blog" className="inline-flex items-center gap-1 text-ink/60 hover:text-brand-deep transition-colors text-sm mb-8">
            <ChevronLeft className="w-4 h-4" /> Všechny články
          </a>
          {post.category && (
            <span className="inline-block px-3 py-1 rounded-full bg-brand-soft text-brand-deep text-xs font-bold tracking-wider uppercase mb-5">
              {post.category}
            </span>
          )}
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-6 leading-tight">{post.title}</h1>
          <div className="text-ink/60 text-sm mb-8">
            {post.author || "AUFIN AUTO"}
            {typeof post.updatedAt === "string" && ` · aktualizováno ${formatDate(post.updatedAt)}`}
          </div>
          {post.coverImage && (
            <img
              src={post.coverImage}
              alt={post.title}
              width={1200}
              height={630}
              className="w-full rounded-3xl border border-line mb-10 object-cover aspect-[16/9]"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="text-ink/80 leading-relaxed text-lg">
            {renderContent(post.content)}
          </div>

          <a href="/#nabidka-aut" className="btn-primary mt-12">
            Prohlédnout nabídku vozidel <ChevronRight className="w-5 h-5" />
          </a>
        </article>
        <RentForm
          className="bg-sand"
          title="Probereme vaši situaci"
          text="Nechte nám jméno a telefon. Ozveme se vám zpravidla do 30 minut. Poptávka vás k ničemu nezavazuje."
          waText="Dobrý den, četl(a) jsem váš článek a mám zájem o auto."
          trackLabel="article"
          cars={cars}
        />
      </Shell>
    );
  }

  // ---- Výpis článků ----
  return (
    <Shell>
      <Helmet>
        <html lang="cs" />
        <title>{BLOG_TITLE}</title>
        <meta
          name="description"
          content={BLOG_DESCRIPTION}
        />
        <link rel="canonical" href={`${BASE_URL}/blog`} />
        <meta property="og:title" content={BLOG_TITLE} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${BASE_URL}/blog`} />
      </Helmet>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 md:pt-20 pb-10 text-center">
        <span className="inline-block px-3 py-1 rounded-full bg-brand-soft text-brand-deep text-xs font-bold tracking-wider uppercase mb-5">
          Rádce
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-5">Rádce AUFIN AUTO</h1>
        <p className="text-lg text-ink/75 max-w-2xl mx-auto">
          Praktické články o autech bez registru. Jaké jsou podmínky pronájmu, co řešit při insolvenci a na co si dát pozor před podpisem.
        </p>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        {published.length === 0 ? (
          <p className="text-center text-ink/60 py-20">Zatím zde nejsou žádné články.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {published.map((post) => (
              <a
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group bg-card rounded-3xl overflow-hidden border border-line hover:shadow-lg transition-shadow flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-sand">
                  {post.coverImage && (
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
                <div className="p-6 flex flex-col flex-1">
                  {post.category && (
                    <span className="text-xs uppercase tracking-wider text-brand-deep font-bold mb-3">{post.category}</span>
                  )}
                  <h2 className="text-xl font-bold mb-3 leading-snug group-hover:text-brand-deep transition-colors">{post.title}</h2>
                  <p className="text-ink/70 text-sm leading-relaxed mb-6 flex-1">{post.excerpt}</p>
                  <span className="inline-flex items-center gap-1 text-brand-deep text-sm font-bold">
                    Číst článek <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </Shell>
  );
}
