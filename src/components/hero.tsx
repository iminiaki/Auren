"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Button } from "@/components/ui/button";

export function Hero() {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const subRef = useRef<HTMLParagraphElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.fromTo(titleRef.current, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 })
      .fromTo(subRef.current, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6 }, "-=0.3")
      .fromTo(ctaRef.current, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, "-=0.2");
  }, []);

  return (
    <section className="relative pt-20 pb-24 md:pt-28 md:pb-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        <h1 ref={titleRef} className="text-4xl md:text-6xl font-extrabold tracking-tight">
          Trade crypto with confidence
        </h1>
        <p ref={subRef} className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          Real-time prices, a clean interface, and a delightful experience.
        </p>
        <div ref={ctaRef} className="mt-10 flex items-center justify-center gap-4">
          <Button className="px-6">Start trading</Button>
          <Button variant="outline" className="px-6">Explore markets</Button>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(163,0,152,0.25),transparent_60%)]" />
    </section>
  );
}


