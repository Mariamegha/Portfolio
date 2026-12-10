"use client";

import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle, LayoutGrid, Map as MapIcon, Menu, X } from "lucide-react";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { type ZoneId, profile, zones } from "@/data/portfolio";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { ISLAND_RADIUS, ZONES, ZONE_BY_ID } from "../scene/layout";
import { input, player } from "../scene/rig";
import { openZoneFromWorld } from "../scene/zones/ZoneShell";
import SoundToggle from "./SoundToggle";
import TouchControls from "./TouchControls";

const ZONE_META = Object.fromEntries(zones.map((z) => [z.id, z])) as Record<ZoneId, (typeof zones)[number]>;

function travelTo(id: ZoneId) {
  const z = ZONE_BY_ID[id];
  const len = Math.hypot(z.position[0], z.position[2]);
  input.target = new THREE.Vector3(z.position[0] - (z.position[0] / len) * (z.radius + 2.2), 0, z.position[2] - (z.position[2] / len) * (z.radius + 2.2));
  input.arriveZone = id;
  sfx.click();
}

function Minimap() {
  const rot = useRef<SVGGElement>(null);
  const me = useRef<SVGGElement>(null);
  const S = 70 / ISLAND_RADIUS;
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (rot.current) rot.current.setAttribute("transform", `rotate(${THREE.MathUtils.radToDeg(input.yaw)})`);
      if (me.current) me.current.setAttribute("transform", `translate(${player.position.x * S} ${player.position.z * S}) rotate(${-THREE.MathUtils.radToDeg(player.heading) + 180})`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [S]);
  return (
    <div className="glass pointer-events-auto rounded-full p-1.5">
      <svg viewBox="-80 -80 160 160" className="h-32 w-32 md:h-40 md:w-40" role="group" aria-label="Minimap: click a zone to travel there">
        <circle r="76" fill="rgba(5,5,10,0.5)" />
        <g ref={rot}>
          <circle r={ISLAND_RADIUS * S} fill="none" stroke="rgba(185,139,255,0.5)" />
          <circle r={5.6 * S} fill="none" stroke="rgba(185,139,255,0.35)" />
          {ZONES.map((z) => (
            <g
              key={z.id}
              transform={`translate(${z.position[0] * S} ${z.position[2] * S})`}
              className="cursor-pointer"
              onClick={() => travelTo(z.id)}
              onMouseEnter={() => setCursor("hover", ZONE_META[z.id].label)}
              onMouseLeave={() => setCursor("default")}
            >
              <line x1={0} y1={0} x2={(-z.position[0] * S) * 0.62} y2={(-z.position[2] * S) * 0.62} stroke={ZONE_META[z.id].color} strokeOpacity="0.25" />
              <circle r="9" fill="transparent" />
              <circle r="4.5" fill={ZONE_META[z.id].color}>
                <title>{ZONE_META[z.id].place}</title>
              </circle>
            </g>
          ))}
          <g ref={me}>
            <path d="M0 -6 L4.5 5 L0 2.5 L-4.5 5 Z" fill="#fff" />
          </g>
        </g>
      </svg>
    </div>
  );
}

export function HelpCard({ onClose, touch }: { onClose: () => void; touch: boolean }) {
  const rows = touch
    ? [
        ["JOYSTICK", "Move"],
        ["DRAG", "Look around"],
        ["TAP", "Move / explore"],
        ["PULSE", "Shockwave"],
      ]
    : [
        ["W A S D", "Move"],
        ["MOUSE", "Drag to look · scroll to zoom"],
        ["CLICK", "Explore / move there"],
        ["E", "Enter nearby zone"],
        ["SPACE", "Energy pulse"],
        ["ESC", "Close panel"],
      ];
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: 20, filter: "blur(6px)" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="glass pointer-events-auto w-[min(420px,92vw)] rounded-3xl p-6"
      role="dialog"
      aria-label="How to explore"
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="font-mono text-[10px] tracking-[0.35em] text-violet-2">HOW TO EXPLORE</div>
          <div className="mt-1 font-display text-lg font-semibold">Welcome to the universe</div>
        </div>
        <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:border-white/30" aria-label="Close instructions">
          <X size={15} />
        </button>
      </div>
      <dl className="mt-5 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="flex gap-1">
              {k.split(" ").map((x) => (
                <span key={x} className="kbd">
                  {x}
                </span>
              ))}
            </dt>
            <dd className="text-sm text-fg/80">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-xs text-muted">Prefer reading? Open the menu or switch to the classic portfolio anytime.</p>
      <button type="button" onClick={onClose} className="mt-4 w-full rounded-full bg-white py-2.5 text-sm font-semibold text-ink hover:bg-white/90">
        Start exploring
      </button>
    </motion.div>
  );
}

