"use client";

import { motion } from "framer-motion";
import gsap from "gsap";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { profile } from "@/data/portfolio";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { intro } from "../scene/rig";

/**
 * Cinematic opening. A single GSAP timeline drives both the DOM typography and
 * the WebGL particle singularity (via the shared `intro` object).
 */
export default function IntroOverlay({ onEnter, onClassic }: { onEnter: () => void; onClassic: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const reduced = useStore((s) => s.reducedMotion);
  const webgl = useStore((s) => s.webgl);
  const phase = useStore((s) => s.phase);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const chars = el.querySelectorAll("[data-name-char]");
      const t = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.current = t;
      if (reduced) {
        Object.assign(intro, { particles: 1, converge: 1, core: 1 });
        gsap.set([chars, "[data-tag]", "[data-cta]", "[data-meta]"], { opacity: 1, y: 0, yPercent: 0, filter: "none" });
        return;
      }
      t.set(intro, { particles: 0, converge: 0, core: 0, explode: 0, dive: 0 })
        .to(intro, { particles: 1, duration: 1.6, ease: "power2.out" }, 0.1)
        .to(intro, { core: 0.55, duration: 1.4, ease: "power2.inOut" }, 0.6)
        .to(intro, { converge: 1, duration: 2.4, ease: "power3.inOut" }, 0.9)
        .to(intro, { core: 1, duration: 0.8, ease: "power2.out" }, 2.4)
        .fromTo("[data-meta]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 2.2)
        .fromTo(
          chars,
          { yPercent: 120, opacity: 0, rotateX: -90, filter: "blur(12px)" },
          { yPercent: 0, opacity: 1, rotateX: 0, filter: "blur(0px)", duration: 1.3, stagger: 0.045 },
          2.5,
        )
        .fromTo("[data-tag]", { opacity: 0, y: 16, letterSpacing: "0.8em" }, { opacity: 1, y: 0, letterSpacing: "0.42em", duration: 1.4 }, 3.4)
        .fromTo("[data-cta]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, 3.9);
    }, el);
    return () => ctx.revert();
  }, [reduced]);

  // Space / Enter starts the experience.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useStore.getState().phase !== "intro") return;
      if (e.key === "Enter") onEnter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEnter]);

  const skip = () => {
    tl.current?.progress(1);
    sfx.click();
  };

  const name = profile.shortName.toUpperCase();

  return (
    <motion.div
      ref={root}
      className="fixed inset-0 z-[65] flex flex-col items-center justify-center px-5 text-center"
      exit={{ opacity: 0, scale: 1.06, filter: "blur(10px)", transition: { duration: 0.9, ease: [0.65, 0, 0.35, 1] } }}
    >
      <div data-meta className="mb-6 font-mono text-[10px] tracking-[0.5em] text-violet-2 opacity-0 md:text-xs">
        {profile.universe.toUpperCase()}
      </div>
      <h1 className="font-display text-[clamp(2.6rem,10.5vw,9.5rem)] font-extrabold leading-[0.9] tracking-[-0.02em]" aria-label={profile.name}>
        {name.split(" ").map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap" style={{ perspective: 800 }}>
            {Array.from(w).map((c, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.06em] align-bottom">
                <span data-name-char className="text-gradient inline-block opacity-0 will-change-transform">
                  {c}
                </span>
              </span>
            ))}
            {wi === 0 && <span className="inline-block w-[0.3em]" />}
          </span>
        ))}
      </h1>
      <p data-tag className="mt-6 font-mono text-[10px] font-semibold tracking-[0.42em] text-fg/80 opacity-0 sm:text-xs md:text-sm">
        {profile.tagline.toUpperCase()}
      </p>
      <div className="mt-12 flex flex-col items-center gap-5 sm:flex-row">
        <button
          data-cta
          type="button"
          onClick={onEnter}
          disabled={phase !== "intro"}
          onMouseEnter={() => {
            setCursor("hover", "Enter");
            sfx.hover();
          }}
          onMouseLeave={() => setCursor("default")}
          className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full border border-violet-2/60 px-8 py-4 font-display text-sm font-semibold tracking-[0.25em] text-white opacity-0 shadow-[0_0_60px_-10px_#9d5cff] transition-all hover:border-white hover:shadow-[0_0_80px_-6px_#b26bff]"
        >
          <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-violet/0 via-violet/40 to-violet/0 transition-transform duration-700 group-hover:translate-x-full" />
          {webgl ? "ENTER EXPERIENCE" : "ENTER PORTFOLIO"}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </button>
        {webgl && (
          <button
            data-cta
            type="button"
            onClick={onClassic}
            onMouseEnter={() => setCursor("hover")}
            onMouseLeave={() => setCursor("default")}
            className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm text-muted opacity-0 transition-colors hover:text-white"
          >
            <LayoutGrid size={15} /> Classic portfolio
          </button>
        )}
      </div>
      <div data-meta className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 font-mono text-[10px] tracking-[0.3em] text-muted opacity-0 md:block">
        PRESS ENTER ↵
      </div>
      <button
        type="button"
        onClick={skip}
        className="absolute right-5 top-5 rounded-full border border-line px-4 py-2 font-mono text-[10px] tracking-[0.3em] text-muted transition-colors hover:border-white/30 hover:text-white md:right-8 md:top-8"
      >
        SKIP INTRO
      </button>
    </motion.div>
  );
}
