"use client";

import { useEffect, useRef, useState } from "react";
import { type CursorMode, onCursor } from "@/lib/cursor";

/** Dot + lagging ring cursor; reacts to links, buttons and 3D objects. Fine pointers only. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<CursorMode>("default");
  const [label, setLabel] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return;
    setEnabled(true);
    document.documentElement.classList.add("has-custom-cursor");
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ringPos = { ...pos };
    let raf = 0;
    const move = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      setVisible(true);
    };
    const leave = () => setVisible(false);
    const over = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("canvas")) return; // 3D objects drive the cursor themselves
      const interactive = t.closest("a, button, [role=tab], label, summary, [data-cursor]");
      const typing = t.closest("input, textarea");
      if (typing) setMode("text");
      else if (interactive) setMode("hover");
      else setMode("default");
      setLabel(null);
    };
    const loop = () => {
      ringPos.x += (pos.x - ringPos.x) * 0.18;
      ringPos.y += (pos.y - ringPos.y) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("mouseover", over);
    document.addEventListener("mouseleave", leave);
    const off = onCursor((m, l) => {
      setMode(m);
      setLabel(l);
    });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mouseleave", leave);
      document.documentElement.classList.remove("has-custom-cursor");
      off();
    };
  }, []);

  if (!enabled) return null;
  const size = mode === "explore" ? 84 : mode === "hover" ? 54 : mode === "drag" ? 46 : mode === "text" ? 6 : 34;
  return (
    <div className="pointer-events-none fixed inset-0 z-[100]" style={{ opacity: visible ? 1 : 0, transition: "opacity .3s" }} aria-hidden>
      <div ref={ring} className="absolute left-0 top-0">
        <div
          className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-[width,height,background,border-color] duration-300 ease-out"
          style={{
            width: size,
            height: size,
            borderColor: mode === "explore" ? "#b26bff" : "rgba(255,255,255,0.45)",
            background: mode === "explore" ? "rgba(157,92,255,0.18)" : mode === "hover" ? "rgba(255,255,255,0.08)" : "transparent",
            backdropFilter: mode === "explore" ? "blur(2px)" : undefined,
          }}
        >
          {(mode === "explore" || (mode === "hover" && label)) && (
            <span className="font-mono text-[9px] font-semibold tracking-[0.15em] text-white">{(label ?? "EXPLORE").toUpperCase().slice(0, 14)}</span>
          )}
          {mode === "drag" && <span className="font-mono text-[9px] tracking-widest text-white">◂ ▸</span>}
        </div>
      </div>
      <div ref={dot} className="absolute left-0 top-0">
        <div className="h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white mix-blend-difference" />
      </div>
    </div>
  );
}
