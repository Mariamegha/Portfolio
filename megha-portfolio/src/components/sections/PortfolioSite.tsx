"use client";

import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowUp, Box, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { profile } from "@/data/portfolio";
import { scrollToId, setLenis } from "@/lib/lenis";
import { useStore } from "@/lib/store";
import Achievements, { Certifications } from "../achievements/Achievements";
import CodingStats from "../achievements/CodingStats";
import Contact from "../contact/Contact";
import ExperienceTimeline from "../experience/ExperienceTimeline";
import SoundToggle from "../navigation/SoundToggle";
import Projects from "../projects/Projects";
import { SectionHeading, SplitChars } from "../shared/motion";
import Skills from "../skills/Skills";
import About from "./About";
import Education from "./Education";
import Hero from "./Hero";

const NAV = [
  { id: "about", label: "About", glow: "#9d5cff" },
  { id: "experience", label: "Experience", glow: "#ff9f43" },
  { id: "projects", label: "Projects", glow: "#b26bff" },
  { id: "skills", label: "Skills", glow: "#4cc9f0" },
  { id: "achievements", label: "Achievements", glow: "#ffd166" },
  { id: "coding", label: "Coding", glow: "#36e2c4" },
  { id: "education", label: "Education", glow: "#7b8cff" },
  { id: "contact", label: "Contact", glow: "#ff5fa2" },
];

function Nav({ onEnterWorld, webgl, active }: { onEnterWorld: () => void; webgl: boolean; active: string }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id: string) => {
    setOpen(false);
    scrollToId(id);
  };

  return (
    <>
      <div ref={bar} className="fixed left-0 top-0 z-[55] h-[2px] w-full origin-left scale-x-0 bg-gradient-to-r from-violet via-neon to-rose" />
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        className={`section-pad fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? "py-3" : "py-5"}`}
      >
        <div className={`mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full px-3 py-2 transition-all duration-500 ${scrolled ? "glass" : ""}`}>
          <button type="button" onClick={() => go("home")} className="flex items-center gap-3" aria-label="Back to top">
            <span className="grid h-10 w-10 place-items-center rounded-full border border-violet-2/50 font-display text-xs font-bold shadow-[0_0_20px_-4px_#9d5cff]">MM</span>
            <span className="hidden font-display text-sm font-semibold sm:block">{profile.name}</span>
          </button>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                className={`relative rounded-full px-3.5 py-2 text-sm transition-colors ${active === n.id ? "text-white" : "text-muted hover:text-white"}`}
              >
                {active === n.id && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-white/[0.08]" transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />}
                {n.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <SoundToggle />
            </div>
            {webgl && (
              <button type="button" onClick={onEnterWorld} className="hidden h-11 items-center gap-2 rounded-full border border-violet-2/50 bg-violet/15 px-4 text-sm hover:border-violet-2 md:inline-flex">
                <Box size={15} /> 3D World
              </button>
            )}
            <button type="button" onClick={() => setOpen(true)} className="glass grid h-11 w-11 place-items-center rounded-full lg:hidden" aria-label="Open menu">
              <Menu size={18} />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[90] flex flex-col bg-ink/95 p-6 backdrop-blur-xl"
            initial={{ clipPath: "circle(0% at calc(100% - 44px) 44px)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 44px) 44px)" }}
            exit={{ clipPath: "circle(0% at calc(100% - 44px) 44px)" }}
            transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}
            role="dialog"
            aria-label="Menu"
          >
            <div className="flex justify-end">
              <button type="button" onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-line" aria-label="Close menu">
                <X size={18} />
              </button>
            </div>
            <nav className="mt-6 flex flex-1 flex-col justify-center gap-1" aria-label="Sections">
              {NAV.map((n, i) => (
                <motion.button
                  key={n.id}
                  type="button"
                  onClick={() => go(n.id)}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.05 }}
                  className="flex items-baseline gap-4 py-2 text-left"
                >
                  <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-4xl font-semibold" style={{ color: active === n.id ? n.glow : undefined }}>
                    {n.label}
                  </span>
                </motion.button>
              ))}
            </nav>
            <div className="flex flex-wrap gap-3">
              <SoundToggle />
              {webgl && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onEnterWorld();
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-violet-2/50 bg-violet/15 px-4 text-sm"
                >
                  <Box size={15} /> Explore 3D world
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Section({ id, index, kicker, title, children }: { id: string; index: string; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} data-section className="section-pad relative scroll-mt-24 py-28 md:py-40">
      <div className="mx-auto max-w-7xl">
        <SectionHeading index={index} kicker={kicker} title={title} />
        {children}
      </div>
    </section>
  );
}

