"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { experience } from "@/data/portfolio";
import { useStore } from "@/lib/store";
import { seeded } from "../layout";
import { Beam, ZoneShell, useGlow, useZoneHot } from "./ZoneShell";

function windowTexture(seed: number) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 256);
  const rnd = seeded(seed);
  for (let y = 6; y < 256; y += 10) {
    for (let x = 4; x < 64; x += 8) {
      const on = rnd();
      if (on < 0.35) continue;
      const v = Math.floor(80 + on * 175);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x, y, 5, 4);
    }
  }
  // A bright accent band near the top.
  g.fillStyle = "#fff";
  g.fillRect(0, 10, 64, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}

function Tower({ x, z, w, h, color, seed, label, sub }: { x: number; z: number; w: number; h: number; color: string; seed: number; label: string; sub: string }) {
  const hot = useZoneHot();
  const tex = useMemo(() => windowTexture(seed), [seed]);
  const glow = useGlow(hot, 1.1, 2.4);
  const phase = useStore((s) => s.phase);
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={h / 2 + 0.3}>
        <boxGeometry args={[w, h, w]} />
        <meshStandardMaterial ref={glow} color="#0d0b16" metalness={0.85} roughness={0.28} emissive={color} emissiveMap={tex} emissiveIntensity={1.1} />
      </mesh>
      {/* Crown */}
      <mesh position-y={h + 0.55}>
        <boxGeometry args={[w * 0.7, 0.5, w * 0.7]} />
        <meshStandardMaterial color="#141022" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position-y={h + 1.3}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <Beam color={color} height={14} radius={0.3} position={[0, h + 1.3, 0]} opacity={hot ? 0.22 : 0.1} />
      {phase === "world" && hot && (
        <Html position={[0, h + 2.2, 0]} center distanceFactor={12} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded-md border border-white/10 bg-black/60 px-2.5 py-1 text-center backdrop-blur">
            <div className="font-display text-[11px] font-semibold tracking-widest text-white">{label}</div>
            <div className="font-mono text-[9px] tracking-widest" style={{ color }}>
              {sub}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

export default function ExperienceTowers() {
  const orbit = useRef<THREE.Group>(null);
  const zoho = experience.find((e) => e.id === "zoho")!;
  const amazon = experience.find((e) => e.id === "amazon")!;

  useFrame((state) => {
    if (orbit.current) {
      orbit.current.rotation.y = state.clock.elapsedTime * 0.35;
    }
  });

  return (
    <ZoneShell id="experience" labelY={13.5}>
      <mesh position-y={0.15}>
        <cylinderGeometry args={[4.4, 4.7, 0.3, 48]} />
        <meshStandardMaterial color="#110e1c" metalness={0.6} roughness={0.4} />
      </mesh>
      <Tower x={-1.7} z={0.4} w={2.1} h={7} color={zoho.accent} seed={11} label="ZOHO" sub={`${zoho.role.toUpperCase()} · ${zoho.start}`} />
      <Tower x={1.6} z={-0.5} w={2.4} h={10} color={amazon.accent} seed={23} label="AMAZON" sub={`SDE INTERN · ${amazon.start}`} />
      {/* Sky bridge: the journey from one internship to the next */}
      <mesh position={[0, 5.6, 0]} rotation-y={0.27}>
        <boxGeometry args={[1.6, 0.18, 0.5]} />
        <meshStandardMaterial color="#1a1530" emissive="#b98bff" emissiveIntensity={1.4} />
      </mesh>
      <group ref={orbit} position-y={4.5}>
        <mesh rotation-x={Math.PI / 2 - 0.12}>
          <torusGeometry args={[4.1, 0.025, 6, 160]} />
          <meshBasicMaterial color="#ffd8a8" transparent opacity={0.55} toneMapped={false} />
        </mesh>
        <mesh position={[4.1, 0, 0]}>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshBasicMaterial color={amazon.accent} toneMapped={false} />
        </mesh>
        <mesh position={[-4.1, 0, 0]}>
          <sphereGeometry args={[0.13, 16, 16]} />
          <meshBasicMaterial color={zoho.accent} toneMapped={false} />
        </mesh>
      </group>
    </ZoneShell>
  );
}
