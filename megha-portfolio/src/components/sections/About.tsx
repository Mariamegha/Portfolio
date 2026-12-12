"use client";

import gsap from "gsap";
import Image from "next/image";
import { useLayoutEffect, useRef } from "react";
import { about, profile } from "@/data/portfolio";
import { useStore } from "@/lib/store";
import { Reveal, Tilt, useInPanel } from "../shared/motion";

/** Big statement whose words light up as you scroll. */
function ScrubStatement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduced = useStore((s) => s.reducedMotion);
  const inPanel = useInPanel();
  useLayoutEffect(() => {
    if (!ref.current || reduced || inPanel) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-word]",
        { opacity: 0.14 },
        { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top 80%", end: "bottom 45%", scrub: true } },
      );
    }, ref);
    return () => ctx.revert();
  }, [reduced, inPanel]);
  return (
    <p ref={ref} className="font-display text-[clamp(1.6rem,4.2vw,3.6rem)] font-semibold leading-[1.12] tracking-tight">
      {text.split(" ").map((w, i) => (
        <span key={i} data-word className={`inline-block ${/build|engineer|reality/i.test(w) ? "text-gradient" : ""}`}>
          {w}&nbsp;
        </span>
      ))}
    </p>
  );
}

/** Photo slot. Shows the real photo when `profile.photo` is set, otherwise an abstract monogram (never a stock photo). */
function Portrait() {
  return (
    <Tilt max={10} className="mx-auto aspect-[4/5] w-full max-w-sm rounded-[2rem]">
      <div className="relative h-full w-full overflow-hidden rounded-[2rem] border border-line bg-ink-3">
        {profile.photo ? (
          <Image src={profile.photo} alt={profile.name} fill className="object-cover" sizes="(max-width: 768px) 90vw, 400px" />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(157,92,255,0.35),transparent_55%),radial-gradient(circle_at_80%_90%,rgba(76,201,240,0.25),transparent_50%)]" />
            <svg viewBox="0 0 200 200" className="relative w-3/4" aria-hidden>
              <g fill="none" strokeWidth="0.8">
                <ellipse cx="100" cy="100" rx="90" ry="34" stroke="rgba(185,139,255,0.5)" transform="rotate(-25 100 100)">
                  <animateTransform attributeName="transform" type="rotate" from="-25 100 100" to="335 100 100" dur="30s" repeatCount="indefinite" />
                </ellipse>
                <ellipse cx="100" cy="100" rx="80" ry="50" stroke="rgba(76,201,240,0.35)" transform="rotate(35 100 100)">
                  <animateTransform attributeName="transform" type="rotate" from="35 100 100" to="-325 100 100" dur="40s" repeatCount="indefinite" />
                </ellipse>
              </g>
              <text x="100" y="116" textAnchor="middle" fill="#fff" fontSize="46" fontWeight="800" style={{ fontFamily: "var(--font-display)" }}>
                MM
              </text>
            </svg>
            <div className="absolute bottom-5 left-5 right-5 font-mono text-[10px] tracking-[0.25em] text-muted">MARIA MEGHA L · CHENNAI</div>
          </div>
        )}
      </div>
    </Tilt>
  );
}

export default function About() {
  const inPanel = useInPanel();
  if (inPanel) {
    return (
      <div className="space-y-8">
        <p className="font-display text-2xl font-semibold leading-snug">{profile.mission}</p>
        <Reveal className="space-y-4 leading-relaxed text-fg/80" stagger={0.1}>
          {about.paragraphs.map((p, i) => (
            <p data-reveal key={i}>
              {p}
            </p>
          ))}
        </Reveal>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {about.highlights.map((h) => (
            <div key={h.label} className="bg-ink-2 p-4">
              <div className="font-display text-2xl font-bold">{h.value}</div>
              <div className="mt-1 text-sm text-fg/80">{h.label}</div>
              <div className="font-mono text-[11px] text-muted">{h.detail}</div>
            </div>
          ))}
        </div>
        <a href={profile.resumeUrl} download className="inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink">
          Download resume
        </a>
      </div>
    );
  }
  return (
    <div className="space-y-24">
      <ScrubStatement text={profile.mission} />
      <div className="grid items-start gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Portrait />
        </div>
        <div className="lg:col-span-7">
          <Reveal className="space-y-5 text-lg leading-relaxed text-fg/80" stagger={0.1}>
            {about.paragraphs.map((p, i) => (
              <p data-reveal key={i}>
                {p}
              </p>
            ))}
          </Reveal>
          <Reveal className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-4" stagger={0.08}>
            {about.highlights.map((h) => (
              <div data-reveal key={h.label} className="bg-ink-2 p-5">
                <div className="font-display text-3xl font-bold text-white">{h.value}</div>
                <div className="mt-2 text-sm text-fg/80">{h.label}</div>
                <div className="mt-1 font-mono text-[11px] text-muted">{h.detail}</div>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </div>
  );
}
