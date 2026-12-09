"use client";

import { useState } from "react";
import { skillGroups, tools } from "@/data/portfolio";
import { sfx } from "@/lib/sound";
import { Reveal, Tilt, useInPanel } from "../shared/motion";

/** Small orbit glyph per category (decorative). */
function Orbit({ color, count }: { color: string; count: number }) {
  return (
    <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden>
      <circle cx="40" cy="40" r="6" fill={color}>
        <animate attributeName="r" values="5;7;5" dur="3s" repeatCount="indefinite" />
      </circle>
      <ellipse cx="40" cy="40" rx="30" ry="12" fill="none" stroke={color} strokeOpacity="0.4" transform="rotate(-25 40 40)" />
      <ellipse cx="40" cy="40" rx="22" ry="30" fill="none" stroke={color} strokeOpacity="0.25" transform="rotate(20 40 40)" />
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0 40 40" to="360 40 40" dur={`${6 + count / 3}s`} repeatCount="indefinite" />
        <circle cx="70" cy="40" r="2.5" fill="#fff" />
        <circle cx="18" cy="30" r="2" fill={color} />
      </g>
    </svg>
  );
}

export default function Skills() {
  const inPanel = useInPanel();
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div>
      <Reveal className={`grid gap-5 ${inPanel ? "" : "md:grid-cols-2 xl:grid-cols-3"}`} stagger={0.09}>
        {skillGroups.map((g, gi) => (
          <div key={g.id} data-reveal className={!inPanel && gi === skillGroups.length - 1 ? "md:col-span-2 xl:col-span-1" : ""}>
            <Tilt max={5} className="glow-border h-full rounded-3xl" style={{ ["--glow" as string]: g.color }}>
              <div className="glass relative h-full overflow-hidden rounded-3xl p-6 md:p-7">
                <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-20 blur-3xl" style={{ background: g.color }} />
                <div className="relative flex items-start justify-between">
                  <div>
                    <div className="font-mono text-[11px] tracking-[0.3em]" style={{ color: g.color }}>
                      {String(gi + 1).padStart(2, "0")} / {g.items.length} TECH
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold md:text-2xl">{g.label}</h3>
                  </div>
                  <Orbit color={g.color} count={g.items.length} />
                </div>
                <div className="relative mt-6 flex flex-wrap gap-2">
                  {g.items.map((s) => {
                    const key = `${g.id}-${s}`;
                    const on = hover === key;
                    return (
                      <span
                        key={s}
                        onMouseEnter={() => {
                          setHover(key);
                          sfx.hover();
                        }}
                        onMouseLeave={() => setHover(null)}
                        className="cursor-default rounded-full border px-3.5 py-1.5 text-sm transition-all duration-300"
                        style={{
                          borderColor: on ? g.color : "rgba(255,255,255,0.1)",
                          background: on ? `${g.color}22` : "rgba(255,255,255,0.02)",
                          color: on ? "#fff" : "rgba(236,233,245,0.82)",
                          boxShadow: on ? `0 0 24px ${g.color}55` : "none",
                          transform: on ? "translateY(-3px)" : "none",
                        }}
                      >
                        {s}
                      </span>
                    );
                  })}
                </div>
              </div>
            </Tilt>
          </div>
        ))}
      </Reveal>
      <Reveal className="mt-8 flex flex-wrap items-center gap-3">
        <span data-reveal className="font-mono text-xs tracking-[0.3em] text-muted">
          DAILY TOOLS
        </span>
        {tools.map((t) => (
          <span data-reveal key={t} className="rounded-md border border-line px-3 py-1 font-mono text-xs text-fg/75">
            {t}
          </span>
        ))}
      </Reveal>
    </div>
  );
}
