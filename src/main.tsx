import {StrictMode} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx';
import CookieBanner from './components/site/CookieBanner';
import { readInlineData } from './lib/siteData';
import { startAnalytics, startVisitCounter } from './lib/analytics';
import './index.css';

readInlineData();
startVisitCounter();
startAnalytics();

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <HelmetProvider>
      <App />
      <CookieBanner />
    </HelmetProvider>
  </StrictMode>
);

// Předgenerovaná stránka (scripts/prerender.ts) má obsah hotový v HTML – React na něj jen naváže.
// Když HTML patří jiné adrese (např. 404) nebo je prázdné (lokální vývoj), vykreslí se od začátku.
const norm = (p: string) => p.replace(/\/+$/, '') || '/';
if (root.firstElementChild && root.dataset.path === norm(location.pathname)) {
  hydrateRoot(root, app);
} else {
  root.replaceChildren();
  createRoot(root).render(app);
}
