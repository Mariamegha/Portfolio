"use client";

import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ArrowDown, Box, Download, Github, Linkedin, Mail } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { profile } from "@/data/portfolio";
import { scrollToId } from "@/lib/lenis";
import { useStore } from "@/lib/store";
import { Magnetic } from "../shared/motion";

function RotatingRole() {
  const [i, setI] = useState(0);
  const reduced = useStore((s) => s.reducedMotion);
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setI((x) => (x + 1) % profile.roles.length), 2400);
    return () => clearInterval(t);
  }, [reduced]);
  return (
    <span className="relative inline-flex h-[1.3em] overflow-hidden align-bottom">
      <AnimatePresence mode="wait">
        <motion.span
          key={i}
          initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block whitespace-nowrap bg-gradient-to-r from-violet-2 via-[#c9a8ff] to-neon bg-clip-text text-transparent"
        >
          {profile.roles[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Hero({ onEnterWorld, webgl }: { onEnterWorld: () => void; webgl: boolean }) {
  const root = useRef<HTMLElement>(null);
  const reduced = useStore((s) => s.reducedMotion);
  const setHeroVisible = useStore((s) => s.setHeroVisible);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-hero-char]", { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.3, ease: "expo.out", stagger: 0.035, delay: 0.15 });
      gsap.fromTo("[data-hero-fade]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: 0.08, delay: 0.6 });
      // Parallax out on scroll.
      gsap.to("[data-hero-inner]", { yPercent: -18, opacity: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    const onScroll = () => useStore.setState({ scroll: Math.min(1, Math.max(0, window.scrollY / window.innerHeight)) });
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      useStore.setState({ scroll: 0 });
    };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHeroVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [setHeroVisible]);

  const [first, ...rest] = profile.name.toUpperCase().split(" ");
  const line2 = rest.join(" ");

  return (
    <section ref={root} id="home" className="section-pad relative flex min-h-[100svh] items-center overflow-hidden pt-24">
      {/* Fallback background when WebGL is unavailable */}
      {!webgl && (
        <div aria-hidden className="absolute inset-0 -z-10">
          <div className="absolute left-1/4 top-1/4 h-[50vmax] w-[50vmax] rounded-full bg-violet/20 blur-[120px]" />
          <div className="absolute bottom-0 right-0 h-[40vmax] w-[40vmax] rounded-full bg-neon/10 blur-[120px]" />
        </div>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_45%,transparent_35%,rgba(5,5,7,0.55)_100%)] md:bg-[linear-gradient(90deg,rgba(5,5,7,0.75)_0%,rgba(5,5,7,0.25)_45%,transparent_65%)]" />

      <div data-hero-inner className="relative mx-auto w-full max-w-7xl">
        <div data-hero-fade className="mb-6 inline-flex items-center gap-3 rounded-full border border-line bg-black/30 px-4 py-1.5 font-mono text-[11px] tracking-[0.25em] text-fg/80 backdrop-blur">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#36e2c4] opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#36e2c4]" />
          </span>
          {profile.headline.toUpperCase()}
        </div>
        <h1 className="font-display font-extrabold leading-[0.86] tracking-[-0.035em]" aria-label={profile.name}>
          {[first, line2].map((line, li) => (
            <span key={li} className={`block overflow-hidden pb-[0.04em] ${li ? "text-[clamp(2.8rem,11vw,10.5rem)]" : "text-[clamp(2.8rem,11vw,10.5rem)]"}`}>
              {Array.from(line).map((c, i) => (
                <span key={i} data-hero-char className={`inline-block ${li ? "text-gradient" : "text-fg"}`}>
                  {c === " " ? " " : c}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <div data-hero-fade className="mt-6 font-display text-[clamp(1.1rem,2.6vw,2rem)] font-light text-fg/85">
          <RotatingRole />
        </div>
        <p data-hero-fade className="mt-6 max-w-xl text-base leading-relaxed text-fg/70 md:text-lg">
          {profile.mission}
        </p>
        <div data-hero-fade className="mt-10 flex flex-wrap items-center gap-3">
          <Magnetic onClick={() => scrollToId("projects")} label="View" className="rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-ink">
            View projects
          </Magnetic>
          <Magnetic href={profile.resumeUrl} download label="PDF" className="rounded-full border border-white/20 bg-black/30 px-6 py-3.5 text-sm font-semibold backdrop-blur hover:border-white/50">
            <Download size={16} /> Download resume
          </Magnetic>
          <Magnetic onClick={() => scrollToId("contact")} label="Say hi" className="rounded-full border border-white/20 bg-black/30 px-6 py-3.5 text-sm font-semibold backdrop-blur hover:border-white/50">
            <Mail size={16} /> Contact me
          </Magnetic>
          {webgl && (
            <Magnetic onClick={onEnterWorld} label="Enter" className="rounded-full border border-violet-2/60 bg-violet/15 px-6 py-3.5 text-sm font-semibold backdrop-blur hover:border-violet-2">
              <Box size={16} /> Explore the 3D world
            </Magnetic>
          )}
        </div>
        <div data-hero-fade className="mt-10 flex items-center gap-5 text-muted">
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="hover:text-white" aria-label="GitHub">
            <Github size={20} />
          </a>
          <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-white" aria-label="LinkedIn">
            <Linkedin size={20} />
          </a>
          <span className="h-px w-10 bg-white/20" />
          <span className="font-mono text-xs tracking-[0.25em]">{profile.location.toUpperCase()}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => scrollToId("about")}
        className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 font-mono text-[10px] tracking-[0.35em] text-muted hover:text-white"
        aria-label="Scroll to about"
      >
        SCROLL
        <span className="relative h-12 w-[1px] overflow-hidden bg-white/15">
          <span className="absolute left-0 top-0 h-1/2 w-full animate-[scrollcue_1.8s_ease-in-out_infinite] bg-white" />
        </span>
        <ArrowDown size={12} className="sr-only" />
        <style>{`@keyframes scrollcue { 0% { transform: translateY(-100%) } 100% { transform: translateY(200%) } }`}</style>
      </button>
    </section>
  );
}