export default function PortfolioSite({ onEnterWorld }: { onEnterWorld: () => void }) {
  const webgl = useStore((s) => s.webgl);
  const reduced = useStore((s) => s.reducedMotion);
  const [active, setActive] = useState("home");

  // Smooth scrolling (Lenis) wired into GSAP's ticker so ScrollTrigger stays in sync.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (reduced) return;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, [reduced]);

  // Track the active section for nav + ambient lighting.
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-section], #home"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      io.disconnect();
      clearTimeout(t);
    };
  }, []);

  const glow = NAV.find((n) => n.id === active)?.glow ?? "#9d5cff";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="relative z-10">
      {/* Ambient lighting that shifts colour per section */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-[1] transition-[background] duration-[1200ms]"
        style={{
          background: active === "home" ? "transparent" : `radial-gradient(60vmax 50vmax at 85% 10%, ${glow}16, transparent 60%), radial-gradient(50vmax 40vmax at 0% 100%, ${glow}0d, transparent 60%), #050507`,
        }}
      />
      <Nav onEnterWorld={onEnterWorld} webgl={webgl} active={active} />
      <main>
        <Hero onEnterWorld={onEnterWorld} webgl={webgl} />
        <div className="relative bg-gradient-to-b from-transparent via-ink/40 to-transparent">
          <Section id="about" index="01" kicker="About me" title="Engineer. Builder. Problem solver.">
            <About />
          </Section>
          <Section id="experience" index="02" kicker="Experience" title="Where I've shipped.">
            <div className="max-w-4xl">
              <ExperienceTimeline />
            </div>
          </Section>
          <Section id="projects" index="03" kicker="Selected work" title="Projects that earned their keep.">
            <Projects />
          </Section>
          <Section id="skills" index="04" kicker="Toolkit" title="The stack I build with.">
            <Skills />
          </Section>
          <Section id="achievements" index="05" kicker="Recognition" title="Hackathons & honours.">
            <Achievements withCerts={false} />
            <div className="mt-24">
              <div className="mb-8 font-mono text-xs tracking-[0.35em] text-muted">CERTIFICATIONS</div>
              <Certifications />
            </div>
          </Section>
          <Section id="coding" index="06" kicker="Competitive programming" title="Practice, every day.">
            <CodingStats />
          </Section>
          <Section id="education" index="07" kicker="Education" title="Foundations.">
            <Education />
          </Section>
          <section id="contact" data-section className="section-pad relative scroll-mt-24 overflow-hidden py-28 md:py-40">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="absolute -left-40 top-10 h-[40rem] w-[40rem] animate-[float_14s_ease-in-out_infinite] rounded-full bg-violet/20 blur-[140px]" />
              <div className="absolute -right-40 bottom-0 h-[36rem] w-[36rem] animate-[float_18s_ease-in-out_infinite_reverse] rounded-full bg-rose/15 blur-[140px]" />
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
              <style>{`@keyframes float { 0%,100% { transform: translate(0,0) } 50% { transform: translate(60px,-40px) } }`}</style>
            </div>
            <div className="relative mx-auto max-w-7xl">
              <div className="mb-6 font-mono text-xs tracking-[0.35em] text-rose">08 — CONTACT</div>
              <SplitChars as="h2" text="LET'S BUILD SOMETHING EXTRAORDINARY." className="mb-16 block font-display text-[clamp(2.4rem,7.5vw,7rem)] font-extrabold leading-[0.95] tracking-tight" stagger={0.018} />
              <Contact />
            </div>
          </section>
        </div>
      </main>
      <footer className="section-pad border-t border-line py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 text-sm text-muted">
          <div>
            © {new Date().getFullYear()} {profile.name} · <span className="text-fg/70">{profile.tagline}</span>
          </div>
          <div className="flex items-center gap-5">
            <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              GitHub
            </a>
            <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              LinkedIn
            </a>
            <a href={`mailto:${profile.email}`} className="hover:text-white">
              Email
            </a>
            <button type="button" onClick={() => scrollToId("home")} className="grid h-10 w-10 place-items-center rounded-full border border-line hover:border-white/30" aria-label="Back to top">
              <ArrowUp size={15} />
            </button>
          </div>
        </div>
      </footer>
    </motion.div>
  );
}
