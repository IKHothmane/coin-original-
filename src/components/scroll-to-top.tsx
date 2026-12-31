"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Toute nouvelle page s'ouvre en haut, sans animation. « Retour » et « Avancer »
 * du navigateur gardent la position où l'on était.
 */
export function ScrollToTop() {
  const url = `${usePathname()}?${useSearchParams()}`;
  const previous = useRef(url);
  const fromHistory = useRef(false);

  useEffect(() => {
    const onPopState = () => {
      fromHistory.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useLayoutEffect(() => {
    if (previous.current === url) return;
    previous.current = url;
    if (fromHistory.current) fromHistory.current = false;
    else if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [url]);

  return null;
}
