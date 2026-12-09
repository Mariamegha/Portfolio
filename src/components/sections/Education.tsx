"use client";

import { GraduationCap, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { education } from "@/data/portfolio";
import { Counter, Reveal, Tilt, useInPanel } from "../shared/motion";
import { degreeProgress } from "@/lib/dates";

export default function Education() {
  const inPanel = useInPanel();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setProgress(degreeProgress()), 300);
    return () => clearTimeout(t);
  }, []);
  const cg = Number(education.cgpa) / Number(education.cgpaScale);
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <Reveal className={`grid gap-5 ${inPanel ? "" : "lg:grid-cols-3"}`} stagger={0.12}>
      <div data-reveal className={inPanel ? "" : "lg:col-span-2"}>
        <Tilt max={4} className="glow-border h-full rounded-3xl" style={{ ["--glow" as string]: "#7b8cff" }}>
          <div className="glass h-full rounded-3xl p-6 md:p-9">
            <div className="flex items-center gap-3 text-[#9fb0ff]">
              <GraduationCap size={22} />
              <span className="font-mono text-xs tracking-[0.3em]">{education.period.toUpperCase()}</span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-semibold md:text-4xl">{education.institution}</h3>
            <div className="mt-2 text-lg text-fg/80">{education.degree}</div>
            <div className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
              <MapPin size={13} /> {education.location}
            </div>

            {/* Degree progress timeline */}
            <div className="mt-10">
              <div className="flex justify-between font-mono text-[11px] text-muted">
                <span>{education.startYear}</span>
                <span>{education.endYear}</span>
              </div>
              <div className="relative mt-2 h-2 rounded-full bg-white/5">
                <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#7b8cff] via-violet-2 to-neon transition-[width] duration-[1600ms] ease-out" style={{ width: `${progress * 100}%` }} />
                <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-ink transition-[left] duration-[1600ms] ease-out" style={{ left: `${progress * 100}%`, boxShadow: "0 0 16px #b26bff" }} />
              </div>
              <ol className="mt-8 grid gap-4 sm:grid-cols-2">
                {education.milestones.map((m) => (
                  <li key={m.year} className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#9fb0ff]" />
                    <div>
                      <div className="font-mono text-xs text-[#9fb0ff]">{m.year}</div>
                      <div className="text-sm text-fg/85">{m.label}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Tilt>
      </div>
      <div data-reveal>
        <div className="glass flex h-full flex-col items-center justify-center rounded-3xl p-8 text-center">
          <div className="relative">
            <svg viewBox="0 0 120 120" className="h-40 w-40 -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
              <circle
                cx="60"
                cy="60"
                r={R}
                fill="none"
                stroke="url(#cg)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={progress ? C * (1 - cg) : C}
                style={{ transition: "stroke-dashoffset 1.8s cubic-bezier(.22,1,.36,1)" }}
              />
              <defs>
                <linearGradient id="cg">
                  <stop offset="0" stopColor="#7b8cff" />
                  <stop offset="1" stopColor="#b26bff" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <div>
                <div className="font-display text-4xl font-bold">
                  <Counter value={Number(education.cgpa)} decimals={1} />
                </div>
                <div className="font-mono text-[11px] text-muted">/ {education.cgpaScale} CGPA</div>
              </div>
            </div>
          </div>
          <div className="mt-6 text-sm text-muted">Graduating {education.endYear}</div>
        </div>
      </div>
    </Reveal>
  );
}
