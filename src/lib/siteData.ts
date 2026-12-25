/**
 * Veřejná data webu (auta, auta k prodeji, články).
 *
 * 1. Předgenerované stránky je mají přímo v HTML (<script id="site-data">) – nic se nestahuje.
 * 2. Jinak se čtou ze souborů /data/*.json, které vytvoří build (scripts/prerender.ts).
 * 3. Když soubor neexistuje (lokální náhled bez buildu), načte se kolekce přímo z Firestore.
 *
 * Návštěvníci tak nečtou Firestore a nevyčerpávají denní limit. Změny z administrace se na web
 * dostanou tlačítkem „Publikovat změny na web“ (nový build na Vercelu).
 */
const FILES = { cars: "cars", saleCars: "sale-cars", posts: "posts" } as const;
export type DataName = keyof typeof FILES;

const cache = new Map<DataName, Promise<any[]>>();

/** Data vložená buildem do HTML stránky (null = stránka je neobsahuje). */
export function initialData<T>(name: DataName): T[] | null {
  return ((globalThis as any).__SITE_DATA__?.[name] as T[] | undefined) ?? null;
}

/** Přečte data z HTML – volá se jednou před spuštěním Reactu. */
export function readInlineData() {
  const el = document.getElementById("site-data");
  if (!el?.textContent) return;
  try {
    (globalThis as any).__SITE_DATA__ = JSON.parse(el.textContent);
  } catch {
    /* poškozená data – načtou se ze souboru */
  }
}

async function fromFile(name: DataName): Promise<any[] | null> {
  try {
    // no-cache = prohlížeč si soubor ověří (ETag), takže po publikování hned uvidí nová data.
    const res = await fetch(`/data/${FILES[name]}.json`, { cache: "no-cache" });
    if (!res.ok || !res.headers.get("content-type")?.includes("json")) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fromFirestore(name: DataName): Promise<any[]> {
  // Firebase se stahuje jen když je opravdu potřeba (běžný návštěvník ho nepotřebuje).
  const [{ collection, doc, getDoc, getDocs }, { db }] = await Promise.all([import("firebase/firestore"), import("./firebase")]);
  const snap = await getDocs(collection(db, name));
  const items: any[] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  // Fotky v samostatných dokumentech (vehiclePhotos) – doplnit jako image + gallery.
  for (const item of items) {
    if (!item.photoIds?.length) continue;
    const photos = await Promise.all(item.photoIds.map((id: string) => getDoc(doc(db, "vehiclePhotos", id))));
    const list = photos.filter((p) => p.exists()).map((p) => (p.data() as { data: string }).data);
    item.image = list[0] ?? item.image;
    item.gallery = list.slice(1);
  }
  return items;
}

/** Načte publikovaná data (jednou za návštěvu stránky). Při chybě vyhodí výjimku. */
export function loadPublished<T>(name: DataName): Promise<T[]> {
  if (!cache.has(name)) {
    const inline = initialData<T>(name);
    const p: Promise<any[]> = inline
      ? Promise.resolve(inline)
      : fromFile(name).then((items) => items ?? fromFirestore(name));
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return cache.get(name)! as Promise<T[]>;
}

/** Malý náhled fotky (640 px) – build ho vytváří vedle plné velikosti. */
export const thumb = (src?: string) => (src?.startsWith("/img/") ? src.replace(/\.webp$/, "-640.webp") : src || "");
