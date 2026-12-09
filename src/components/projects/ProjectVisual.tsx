"use client";

import Image from "next/image";
import type { Project } from "@/data/portfolio";

/**
 * Project illustration. Uses real screenshots when provided in the data file;
 * otherwise renders an animated, procedural architecture diagram of the actual
 * pipeline (never a fake screenshot).
 */
export default function ProjectVisual({ p, compact = false }: { p: Project; compact?: boolean }) {
  if (p.screenshots.length > 0) {
    return (
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line">
        <Image src={p.screenshots[0]} alt={`${p.shortTitle} screenshot`} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
      </div>
    );
  }
  const n = p.architecture.length;
  const W = 640;
  const H = compact ? 300 : 400;
  const cx = W / 2;
  const cy = H / 2;
  const rx = compact ? 230 : 240;
  const ry = compact ? 100 : 140;
  const nodes = p.architecture.map((a, i) => {
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { ...a, x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry };
  });
  const id = `pv-${p.id}`;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-[#07060d]" style={{ boxShadow: `inset 0 0 120px ${p.accent}18` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${p.shortTitle} architecture: ${p.architecture.map((a) => a.label).join(" → ")}`}>
        <defs>
          <radialGradient id={`${id}-core`}>
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.3" stopColor={p.accent} />
            <stop offset="1" stopColor={p.accent} stopOpacity="0" />
          </radialGradient>
          <pattern id={`${id}-grid`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0V24" fill="none" stroke="rgba(255,255,255,0.04)" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}-grid)`} />
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={p.accent} strokeOpacity="0.25" strokeDasharray="4 8">
          <animate attributeName="stroke-dashoffset" from="0" to="-120" dur="6s" repeatCount="indefinite" />
        </ellipse>
        {nodes.map((a, i) => (
          <line key={`l${i}`} x1={cx} y1={cy} x2={a.x} y2={a.y} stroke={p.accent} strokeOpacity="0.12" />
        ))}
        <circle cx={cx} cy={cy} r="70" fill={`url(#${id}-core)`} opacity="0.55">
          <animate attributeName="r" values="62;74;62" dur="4s" repeatCount="indefinite" />
        </circle>
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700" style={{ fontFamily: "var(--font-display)" }}>
          {p.shortTitle.length > 18 ? p.shortTitle.split(" ").slice(0, 2).join(" ") : p.shortTitle}
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" fill={p.accent} fontSize="10" letterSpacing="3" style={{ fontFamily: "var(--font-mono)" }}>
          PIPELINE
        </text>
        {/* data packet travelling around the pipeline */}
        <circle r="5" fill="#fff">
          <animateMotion dur="7s" repeatCount="indefinite" path={`M ${cx} ${cy - ry} A ${rx} ${ry} 0 1 1 ${cx - 0.1} ${cy - ry}`} />
        </circle>
        {nodes.map((a, i) => (
          <g key={a.label} transform={`translate(${a.x} ${a.y})`}>
            <rect x="-66" y="-24" width="132" height="48" rx="12" fill="#0e0b18" stroke={p.accent} strokeOpacity="0.6" />
            <text y="-4" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700" style={{ fontFamily: "var(--font-display)" }}>
              {String(i + 1).padStart(2, "0")} {a.label}
            </text>
            <text y="13" textAnchor="middle" fill="rgba(236,233,245,0.6)" fontSize="9.5" style={{ fontFamily: "var(--font-mono)" }}>
              {a.detail.length > 24 ? `${a.detail.slice(0, 23)}…` : a.detail}
            </text>
          </g>
        ))}
      </svg>
      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-line bg-black/50 px-2.5 py-1 font-mono text-[10px] tracking-widest text-muted">
        ARCHITECTURE · ILLUSTRATION
      </div>
    </div>
  );
}
