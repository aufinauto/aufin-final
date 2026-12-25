/**
 * Vykreslení stránky do HTML při buildu (scripts/prerender.ts). Strom komponent musí být
 * stejný jako v main.tsx, aby na něj prohlížeč mohl navázat.
 */
import { StrictMode } from "react";
import { Writable } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import App from "./App";
import CookieBanner from "./components/site/CookieBanner";

export function renderPage(path: string, data: Record<string, unknown[]>): Promise<string> {
  (globalThis as any).__SSR_PATH__ = path;
  (globalThis as any).__SITE_DATA__ = data;
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const sink = new Writable({
      write(chunk, _enc, cb) { chunks.push(Buffer.from(chunk)); cb(); },
      final(cb) { resolve(Buffer.concat(chunks).toString("utf8")); cb(); },
    });
    const { pipe } = renderToPipeableStream(
      <StrictMode>
        <HelmetProvider>
          <App />
          <CookieBanner />
        </HelmetProvider>
      </StrictMode>,
      { progressiveChunkSize: Number.MAX_SAFE_INTEGER, onAllReady: () => pipe(sink), onError: reject, onShellError: reject }
    );
  });
}
