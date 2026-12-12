"use client";

import { AnimatePresence } from "framer-motion";
import gsap from "gsap";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";
import { about, profile } from "@/data/portfolio";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import IntroOverlay from "./intro/IntroOverlay";
import Loader from "./intro/Loader";
import Cursor from "./navigation/Cursor";
import PortfolioSite from "./sections/PortfolioSite";

// Everything that touches three.js is code-split and loaded on the client only.
const WorldCanvas = dynamic(() => import("./scene/WorldCanvas"), { ssr: false });
const Hud = dynamic(() => import("./navigation/Hud"), { ssr: false });
const ZonePanel = dynamic(() => import("./navigation/ZonePanel"), { ssr: false });

function detectWebGL(): { ok: boolean; integrated: boolean } {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return { ok: false, integrated: true };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    // Integrated laptop/phone GPUs and software renderers get the lighter render path.
    const integrated = /intel|iris|uhd|hd graphics|mali|adreno|powervr|swiftshader|llvmpipe|basic render|radeon\(tm\) graphics|vega \d+ graphics/i.test(renderer);
    return { ok: true, integrated };
  } catch {
    return { ok: false, integrated: true };
  }
}

export default function Experience() {
  const phase = useStore((s) => s.phase);
  const loaded = useStore((s) => s.loaded);
  const webgl = useStore((s) => s.webgl);
  const setPhase = useStore((s) => s.setPhase);
  const setEnv = useStore((s) => s.setEnv);
  const markLoaded = useStore((s) => s.markLoaded);
  const envReady = useRef(false);

  // Environment detection → quality tier.
  useEffect(() => {
    if (envReady.current) return;
    envReady.current = true;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const small = window.innerWidth < 768;
    const { ok: gl, integrated } = detectWebGL();
    const quality = isTouch || small || cores <= 4 || mem <= 4 ? "low" : "high";
    setEnv({ isTouch, reducedMotion, webgl: gl, quality, lite: integrated || isTouch });
    if (!gl) {
      markLoaded("engine");
      markLoaded("scene");
    }
    document.fonts.ready.then(() => markLoaded("fonts"));
  }, [setEnv, markLoaded]);

  // Loading → intro once every real stage has finished.
  useEffect(() => {
    if (phase === "loading" && loaded.fonts && loaded.engine && loaded.scene) {
      const t = setTimeout(() => setPhase("intro"), 350);
      return () => clearTimeout(t);
    }
  }, [phase, loaded, setPhase]);

  // Lock page scroll while the fullscreen experience is active.
  useEffect(() => {
    const lock = phase !== "portfolio";
    document.documentElement.style.overflow = lock ? "hidden" : "";
    document.body.style.overflow = lock ? "hidden" : "";
  }, [phase]);

  const enterWorld = useCallback(() => {
    const s = useStore.getState();
    if (!s.webgl) {
      setPhase("portfolio");
      return;
    }
    if (s.phase === "intro") {
      sfx.portal();
      import("./scene/rig").then(({ intro, resetInput }) => {
        resetInput();
        setPhase("entering");
        const dur = s.reducedMotion ? 0.01 : 1;
        gsap
          .timeline({ onComplete: () => setPhase("world") })
          .to(intro, { explode: 1, duration: 1.4 * dur, ease: "power3.in" }, 0)
          .to(intro, { dive: 1, duration: 2.6 * dur, ease: "none" }, 0.2 * dur);
      });
    } else {
      // From the classic portfolio straight back into the world.
      window.scrollTo(0, 0);
      s.openZone(null);
      setPhase("world");
      sfx.portal();
    }
  }, [setPhase]);

  const goClassic = useCallback(() => {
    const s = useStore.getState();
    s.openZone(null);
    s.setMenu(false);
    setPhase("portfolio");
    sfx.click();
  }, [setPhase]);

  const showCanvas = webgl;

  return (
    <>
      {/* Static, crawlable summary for search engines and screen readers during the intro */}
      {phase !== "portfolio" && (
        <div className="sr-only">
          <h1>{profile.name}</h1>
          <p>{profile.headline}</p>
          {about.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      )}

      <Cursor />
      {showCanvas && <WorldCanvas />}

      <AnimatePresence>{phase === "loading" && <Loader key="loader" />}</AnimatePresence>
      <AnimatePresence>{phase === "intro" && <IntroOverlay key="intro" onEnter={enterWorld} onClassic={goClassic} />}</AnimatePresence>

      <AnimatePresence>{phase === "world" && <Hud key="hud" onClassic={goClassic} />}</AnimatePresence>
      {phase === "world" && <ZonePanel />}

      <AnimatePresence>{phase === "portfolio" && <PortfolioSite key="site" onEnterWorld={enterWorld} />}</AnimatePresence>

      <div className="grain" aria-hidden />
    </>
  );
}
