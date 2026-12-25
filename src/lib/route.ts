/**
 * Aktuální adresa stránky – v prohlížeči z window, při předgenerování HTML
 * (scripts/prerender.ts) z globální proměnné, kterou nastaví build.
 */
export function currentPath(): string {
  if (typeof window !== "undefined") return window.location.pathname;
  return (globalThis as any).__SSR_PATH__ ?? "/";
}
