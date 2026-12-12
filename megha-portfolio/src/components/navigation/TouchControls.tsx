"use client";

import { Zap } from "lucide-react";
import { useRef, useState } from "react";
import { input } from "../scene/rig";

/** Virtual joystick + pulse button for touch devices. */
export default function TouchControls() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 48;

  const update = (cx: number, cy: number) => {
    const r = base.current!.getBoundingClientRect();
    let dx = cx - (r.left + r.width / 2);
    let dy = cy - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > R) {
      dx = (dx / len) * R;
      dy = (dy / len) * R;
    }
    setKnob({ x: dx, y: dy });
    input.joy.set(dx / R, -dy / R);
  };
  const end = () => {
    id.current = null;
    setKnob({ x: 0, y: 0 });
    input.joy.set(0, 0);
  };

  return (
    <>
      <div
        ref={base}
        className="glass pointer-events-auto absolute bottom-10 left-8 h-32 w-32 touch-none rounded-full"
        onPointerDown={(e) => {
          id.current = e.pointerId;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          update(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => id.current === e.pointerId && update(e.clientX, e.clientY)}
        onPointerUp={end}
        onPointerCancel={end}
        aria-label="Movement joystick"
        role="application"
      >
        <div className="absolute inset-3 rounded-full border border-white/10" />
        <div
          className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-gradient-to-br from-violet-2 to-violet shadow-[0_0_30px_-4px_#9d5cff]"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>
      <button
        type="button"
        className="glass pointer-events-auto absolute bottom-14 right-8 grid h-20 w-20 place-items-center rounded-full active:scale-95"
        onPointerDown={() => (input.pulse = true)}
        aria-label="Energy pulse"
      >
        <Zap size={24} className="text-neon" />
        <span className="absolute -bottom-6 font-mono text-[9px] tracking-widest text-muted">PULSE</span>
      </button>
    </>
  );
}
