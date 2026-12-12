"use client";

import { Html } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { createContext, type ReactNode, useContext, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { type ZoneId, zones } from "@/data/portfolio";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { ZONE_BY_ID, faceCentre } from "../layout";
import { input } from "../rig";

const HotContext = createContext(false);
/** True while the zone is hovered, nearby or open – zones use it to light up. */
export const useZoneHot = () => useContext(HotContext);

/** Smoothly animates a material's emissiveIntensity between base and hot values. */
export function useGlow(hot: boolean, base: number, boost: number) {
  const ref = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const target = hot ? boost : base;
    ref.current.emissiveIntensity += (target - ref.current.emissiveIntensity) * (1 - Math.exp(-dt * 6));
  });
  return ref;
}

export function openZoneFromWorld(id: ZoneId, project: string | null = null) {
  const s = useStore.getState();
  if (s.phase !== "world") return;
  const z = ZONE_BY_ID[id];
  const len = Math.hypot(z.position[0], z.position[2]);
  // Glide the probe to the zone's doorstep while the camera flies in.
  input.target = new THREE.Vector3(
    z.position[0] - (z.position[0] / len) * (z.radius + 2.2),
    0,
    z.position[2] - (z.position[2] / len) * (z.radius + 2.2),
  );
  input.arriveZone = null;
  s.openZone(id, project);
  if (s.showHelp) s.setHelp(false);
  if (id === "contact") sfx.portal();
  else sfx.open();
}

/** Clickable, hoverable wrapper shared by every zone landmark. */
export function ZoneShell({ id, labelY, children }: { id: ZoneId; labelY: number; children: ReactNode }) {
  const layout = ZONE_BY_ID[id];
  const meta = useMemo(() => zones.find((z) => z.id === id)!, [id]);
  const [hovered, setHovered] = useState(false);
  const phase = useStore((s) => s.phase);
  const near = useStore((s) => s.nearZone === id);
  const active = useStore((s) => s.activeZone === id);
  const anyActive = useStore((s) => s.activeZone !== null);
  const down = useRef({ x: 0, y: 0 });
  const interactive = phase === "world" && !anyActive;
  const hot = (interactive && (hovered || near)) || active;

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!interactive) return;
    setHovered(true);
    setCursor("explore", meta.label);
    sfx.hover();
  };
  const onOut = () => {
    setHovered(false);
    if (!input.dragging) setCursor("default");
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!interactive) return;
    if (Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 6) return;
    setHovered(false);
    setCursor("default");
    // Children may set a more specific target (e.g. a single project screen).
    const project = (e.object.userData?.project as string | undefined) ?? null;
    openZoneFromWorld(id, project);
  };

  return (
    <group position={layout.position} rotation-y={faceCentre(layout.position)}>
      <group
        onPointerOver={onOver}
        onPointerOut={onOut}
        onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
        onClick={onClick}
      >
        <HotContext.Provider value={hot}>{children}</HotContext.Provider>
      </group>
      <ZonePad color={meta.color} radius={layout.radius + 0.9} hot={hot} />
      {phase === "world" && !anyActive && (
        <Html position={[0, labelY, 0]} center distanceFactor={13} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div
            className="select-none whitespace-nowrap rounded-full border px-4 py-2 text-center transition-[border-color,background-color,box-shadow] duration-300"
            style={{
              borderColor: hot ? meta.color : "rgba(255,255,255,0.14)",
              background: hot ? "rgba(12,9,22,0.88)" : "rgba(12,9,22,0.72)",
              boxShadow: hot ? `0 0 28px ${meta.color}66` : "none",
              transform: `scale(${hot ? 1.08 : 1})`,
            }}
          >
            <div className="font-display text-[13px] font-semibold tracking-[0.14em] text-white">{meta.place.toUpperCase()}</div>
            <div className="font-mono text-[10px] tracking-[0.2em]" style={{ color: meta.color }}>
              {near ? "PRESS E TO ENTER" : meta.blurb.toUpperCase()}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function ZonePad({ color, radius, hot }: { color: string; radius: number; hot: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state, dt) => {
    if (ring.current) ring.current.rotation.z += dt * 0.15;
    if (mat.current) {
      const target = hot ? 0.95 : 0.45 + Math.sin(state.clock.elapsedTime * 1.5) * 0.08;
      mat.current.opacity += (target - mat.current.opacity) * (1 - Math.exp(-dt * 6));
    }
  });
  return (
    <group position-y={0.03}>
      <mesh rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[radius, radius + 0.08, 96]} />
        <meshBasicMaterial ref={mat} color={color} transparent opacity={0.5} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[radius + 0.3, radius + 0.36, 48, 1, 0, Math.PI * 1.4]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Additive light beam used by several zones. */
export function Beam({ color, height, radius = 0.35, opacity = 0.16, position = [0, 0, 0] as [number, number, number] }: {
  color: string;
  height: number;
  radius?: number;
  opacity?: number;
  position?: [number, number, number];
}) {
  return (
    <mesh position={[position[0], position[1] + height / 2, position[2]]} raycast={() => null}>
      <cylinderGeometry args={[radius * 0.3, radius, height, 16, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Resolve the display font family for canvas textures. */
export function canvasFont(weight: number, size: number, which: "display" | "mono" | "sans" = "display") {
  const varName = which === "display" ? "--font-unbounded" : which === "mono" ? "--font-jetbrains" : "--font-manrope";
  const fam = typeof document !== "undefined" ? getComputedStyle(document.documentElement).getPropertyValue(varName).trim() : "";
  return `${weight} ${size}px ${fam || "sans-serif"}`;
}
