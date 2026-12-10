"use client";

import { ArrowUpRight } from "lucide-react";
import { codingProfiles } from "@/data/portfolio";
import { Counter, Reveal, Tilt, useInPanel } from "../shared/motion";

export default function CodingStats() {
  const inPanel = useInPanel();
  const total = codingProfiles.reduce((s, p) => s + p.primary.value, 0);
  const rounded = Math.floor(total / 100) * 100;

  return (
    <div>
      <Reveal className="glass mb-6 overflow-hidden rounded-3xl p-6 md:p-8">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="font-mono text-xs tracking-[0.3em] text-muted">PROBLEMS & PROGRAMS SOLVED · ALL PLATFORMS</div>
            <div className="mt-2 font-display text-5xl font-bold md:text-7xl">
              <Counter value={rounded} suffix="+" className="text-gradient" />
            </div>
          </div>
          <div className="max-w-xs text-sm text-muted">
            LeetCode top <span className="text-fg">11.63%</span> globally with a max contest rating of <span className="text-fg">1723</span>.
          </div>
        </div>
        {/* Share-of-total bar */}
        <div data-reveal className="mt-8 flex h-3 w-full overflow-hidden rounded-full bg-white/5">
          {codingProfiles.map((p) => (
            <div key={p.id} className="h-full transition-all duration-700" style={{ width: `${(p.primary.value / total) * 100}%`, background: p.color }} title={`${p.platform}: ${p.primary.value}+`} />
          ))}
        </div>
        <div data-reveal className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          {codingProfiles.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color }} /> {p.platform}
            </span>
          ))}
        </div>
      </Reveal>

      <Reveal className={`grid gap-5 ${inPanel ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-4"}`} stagger={0.1}>
        {codingProfiles.map((p) => {
          const pct = p.primary.value / Math.max(...codingProfiles.map((x) => x.primary.value));
          const R = 34;
          const C = 2 * Math.PI * R;
          const Wrapper = p.url ? "a" : "div";
          return (
            <div key={p.id} data-reveal>
              <Tilt max={7} className="glow-border h-full rounded-3xl" style={{ ["--glow" as string]: p.color }}>
                <Wrapper
                  {...(p.url ? { href: p.url, target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="glass group relative flex h-full flex-col rounded-3xl p-6"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-display text-lg font-semibold">{p.platform}</div>
                      <div className="font-mono text-[11px] text-muted">@{p.handle}</div>
                    </div>
                    {p.url && <ArrowUpRight size={18} className="text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />}
                  </div>
                  <div className="mt-6 flex items-center gap-5">
                    <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden>
                      <circle cx="40" cy="40" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="6" />
                      <circle
                        cx="40"
                        cy="40"
                        r={R}
                        fill="none"
                        stroke={p.color}
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={C}
                        strokeDashoffset={C * (1 - pct)}
                        style={{ filter: `drop-shadow(0 0 6px ${p.color})` }}
                      />
                    </svg>
                    <div>
                      <div className="font-display text-3xl font-bold" style={{ color: p.color }}>
                        <Counter value={p.primary.value} suffix={p.primary.suffix} />
                      </div>
                      <div className="text-xs text-muted">{p.primary.label}</div>
                    </div>
                  </div>
                  <dl className="mt-6 space-y-2 border-t border-line pt-4 text-sm">
                    {p.stats.map((s) => (
                      <div key={s.label} className="flex justify-between gap-3">
                        <dt className="text-muted">{s.label}</dt>
                        <dd className="font-mono text-fg">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Wrapper>
              </Tilt>
            </div>
          );
        })}
      </Reveal>
      <p className="mt-5 font-mono text-[11px] text-muted">Figures as stated on my resume; follow the links for live profiles.</p>
    </div>
  );
}
