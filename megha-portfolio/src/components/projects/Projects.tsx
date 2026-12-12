"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { projects } from "@/data/portfolio";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import Modal from "../shared/Modal";
import { Magnetic, Reveal, SplitChars, useInPanel } from "../shared/motion";
import CaseStudy, { ProjectLinks } from "./CaseStudy";
import ProjectVisual from "./ProjectVisual";

function PanelProjects() {
  const focus = useStore((s) => s.focusProject);
  const [active, setActive] = useState(focus ?? projects[0].id);
  const p = projects.find((x) => x.id === active) ?? projects[0];
  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Projects">
        {projects.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={x.id === active}
            onClick={() => {
              setActive(x.id);
              sfx.click();
            }}
            className="rounded-full border px-4 py-2 text-sm transition-colors"
            style={x.id === active ? { borderColor: x.accent, background: `${x.accent}22`, color: "#fff" } : { borderColor: "rgba(255,255,255,0.1)", color: "#8f8aa6" }}
          >
            {x.index} · {x.shortTitle}
          </button>
        ))}
      </div>
      <Reveal key={p.id}>
        <div data-reveal>
          <CaseStudy p={p} />
        </div>
      </Reveal>
    </div>
  );
}

export default function Projects() {
  const inPanel = useInPanel();
  const [open, setOpen] = useState<string | null>(null);
  if (inPanel) return <PanelProjects />;
  const current = projects.find((p) => p.id === open) ?? null;

  return (
    <div className="space-y-28 md:space-y-40">
      {projects.map((p, i) => (
        <div key={p.id} className={`grid items-center gap-10 lg:grid-cols-12 lg:gap-16`}>
          <Reveal className={`lg:col-span-7 ${i % 2 ? "lg:order-2" : ""}`} y={60}>
            <div data-reveal className="group relative cursor-pointer" onClick={() => setOpen(p.id)}>
              <div className="absolute -inset-6 rounded-[2rem] opacity-40 blur-3xl transition-opacity duration-700 group-hover:opacity-80" style={{ background: `radial-gradient(closest-side, ${p.accent}55, transparent)` }} />
              <div className="relative transition-transform duration-700 group-hover:scale-[1.015]">
                <ProjectVisual p={p} />
              </div>
            </div>
          </Reveal>
          <Reveal className={`lg:col-span-5 ${i % 2 ? "lg:order-1" : ""}`} stagger={0.1}>
            <div data-reveal className="font-display text-7xl font-extrabold text-transparent md:text-8xl" style={{ WebkitTextStroke: `1px ${p.accent}88` }}>
              {p.index}
            </div>
            <div data-reveal className="mt-2 font-mono text-xs tracking-[0.3em]" style={{ color: p.accent }}>
              {p.kicker.toUpperCase()}
            </div>
            <div data-reveal>
              <SplitChars as="h3" text={p.shortTitle} className="mt-3 block font-display text-3xl font-semibold leading-tight md:text-5xl" />
            </div>
            <p data-reveal className="mt-5 text-lg leading-relaxed text-fg/75">
              {p.description}
            </p>
            <div data-reveal className="mt-6 grid grid-cols-3 gap-3">
              {p.impact.slice(0, 3).map((m) => (
                <div key={m.label} className="rounded-xl border border-line bg-white/[0.02] p-3">
                  <div className="font-display text-xl font-bold md:text-2xl" style={{ color: p.accent }}>
                    {m.value}
                  </div>
                  <div className="mt-1 text-[11px] leading-tight text-muted">{m.label}</div>
                </div>
              ))}
            </div>
            <div data-reveal className="mt-6 flex flex-wrap gap-2">
              {p.stack.slice(0, 7).map((s) => (
                <span key={s} className="rounded-full border border-line px-3 py-1 font-mono text-[11px] text-fg/75">
                  {s}
                </span>
              ))}
              {p.stack.length > 7 && <span className="px-2 py-1 font-mono text-[11px] text-muted">+{p.stack.length - 7}</span>}
            </div>
            <div data-reveal className="mt-8 flex flex-wrap items-center gap-4">
              <Magnetic onClick={() => setOpen(p.id)} label="Open" className="relative isolate rounded-full px-6 py-3 text-sm font-semibold text-ink" ariaLabel={`Open ${p.shortTitle} case study`}>
                <span className="absolute inset-0 -z-10 rounded-full" style={{ background: p.accent }} />
                <span className="relative inline-flex items-center gap-2 text-ink">
                  Case study <ArrowUpRight size={16} />
                </span>
              </Magnetic>
              <ProjectLinks p={p} />
            </div>
          </Reveal>
        </div>
      ))}
      <Modal open={!!current} onClose={() => setOpen(null)} label={current ? `${current.shortTitle} case study` : "Case study"}>
        {current && <CaseStudy p={current} />}
      </Modal>
    </div>
  );
}
