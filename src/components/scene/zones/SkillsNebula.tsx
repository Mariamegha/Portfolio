"use client";

import { Html } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { skillGroups } from "@/data/portfolio";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { Beam, ZoneShell, useGlow, useZoneHot } from "./ZoneShell";

type Node = { name: string; group: string; color: THREE.Color; ring: number; offset: number; radius: number; tilt: THREE.Euler; speed: number };

const dummy = new THREE.Object3D();
const v = new THREE.Vector3();

function Nebula() {
  const hot = useZoneHot();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const crystal = useRef<THREE.Mesh>(null);
  const glow = useGlow(hot, 1.6, 3.2);
  const [hovered, setHovered] = useState<number | null>(null);
  const tipPos = useRef<THREE.Group>(null);
  const phase = useStore((s) => s.phase);
  const anyActive = useStore((s) => s.activeZone !== null);

  const nodes = useMemo<Node[]>(() => {
    const out: Node[] = [];
    skillGroups.forEach((g, gi) => {
      g.items.forEach((name, i) => {
        out.push({
          name,
          group: g.label,
          color: new THREE.Color(g.color),
          ring: gi,
          offset: (i / g.items.length) * Math.PI * 2,
          radius: 1.5 + gi * 0.55,
          tilt: new THREE.Euler(0.35 + gi * 0.42, gi * 1.1, gi * 0.3),
          speed: (0.22 - gi * 0.025) * (gi % 2 ? -1 : 1),
        });
      });
    });
    return out;
  }, []);

  useLayoutEffect(() => {
    nodes.forEach((n, i) => mesh.current?.setColorAt(i, n.color));
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [nodes]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const m = mesh.current;
    if (!m) return;
    nodes.forEach((n, i) => {
      const a = n.offset + t * n.speed;
      v.set(Math.cos(a) * n.radius, 0, Math.sin(a) * n.radius).applyEuler(n.tilt);
      v.y += 3.4;
      dummy.position.copy(v);
      dummy.rotation.set(t * 0.6 + i, t * 0.4 + i, 0);
      const s = hovered === i ? 2.1 : hot ? 1.15 : 1;
      dummy.scale.setScalar(0.17 * s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (hovered === i && tipPos.current) tipPos.current.position.copy(v);
    });
    m.instanceMatrix.needsUpdate = true;
    if (crystal.current) {
      crystal.current.rotation.y += dt * 0.5;
      crystal.current.rotation.z = Math.sin(t * 0.7) * 0.2;
    }
  });

  const interactive = phase === "world" && !anyActive;
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive || e.instanceId === undefined) return;
    if (hovered !== e.instanceId) {
      setHovered(e.instanceId);
      setCursor("explore", nodes[e.instanceId].name);
      sfx.hover();
    }
  };

  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, nodes.length]} onPointerMove={onMove} onPointerOut={() => setHovered(null)} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} roughness={0.3} metalness={0.2} flatShading />
      </instancedMesh>
      {/* orbit guides */}
      {skillGroups.map((g, gi) => (
        <mesh key={g.id} position-y={3.4} rotation={[0.35 + gi * 0.42 + Math.PI / 2, gi * 1.1, gi * 0.3]} raycast={() => null}>
          <torusGeometry args={[1.5 + gi * 0.55, 0.008, 4, 120]} />
          <meshBasicMaterial color={g.color} transparent opacity={0.28} toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={crystal} position-y={3.4}>
        <octahedronGeometry args={[0.75, 0]} />
        <meshStandardMaterial ref={glow} color="#e9f9ff" emissive="#4cc9f0" emissiveIntensity={1.6} flatShading />
      </mesh>
      <group ref={tipPos}>
        {hovered !== null && interactive && (
          <Html center distanceFactor={10} position={[0, 0.55, 0]} style={{ pointerEvents: "none" }}>
            <div
              className="whitespace-nowrap rounded-md border bg-black/75 px-2.5 py-1 text-center backdrop-blur"
              style={{ borderColor: `#${nodes[hovered].color.getHexString()}` }}
            >
              <div className="font-display text-[12px] font-semibold text-white">{nodes[hovered].name}</div>
              <div className="font-mono text-[9px] tracking-widest" style={{ color: `#${nodes[hovered].color.getHexString()}` }}>
                {nodes[hovered].group.toUpperCase()}
              </div>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

export default function SkillsNebula() {
  return (
    <ZoneShell id="skills" labelY={7.6}>
      <mesh position-y={0.12}>
        <cylinderGeometry args={[3.4, 3.7, 0.24, 48]} />
        <meshStandardMaterial color="#0f0d1b" metalness={0.6} roughness={0.4} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position-y={0.6 + i * 0.35} rotation-y={i * 0.5} raycast={() => null}>
          <cylinderGeometry args={[1.4 - i * 0.35, 1.6 - i * 0.35, 0.3, 6]} />
          <meshStandardMaterial color="#17132a" metalness={0.7} roughness={0.3} emissive="#4cc9f0" emissiveIntensity={0.08 + i * 0.05} />
        </mesh>
      ))}
      <Beam color="#4cc9f0" height={9} radius={0.6} position={[0, 1.4, 0]} opacity={0.07} />
      <Nebula />
    </ZoneShell>
  );
}
