"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { type Achievement, achievements, certifications } from "@/data/portfolio";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { Beam, ZoneShell, useZoneHot } from "./ZoneShell";

const cupProfile = [
  [0, 0],
  [0.42, 0],
  [0.42, 0.08],
  [0.14, 0.16],
  [0.1, 0.5],
  [0.16, 0.62],
  [0.46, 0.78],
  [0.56, 1.25],
  [0.5, 1.25],
  [0.42, 0.85],
  [0, 0.78],
].map(([x, y]) => new THREE.Vector2(x, y));

function Trophy({ a, x, z, h }: { a: Achievement; x: number; z: number; h: number }) {
  const hot = useZoneHot();
  const [hover, setHover] = useState(false);
  const cup = useRef<THREE.Group>(null);
  const phase = useStore((s) => s.phase);
  const anyActive = useStore((s) => s.activeZone !== null);
  const geo = useMemo(() => new THREE.LatheGeometry(cupProfile, 40), []);
  const gold = a.rank <= 2;
  const color = gold ? "#ffd166" : "#cfd8ff";

  useFrame((state) => {
    if (!cup.current) return;
    cup.current.rotation.y = state.clock.elapsedTime * (hover ? 1.6 : 0.5) + x;
    cup.current.position.y = h + 0.25 + Math.sin(state.clock.elapsedTime * 1.4 + x) * 0.06;
  });

  return (
    <group position={[x, 0, z]}>
      <mesh position-y={h / 2}>
        <cylinderGeometry args={[0.55, 0.65, h, 6]} />
        <meshStandardMaterial color="#141022" metalness={0.8} roughness={0.25} emissive={color} emissiveIntensity={hot ? 0.12 : 0.04} />
      </mesh>
      <group
        ref={cup}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (phase !== "world" || anyActive) return;
          setHover(true);
          setCursor("explore", a.event);
          sfx.hover();
        }}
        onPointerOut={() => setHover(false)}
      >
        <mesh geometry={geo}>
          <meshStandardMaterial color={color} metalness={1} roughness={0.22} emissive={color} emissiveIntensity={hover ? 0.9 : hot ? 0.45 : 0.25} side={THREE.DoubleSide} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.56, 0.98, 0]} rotation-z={s * 0.2}>
            <torusGeometry args={[0.17, 0.035, 8, 24, Math.PI * 1.2]} />
            <meshStandardMaterial color={color} metalness={1} roughness={0.2} emissive={color} emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>
      <Beam color={color} height={6} radius={0.45} position={[0, h, 0]} opacity={hover || hot ? 0.16 : 0.06} />
      {hover && phase === "world" && !anyActive && (
        <Html position={[0, h + 2.1, 0]} center distanceFactor={10} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded-md border border-[#ffd166]/50 bg-black/75 px-3 py-1.5 text-center backdrop-blur">
            <div className="font-display text-[12px] font-semibold text-white">{a.event}</div>
            <div className="font-mono text-[10px] tracking-wider text-[#ffd166]">
              {a.result.toUpperCase()} · {a.scale}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function CertBadges() {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = state.clock.elapsedTime * 0.3;
    group.current.children.forEach((c, i) => {
      c.rotation.y = state.clock.elapsedTime * 0.9 + i;
      c.position.y = 4.4 + Math.sin(state.clock.elapsedTime + i * 2) * 0.2;
    });
  });
  return (
    <group ref={group}>
      {certifications.map((c, i) => {
        const a = (i / certifications.length) * Math.PI * 2;
        return (
          <group key={c.id} position={[Math.cos(a) * 1.4, 4.4, Math.sin(a) * 1.4]}>
            <mesh rotation-x={Math.PI / 2} raycast={() => null}>
              <cylinderGeometry args={[0.36, 0.36, 0.08, 6]} />
              <meshStandardMaterial color="#1a1430" metalness={0.9} roughness={0.2} emissive={c.color} emissiveIntensity={0.9} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export default function AchievementArena() {
  const pillars = useRef<THREE.InstancedMesh>(null);
  const count = 18;
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      // Leave the front open as an entrance.
      const gap = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.5;
      d.position.set(Math.cos(a) * 4.1, gap ? -5 : 0.9, Math.sin(a) * 4.1);
      d.rotation.set(0, -a, 0);
      d.scale.set(1, gap ? 0.001 : 1, 1);
      d.updateMatrix();
      pillars.current?.setMatrixAt(i, d.matrix);
    }
    if (pillars.current) pillars.current.instanceMatrix.needsUpdate = true;
  }, []);

  const spots = [
    { x: -1.5, z: 0.9, h: 1.5 },
    { x: 1.5, z: 0.9, h: 1.2 },
    { x: -1.3, z: -1.4, h: 1.3 },
    { x: 1.3, z: -1.4, h: 1.0 },
  ];

  return (
    <ZoneShell id="achievements" labelY={8}>
      <mesh position-y={0.15}>
        <cylinderGeometry args={[4.5, 4.8, 0.3, 64]} />
        <meshStandardMaterial color="#120f1c" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position-y={0.31} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[3.3, 3.4, 64]} />
        <meshBasicMaterial color="#ffd166" toneMapped={false} transparent opacity={0.7} />
      </mesh>
      <instancedMesh ref={pillars} args={[undefined, undefined, count]} raycast={() => null}>
        <boxGeometry args={[0.35, 1.8, 0.35]} />
        <meshStandardMaterial color="#1a1528" metalness={0.8} roughness={0.3} emissive="#ffd166" emissiveIntensity={0.08} />
      </instancedMesh>
      {achievements.map((a, i) => (
        <Trophy key={a.id} a={a} {...spots[i]} />
      ))}
      <CertBadges />
    </ZoneShell>
  );
}
