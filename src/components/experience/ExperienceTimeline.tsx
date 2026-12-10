"use client";

import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ChevronDown, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { experience, volunteering } from "@/data/portfolio";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { Reveal, Tilt, useInPanel } from "../shared/motion";

export default function ExperienceTimeline() {
  const inPanel = useInPanel();
  const line = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const reduced = useStore((s) => s.reducedMotion);
  const focus = useStore((s) => s.focusProject);
  const [open, setOpen] = useState<string | null>(experience.some((e) => e.id === focus) ? focus : experience[0].id);

  useEffect(() => {
    if (!line.current || !wrap.current || reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        line.current,
        { scaleY: 0 },
        inPanel
          ? { scaleY: 1, duration: 1.4, ease: "power2.inOut", delay: 0.2 }
          : { scaleY: 1, ease: "none", scrollTrigger: { trigger: wrap.current, start: "top 70%", end: "bottom 60%", scrub: true } },
      );
    });
    return () => ctx.revert();
  }, [inPanel, reduced]);

  return (
    <div ref={wrap} className="relative">
      <div className="absolute bottom-0 left-[11px] top-2 w-px bg-white/10 md:left-[15px]" />
      <div ref={line} className="absolute bottom-0 left-[11px] top-2 w-px origin-top bg-gradient-to-b from-violet-2 via-neon to-rose md:left-[15px]" />
      <Reveal className="space-y-10" stagger={0.18}>
        {experience.map((e) => {
          const isOpen = open === e.id;
          return (
            <div key={e.id} data-reveal className="relative pl-10 md:pl-14">
              <div className="absolute left-0 top-6 grid h-6 w-6 place-items-center md:h-8 md:w-8">
                <span className="absolute inset-0 animate-ping rounded-full opacity-30" style={{ background: e.accent }} />
                <span className="relative h-3 w-3 rounded-full ring-4 ring-ink" style={{ background: e.accent, boxShadow: `0 0 18px ${e.accent}` }} />
              </div>
              <Tilt max={inPanel ? 2 : 4} className="glow-border rounded-3xl" style={{ ["--glow" as string]: e.accent }}>
                <div className="glass rounded-3xl p-6 md:p-9">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="font-mono text-xs tracking-[0.25em]" style={{ color: e.accent }}>
                        {e.period.toUpperCase()}
                      </div>
                      <h3 className={`mt-3 font-display font-semibold text-fg ${inPanel ? "text-2xl" : "text-3xl md:text-4xl"}`}>{e.company}</h3>
                      <div className="mt-1 text-lg text-fg/80">{e.role}</div>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs text-muted">
                      <MapPin size={12} /> {e.location}
                    </div>
                  </div>
                  <p className="mt-5 max-w-2xl text-muted">{e.summary}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {e.stack.map((s) => (
                      <span key={s} className="rounded-full border border-line bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-fg/80">
                        {s}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(isOpen ? null : e.id);
                      sfx.click();
                    }}
                    aria-expanded={isOpen}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-fg/90 hover:text-white"
                  >
                    {isOpen ? "Hide" : "Show"} contributions
                    <ChevronDown size={16} className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        {e.points.map((p, i) => (
                          <li key={i} className="mt-4 flex gap-3 text-[15px] leading-relaxed text-fg/80">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: e.accent }} />
                            {p}
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
              </Tilt>
            </div>
          );
        })}
        <div data-reveal className="relative pl-10 md:pl-14">
          <div className="absolute left-[5px] top-6 h-3 w-3 rounded-full bg-rose ring-4 ring-ink md:left-[9px]" />
          <div className="rounded-3xl border border-dashed border-white/15 p-6 md:p-8">
            <div className="font-mono text-xs tracking-[0.25em] text-rose">VOLUNTEERING · {volunteering.period.toUpperCase()}</div>
            <div className="mt-2 font-display text-xl font-semibold">
              {volunteering.role} · {volunteering.org}
            </div>
            <p className="mt-2 text-muted">{volunteering.detail}</p>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
