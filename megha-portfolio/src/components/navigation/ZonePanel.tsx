"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { type PanelId, aboutPanel, zones } from "@/data/portfolio";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import Achievements from "../achievements/Achievements";
import CodingStats from "../achievements/CodingStats";
import Contact from "../contact/Contact";
import ExperienceTimeline from "../experience/ExperienceTimeline";
import Projects from "../projects/Projects";
import About from "../sections/About";
import Education from "../sections/Education";
import { PanelContext } from "../shared/motion";
import Skills from "../skills/Skills";
import { openZoneFromWorld } from "../scene/zones/ZoneShell";

const PANELS = [aboutPanel, ...zones];

const CONTENT: Record<PanelId, { title: string; render: () => React.ReactNode }> = {
  about: { title: "About me", render: () => <About /> },
  experience: { title: "Professional experience", render: () => <ExperienceTimeline /> },
  projects: { title: "Featured projects", render: () => <Projects /> },
  skills: { title: "Technology stack", render: () => <Skills /> },
  achievements: { title: "Hackathons & certifications", render: () => <Achievements /> },
  coding: { title: "Competitive programming", render: () => <CodingStats /> },
  education: { title: "Education", render: () => <Education /> },
  contact: { title: "Let's talk", render: () => <Contact /> },
};

/** Side drawer (desktop) / bottom sheet (mobile) that opens when a zone is entered. */
export default function ZonePanel() {
  const active = useStore((s) => s.activeZone);
  const openZone = useStore((s) => s.openZone);
  const scroller = useRef<HTMLDivElement>(null);
  const idx = active ? PANELS.findIndex((z) => z.id === active) : -1;
  const meta = idx >= 0 ? PANELS[idx] : null;

  useEffect(() => {
    if (!active) return;
    scroller.current?.scrollTo({ top: 0 });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sfx.close();
        openZone(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, openZone]);

  const go = (d: number) => {
    const next = PANELS[(idx + d + PANELS.length) % PANELS.length];
    if (next.id === "about") {
      sfx.open();
      openZone("about");
    } else openZoneFromWorld(next.id);
  };

  return (
    <AnimatePresence>
      {active && meta && (
        <motion.aside
          key="panel"
          initial={{ x: "100%", opacity: 0.4 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-40 flex h-[80vh] flex-col rounded-t-3xl border-t border-line bg-ink-2/[0.94] backdrop-blur-2xl md:inset-y-0 md:left-auto md:right-0 md:h-full md:w-[min(640px,52vw)] md:rounded-none md:border-l md:border-t-0"
          role="dialog"
          aria-modal="false"
          aria-label={meta.place}
        >
          <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${meta.color}, transparent)` }} />
          <header className="flex items-start justify-between gap-4 px-6 pb-4 pt-6 md:px-10 md:pt-9">
            <AnimatePresence mode="wait">
              <motion.div key={meta.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
                <div className="font-mono text-[10px] tracking-[0.35em]" style={{ color: meta.color }}>
                  {String(idx + 1).padStart(2, "0")} / {String(PANELS.length).padStart(2, "0")} · {meta.place.toUpperCase()}
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold md:text-3xl">{CONTENT[meta.id].title}</h2>
              </motion.div>
            </AnimatePresence>
            <button
              type="button"
              onClick={() => {
                sfx.close();
                openZone(null);
              }}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line hover:border-white/40"
              aria-label="Close panel (Esc)"
            >
              <X size={18} />
            </button>
          </header>
          <div ref={scroller} className="scrollbar-thin flex-1 overflow-y-auto px-6 pb-10 md:px-10" data-lenis-prevent>
            <PanelContext.Provider value={true}>
              <div key={meta.id}>{CONTENT[meta.id].render()}</div>
            </PanelContext.Provider>
          </div>
          <footer className="flex items-center justify-between border-t border-line px-6 py-3 md:px-10">
            <button type="button" onClick={() => go(-1)} className="inline-flex items-center gap-2 py-2 text-sm text-muted hover:text-white">
              <ArrowLeft size={15} /> {PANELS[(idx - 1 + PANELS.length) % PANELS.length].place}
            </button>
            <span className="hidden font-mono text-[10px] tracking-widest text-muted sm:block">ESC TO CLOSE</span>
            <button type="button" onClick={() => go(1)} className="inline-flex items-center gap-2 py-2 text-sm text-muted hover:text-white">
              {PANELS[(idx + 1) % PANELS.length].place} <ArrowRight size={15} />
            </button>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
