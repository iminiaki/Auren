"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export function ScrollProvider() {
  useEffect(() => {
    const lenis = new Lenis({
      smoothWheel: true,
      lerp: 0.1,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    return () => {
      (lenis as unknown as { destroy?: () => void })?.destroy?.();
    };
  }, []);

  return null;
}


