"use client";

import { Award, CheckCircle2, ExternalLink, Github, Lock } from "lucide-react";
import { type Project, profile } from "@/data/portfolio";
import ProjectVisual from "./ProjectVisual";

export function ProjectLinks({ p }: { p: Project }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {p.github && (
        <a href={p.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-white/90">
          <Github size={16} /> Source code
        </a>
      )}
      {p.demo && (
        <a href={p.demo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold hover:border-white/50">
          <ExternalLink size={16} /> Live demo
        </a>
      )}
      {!p.github && (
        <a
          href={`mailto:${profile.email}?subject=${encodeURIComponent(`About ${p.shortTitle}`)}`}
          className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs text-muted hover:border-white/30 hover:text-fg"
        >
          <Lock size={13} /> Source available on request
        </a>
      )}
    </div>
  );
}

/** Full case study: problem, solution, contribution, features, architecture, impact. */
export default function CaseStudy({ p }: { p: Project }) {
  return (
    <article className="space-y-10">
      <header>
        <div className="font-mono text-xs tracking-[0.3em]" style={{ color: p.accent }}>
          PROJECT {p.index} · {p.kicker.toUpperCase()}
        </div>
        <h3 className="mt-3 font-display text-2xl font-semibold leading-tight md:text-4xl">{p.title}</h3>
        <p className="mt-4 max-w-3xl text-lg text-fg/75">{p.description}</p>
        {p.funding && (
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#ffd166]/40 bg-[#ffd166]/10 px-4 py-1.5 text-sm text-[#ffe3a3]">
            <Award size={15} /> {p.funding}
          </div>
        )}
      </header>

      <ProjectVisual p={p} />

      <div className="grid gap-4 sm:grid-cols-3">
        {p.impact.map((m) => (
          <div key={m.label} className="rounded-2xl border border-line bg-white/[0.02] p-5">
            <div className="font-display text-3xl font-bold" style={{ color: p.accent }}>
              {m.value}
            </div>
            <div className="mt-1 text-sm text-muted">{m.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h4 className="font-mono text-xs tracking-[0.3em] text-muted">THE PROBLEM</h4>
          <p className="mt-3 leading-relaxed text-fg/85">{p.problem}</p>
        </section>
        <section>
          <h4 className="font-mono text-xs tracking-[0.3em] text-muted">THE SOLUTION</h4>
          <p className="mt-3 leading-relaxed text-fg/85">{p.solution}</p>
        </section>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h4 className="font-mono text-xs tracking-[0.3em] text-muted">MY CONTRIBUTION</h4>
          <ul className="mt-3 space-y-3">
            {p.contribution.map((c) => (
              <li key={c} className="flex gap-3 text-fg/85">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: p.accent }} />
                {c}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h4 className="font-mono text-xs tracking-[0.3em] text-muted">KEY FEATURES</h4>
          <ul className="mt-3 space-y-3">
            {p.features.map((f) => (
              <li key={f} className="flex gap-3 text-fg/85">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" style={{ color: p.accent }} />
                {f}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section>
        <h4 className="font-mono text-xs tracking-[0.3em] text-muted">ARCHITECTURE FLOW</h4>
        <ol className="mt-4 flex flex-wrap items-stretch gap-2">
          {p.architecture.map((a, i) => (
            <li key={a.label} className="flex items-center gap-2">
              <div className="rounded-xl border border-line bg-white/[0.03] px-3 py-2">
                <div className="text-sm font-semibold">{a.label}</div>
                <div className="font-mono text-[11px] text-muted">{a.detail}</div>
              </div>
              {i < p.architecture.length - 1 && <span style={{ color: p.accent }}>→</span>}
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h4 className="font-mono text-xs tracking-[0.3em] text-muted">TECHNOLOGY</h4>
        <div className="mt-3 flex flex-wrap gap-2">
          {p.stack.map((s) => (
            <span key={s} className="rounded-full border px-3 py-1 font-mono text-xs" style={{ borderColor: `${p.accent}55`, color: "#e9e4f7" }}>
              {s}
            </span>
          ))}
        </div>
      </section>

      <ProjectLinks p={p} />
    </article>
  );
}
