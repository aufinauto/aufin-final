import { useEffect, useState } from "react";
import type { Car } from "../types";
import { initialData, loadPublished } from "./siteData";
import { sortRentCars } from "./rentCars";

/** Auta k pronájmu – z předgenerovaného HTML hned, jinak se načtou. */
export function useRentCars() {
  const [state, setState] = useState(() => {
    const inline = initialData<Car>("cars");
    return { cars: inline ? sortRentCars(inline) : [], loading: !inline, error: false };
  });
  useEffect(() => {
    if (!state.loading) return;
    let alive = true;
    loadPublished<Car>("cars")
      .then((list) => alive && setState({ cars: sortRentCars(list), loading: false, error: false }))
      .catch((err) => {
        console.error("Nabídku vozů se nepodařilo načíst:", err);
        if (alive) setState({ cars: [], loading: false, error: true });
      });
    return () => { alive = false; };
  }, []);
  return state;
}
