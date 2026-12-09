"use client";

import { Award, BadgeCheck, ExternalLink } from "lucide-react";
import { achievements, certifications } from "@/data/portfolio";
import { Reveal, Tilt, useInPanel } from "../shared/motion";

function TrophyIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
      <defs>
        <linearGradient id={`tg-${color.slice(1)}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff6d6" />
          <stop offset="0.5" stopColor={color} />
          <stop offset="1" stopColor="#8a5a00" />
        </linearGradient>
      </defs>
      <path d="M18 8h28v10c0 9-6 16-14 16S18 27 18 18V8Z" fill={`url(#tg-${color.slice(1)})`} />
      <path d="M18 12H9c0 8 4 12 10 12M46 12h9c0 8-4 12-10 12" fill="none" stroke={color} strokeWidth="3" />
      <rect x="29" y="34" width="6" height="10" fill={color} />
      <rect x="20" y="44" width="24" height="6" rx="2" fill={color} />
      <rect x="16" y="50" width="32" height="6" rx="2" fill="#3a2a10" />
    </svg>
  );
}

export function Certifications() {
  return (
    <Reveal className="grid gap-5 md:grid-cols-3" stagger={0.12}>
      {certifications.map((c) => (
        <div key={c.id} data-reveal>
          <Tilt max={10} className="h-full rounded-2xl">
            <div className="relative h-full overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-white/[0.06] to-white/[0.01] p-6">
              <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{ background: `linear-gradient(115deg, transparent 30%, ${c.color}22 45%, transparent 60%)` }}
              />
              <div className="relative flex items-center justify-between">
                <BadgeCheck size={30} style={{ color: c.color }} />
                <span className="font-mono text-[10px] tracking-[0.3em] text-muted">CERTIFIED</span>
              </div>
              <div className="relative mt-8 font-display text-lg font-semibold leading-snug">{c.name}</div>
              <div className="relative mt-2 text-sm text-muted">{c.issuer}</div>
              {c.url && (
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="relative mt-4 inline-flex items-center gap-1.5 text-sm" style={{ color: c.color }}>
                  Verify <ExternalLink size={13} />
                </a>
              )}
              <div className="absolute bottom-0 left-0 h-1 w-full" style={{ background: `linear-gradient(90deg, ${c.color}, transparent)` }} />
            </div>
          </Tilt>
        </div>
      ))}
    </Reveal>
  );
}

export default function Achievements({ withCerts = true }: { withCerts?: boolean }) {
  const inPanel = useInPanel();
  return (
    <div className="space-y-14">
      <Reveal className={`grid gap-5 ${inPanel ? "sm:grid-cols-2" : "md:grid-cols-2"}`} stagger={0.12}>
        {achievements.map((a) => {
          const color = a.rank <= 2 ? "#ffd166" : "#c9d3ff";
          return (
            <div key={a.id} data-reveal>
              <Tilt max={6} className="glow-border h-full rounded-3xl" style={{ ["--glow" as string]: color }}>
                <div className="glass relative h-full overflow-hidden rounded-3xl p-6 md:p-8">
                  <div className="absolute -right-6 -top-10 font-display text-[9rem] font-extrabold leading-none text-white/[0.035]">#{a.rank}</div>
                  <div className="relative flex items-start gap-5">
                    <TrophyIcon color={color} />
                    <div>
                      <div className="font-mono text-[11px] tracking-[0.3em]" style={{ color }}>
                        {a.result.toUpperCase()}
                      </div>
                      <h3 className="mt-1 font-display text-xl font-semibold md:text-2xl">{a.event}</h3>
                      <div className="mt-1 text-sm text-muted">{a.organiser}</div>
                    </div>
                  </div>
                  <div className="relative mt-6 text-fg/85">
                    <span className="font-semibold text-white">{a.result}</span> {a.scale}
                    <span className="text-muted"> · {a.focus}</span>
                  </div>
                  {a.prize && (
                    <div className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-[#ffd166]/30 bg-[#ffd166]/10 px-3 py-1 text-sm text-[#ffe3a3]">
                      <Award size={14} /> {a.prize}
                    </div>
                  )}
                </div>
              </Tilt>
            </div>
          );
        })}
      </Reveal>
      {withCerts && (
        <div>
          <div className="mb-6 font-mono text-xs tracking-[0.35em] text-muted">CERTIFICATIONS</div>
          <Certifications />
        </div>
      )}
    </div>
  );
}
