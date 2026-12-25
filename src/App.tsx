/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rozcestník: podle adresy vykreslí stránku. Stejný kód používá prohlížeč
 * i build (scripts/prerender.ts), který z něj vytváří hotové HTML.
 */

import { lazy, Suspense, useEffect, useState } from "react";
import { LANDING_PAGES } from "./landingConfig";
import { IS_PREVIEW } from "./lib/siteEnv";
import { currentPath } from "./lib/route";

// Každá stránka se stáhne až když je potřeba.
const HomePage = lazy(() => import("./components/HomePage"));
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));
const LandingPage = lazy(() => import("./components/LandingPage"));
const RentCarPage = lazy(() => import("./components/RentCarPage"));
const PrivacyPage = lazy(() => import("./components/PrivacyPage"));
const NotFound = lazy(() => import("./components/NotFound"));
const Blog = lazy(() => import("./components/Blog"));
const CashCarsPage = lazy(() => import("./components/CashCarsPage"));
const SaleCarDetailPage = lazy(() => import("./components/SaleCarDetailPage"));
const BuyoutPage = lazy(() => import("./components/BuyoutPage"));
const ContactPage = lazy(() => import("./components/ContactPage"));

const PageLoader = () => (
  <div className="min-h-screen bg-paper flex items-center justify-center">
    <div className="w-10 h-10 border-2 border-line border-t-brand rounded-full animate-spin" />
  </div>
);

export default function App() {
  const [isAdminMode, setIsAdminMode] = useState(false);

  const toggleAdminMode = (val: boolean) => {
    if (val && IS_PREVIEW) {
      alert("Administrace je v náhledu vypnutá, protože by zapisovala do produkční databáze.");
      return;
    }
    setIsAdminMode(val);
    if (val) sessionStorage.setItem("isAdminMode", "true");
    else sessionStorage.removeItem("isAdminMode");
  };

  // Otevřená administrace přežije obnovení stránky (v náhledu se neotevírá).
  useEffect(() => {
    if (!IS_PREVIEW && currentPath() === "/" && sessionStorage.getItem("isAdminMode") === "true") setIsAdminMode(true);
  }, []);
  useEffect(() => {
    document.body.style.overflow = isAdminMode ? "hidden" : "";
  }, [isAdminMode]);

  const path = currentPath().replace(/^\/+|\/+$/g, "");

  const page = () => {
    if (path === "") return <HomePage onAdmin={() => toggleAdminMode(true)} />;
    if (LANDING_PAGES[path]) return <LandingPage config={LANDING_PAGES[path]} />;
    if (path.startsWith("auto/")) return <RentCarPage slug={path.slice("auto/".length)} />;
    if (path === "auta-k-prodeji") return <CashCarsPage />;
    if (path.startsWith("auta-k-prodeji/")) return <SaleCarDetailPage slug={path.slice("auta-k-prodeji/".length)} />;
    if (path === "vykup-auta") return <BuyoutPage />;
    if (path === "kontakt") return <ContactPage />;
    if (path === "ochrana-osobnich-udaju") return <PrivacyPage />;
    if (path === "blog" || path.startsWith("blog/")) return <Blog />;
    return <NotFound />;
  };

  return (
    <Suspense fallback={<PageLoader />}>
      {page()}
      {isAdminMode && (
        <Suspense fallback={null}>
          <AdminDashboard onClose={() => toggleAdminMode(false)} />
        </Suspense>
      )}
    </Suspense>
  );
}