export function ZoneMenu({ onClassic }: { onClassic: () => void }) {
  const open = useStore((s) => s.menuOpen);
  const setMenu = useStore((s) => s.setMenu);
  return (
    <AnimatePresence>
      {open && (
        <motion.nav
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-6 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          aria-label="Zones"
          onClick={() => setMenu(false)}
        >
          <motion.div
            className="w-full max-w-3xl"
            initial={{ y: 30 }}
            animate={{ y: 0 }}
            exit={{ y: 20 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <div className="font-mono text-xs tracking-[0.35em] text-muted">TELEPORT TO</div>
              <button type="button" onClick={() => setMenu(false)} className="grid h-11 w-11 place-items-center rounded-full border border-line hover:border-white/30" aria-label="Close menu">
                <X size={18} />
              </button>
            </div>
            <ul className="divide-y divide-white/5 border-y border-white/5">
              {zones.map((z, i) => (
                <motion.li key={z.id} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i + 0.1, duration: 0.5 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      openZoneFromWorld(z.id);
                    }}
                    className="group flex w-full items-center gap-5 py-4 text-left md:py-5"
                  >
                    <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-display text-2xl font-semibold text-fg/80 transition-all duration-300 group-hover:translate-x-2 group-hover:text-white md:text-4xl">
                      {z.place}
                    </span>
                    <span className="ml-auto hidden text-sm text-muted sm:block">{z.blurb}</span>
                    <span className="h-2.5 w-2.5 rounded-full transition-transform group-hover:scale-150" style={{ background: z.color, boxShadow: `0 0 14px ${z.color}` }} />
                  </button>
                </motion.li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setMenu(false);
                onClassic();
              }}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm hover:border-white/30"
            >
              <LayoutGrid size={16} /> Switch to the classic portfolio
            </button>
          </motion.div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

export default function Hud({ onClassic }: { onClassic: () => void }) {
  const near = useStore((s) => s.nearZone);
  const active = useStore((s) => s.activeZone);
  const showHelp = useStore((s) => s.showHelp);
  const setHelp = useStore((s) => s.setHelp);
  const setMenu = useStore((s) => s.setMenu);
  const menuOpen = useStore((s) => s.menuOpen);
  const isTouch = useStore((s) => s.isTouch);

  // World hotkeys.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const s = useStore.getState();
      if (s.phase !== "world") return;
      const k = e.key.toLowerCase();
      if ((k === "e" || k === "enter") && s.nearZone && !s.activeZone && !s.menuOpen) {
        openZoneFromWorld(s.nearZone);
      } else if (k === "m" && !s.activeZone) {
        s.setMenu(!s.menuOpen);
      } else if (k === "h" || k === "?") {
        s.setHelp(!s.showHelp);
      } else if (k === "escape") {
        if (s.menuOpen) s.setMenu(false);
        else if (s.showHelp) s.setHelp(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <motion.div className="pointer-events-none fixed inset-0 z-30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
      {/* Top bar */}
      <div className="flex items-start justify-between p-4 md:p-6">
        <div className="pointer-events-auto flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full border border-violet-2/50 font-display text-xs font-bold shadow-[0_0_20px_-4px_#9d5cff]">MM</div>
          <div className="hidden sm:block">
            <div className="font-display text-sm font-semibold">{profile.name}</div>
            <div className="font-mono text-[10px] tracking-[0.25em] text-muted">{profile.universe.toUpperCase()}</div>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <SoundToggle />
          <button type="button" onClick={() => setHelp(!showHelp)} className="glass hidden h-11 w-11 place-items-center rounded-full hover:border-white/30 sm:grid" aria-label="Show controls">
            <HelpCircle size={17} />
          </button>
          <button type="button" onClick={onClassic} className="glass hidden h-11 items-center gap-2 rounded-full px-4 text-sm hover:border-white/30 md:inline-flex">
            <LayoutGrid size={15} /> Classic view
          </button>
          <button type="button" onClick={() => setMenu(!menuOpen)} className="glass inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm hover:border-white/30" aria-label="Open zone menu">
            <Menu size={16} /> <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Minimap */}
      {!active && (
        <div className={`absolute ${isTouch ? "right-4 top-20" : "bottom-6 left-6"}`}>
          <Minimap />
          {!isTouch && (
            <div className="mt-2 flex items-center justify-center gap-1.5 font-mono text-[10px] tracking-widest text-muted">
              <MapIcon size={11} /> CLICK A ZONE TO TRAVEL
            </div>
          )}
        </div>
      )}

      {/* Proximity prompt */}
      <AnimatePresence>
        {near && !active && !menuOpen && (
          <motion.div
            key={near}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            className={`absolute left-1/2 -translate-x-1/2 ${isTouch ? "bottom-44" : "bottom-10"}`}
          >
            <button
              type="button"
              onClick={() => openZoneFromWorld(near)}
              className="glass pointer-events-auto flex items-center gap-3 rounded-full py-2 pl-2 pr-5"
              style={{ borderColor: ZONE_META[near].color, boxShadow: `0 0 40px -8px ${ZONE_META[near].color}` }}
            >
              <span className="kbd">{isTouch ? "TAP" : "E"}</span>
              <span className="text-sm">
                Enter <strong className="font-semibold">{ZONE_META[near].place}</strong>
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instructions */}
      <AnimatePresence>
        {showHelp && !active && !menuOpen && (
          <div className={`absolute left-1/2 -translate-x-1/2 ${isTouch ? "top-24" : "bottom-10"}`}>
            <HelpCard onClose={() => setHelp(false)} touch={isTouch} />
          </div>
        )}
      </AnimatePresence>

      {isTouch && !active && !menuOpen && <TouchControls />}
      <ZoneMenu onClassic={onClassic} />
    </motion.div>
  );
}
