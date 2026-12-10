"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type ElementType, type ReactNode, createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Inside the 3D-world side panel there is no page scroll, so animations run on mount instead of on scroll. */
export const PanelContext = createContext(false);
export const useInPanel = () => useContext(PanelContext);

/** Splits text into characters (kept inside word wrappers so lines break naturally). */
export function SplitChars({
  text,
  className = "",
  charClassName = "",
  as: TagIn = "span",
  trigger = "view",
  delay = 0,
  stagger = 0.028,
}: {
  text: string;
  className?: string;
  charClassName?: string;
  as?: ElementType;
  trigger?: "view" | "mount";
  delay?: number;
  stagger?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const Tag = TagIn as "div";
  const reduced = useStore((s) => s.reducedMotion);
  const inPanel = useInPanel();
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const chars = el.querySelectorAll<HTMLElement>("[data-char]");
    if (reduced) {
      gsap.set(chars, { yPercent: 0, opacity: 1, rotateX: 0 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        { yPercent: 110, opacity: 0, rotateX: -80 },
        {
          yPercent: 0,
          opacity: 1,
          rotateX: 0,
          duration: 0.9,
          ease: "expo.out",
          stagger,
          delay,
          scrollTrigger: trigger === "view" && !inPanel ? { trigger: el, start: "top 88%" } : undefined,
        },
      );
    }, el);
    return () => ctx.revert();
  }, [reduced, text]);

  const words = text.split(" ");
  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} className={className} aria-label={text}>
      {words.map((w, wi) => (
        <span key={wi} aria-hidden className="inline-block whitespace-nowrap" style={{ perspective: 600 }}>
          {Array.from(w).map((c, ci) => (
            <span key={ci} className="inline-block overflow-hidden align-bottom pb-[0.08em]">
              <span data-char className={`inline-block will-change-transform ${charClassName}`}>
                {c}
              </span>
            </span>
          ))}
          {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </Tag>
  );
}

/** Fades/slides children (marked with data-reveal, or the element itself) in on scroll with stagger. */
export function Reveal({
  children,
  className = "",
  as: TagIn = "div",
  y = 40,
  stagger = 0.08,
  start = "top 85%",
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  y?: number;
  stagger?: number;
  start?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const Tag = TagIn as "div";
  const reduced = useStore((s) => s.reducedMotion);
  const inPanel = useInPanel();
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>("[data-reveal]");
    const targets = items.length ? items : [el];
    if (reduced) {
      gsap.set(targets, { opacity: 1, y: 0 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { opacity: 0, y, filter: "blur(6px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", duration: inPanel ? 0.7 : 1, ease: "power3.out", stagger: inPanel ? stagger * 0.6 : stagger, delay: inPanel ? 0.15 : 0, scrollTrigger: inPanel ? undefined : { trigger: el, start } },
      );
    }, el);
    return () => ctx.revert();
  }, [reduced]);
  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} className={className}>
      {children}
    </Tag>
  );
}

/** Animated number that counts up when scrolled into view. */
export function Counter({ value, suffix = "", prefix = "", decimals = 0, className = "" }: { value: number; suffix?: string; prefix?: string; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useStore((s) => s.reducedMotion);
  const [shown, setShown] = useState(reduced ? value : 0);
  const inPanel = useInPanel();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      setShown(value);
      return;
    }
    const obj = { v: 0 };
    if (inPanel) {
      const tw = gsap.to(obj, { v: value, duration: 1.6, delay: 0.3, ease: "power3.out", onUpdate: () => setShown(obj.v) });
      return () => void tw.kill();
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 92%",
      once: true,
      onEnter: () => gsap.to(obj, { v: value, duration: 1.8, ease: "power3.out", onUpdate: () => setShown(obj.v) }),
    });
    return () => st.kill();
  }, [value, reduced, inPanel]);
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {shown.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

/** Button/link that is gently pulled towards the cursor. */
export function Magnetic({
  children,
  className = "",
  href,
  onClick,
  download,
  external,
  label,
  strength = 0.35,
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  href?: string;
  onClick?: () => void;
  download?: boolean;
  external?: boolean;
  label?: string;
  strength?: number;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const isTouch = useStore((s) => s.isTouch);
  const onMove = (e: React.MouseEvent) => {
    if (isTouch || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    gsap.to(ref.current, { x: x * strength, y: y * strength, duration: 0.4, ease: "power3.out" });
  };
  const onLeave = () => {
    if (ref.current) gsap.to(ref.current, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
    setCursor("default");
  };
  const common = {
    className: `inline-flex items-center justify-center gap-2 ${className}`,
    onMouseMove: onMove,
    onMouseLeave: onLeave,
    onMouseEnter: () => {
      setCursor("hover", label ?? null);
      sfx.hover();
    },
    "aria-label": ariaLabel,
  };
  if (href) {
    return (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        download={download}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={() => {
          sfx.click();
          onClick?.();
        }}
        {...common}
      >
        {children}
      </a>
    );
  }
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      onClick={() => {
        sfx.click();
        onClick?.();
      }}
      {...common}
    >
      {children}
    </button>
  );
}

/** 3D tilt-on-hover card with a moving light sheen. */
export function Tilt({ children, className = "", max = 8, style }: { children: ReactNode; className?: string; max?: number; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const isTouch = useStore((s) => s.isTouch);
  const reduced = useStore((s) => s.reducedMotion);
  const onMove = (e: React.MouseEvent) => {
    if (isTouch || reduced || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty("--mx", `${px * 100}%`);
    ref.current.style.setProperty("--my", `${py * 100}%`);
    gsap.to(ref.current, { rotateY: (px - 0.5) * max * 2, rotateX: -(py - 0.5) * max * 2, duration: 0.5, ease: "power2.out", transformPerspective: 900 });
  };
  const onLeave = () => {
    if (ref.current) gsap.to(ref.current, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "power3.out" });
  };
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={`relative [transform-style:preserve-3d] ${className}`} style={style}>
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 [div:hover>&]:opacity-100"
        style={{ background: "radial-gradient(500px circle at var(--mx, 50%) var(--my, 50%), rgba(178,107,255,0.14), transparent 45%)" }}
      />
    </div>
  );
}

export function SectionHeading({ index, kicker, title, className = "" }: { index: string; kicker: string; title: string; className?: string }) {
  return (
    <div className={`mb-14 md:mb-20 ${className}`}>
      <Reveal className="mb-5 flex items-center gap-4 font-mono text-xs tracking-[0.35em] text-muted">
        <span data-reveal className="text-violet-2">
          {index}
        </span>
        <span data-reveal className="h-px w-12 bg-gradient-to-r from-violet-2 to-transparent" />
        <span data-reveal>{kicker.toUpperCase()}</span>
      </Reveal>
      <SplitChars as="h2" text={title} className="font-display text-[clamp(2.1rem,6vw,5rem)] font-semibold leading-[0.98] tracking-tight text-fg" />
    </div>
  );
}
