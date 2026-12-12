"use client";

import { Edges } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { ISLAND_RADIUS, ZONES, seeded } from "./layout";
import { pulseState } from "./Player";
import { player } from "./rig";

type Block = { p: THREE.Vector3; v: THREE.Vector3; spin: THREE.Vector3; size: number; color: string };

const COLORS = ["#b26bff", "#4cc9f0", "#ff5fa2", "#36e2c4", "#ffd166"];

function spawnPoint(rnd: () => number, out: THREE.Vector3) {
  for (let tries = 0; tries < 40; tries++) {
    const a = rnd() * Math.PI * 2;
    const r = 8 + rnd() * 26;
    out.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    if (ZONES.every((z) => Math.hypot(out.x - z.position[0], out.z - z.position[2]) > z.radius + 2)) return out;
  }
  return out.set(10, 0, 10);
}

/** Loose "bits" scattered on the island: bump into them or pulse (space) to send them flying. */
export default function DataBlocks() {
  const quality = useStore((s) => s.quality);
  const count = quality === "high" ? 16 : 9;
  const rnd = useMemo(() => seeded(77), []);
  const blocks = useMemo<Block[]>(
    () =>
      Array.from({ length: count }, (_, i) => {
        const size = 0.45 + rnd() * 0.45;
        const p = spawnPoint(rnd, new THREE.Vector3());
        p.y = size / 2;
        return { p, v: new THREE.Vector3(), spin: new THREE.Vector3(), size, color: COLORS[i % COLORS.length] };
      }),
    [count, rnd],
  );
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const handledPulse = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const freshPulse = pulseState.id !== handledPulse.current && t - pulseState.time < 0.1;
    if (freshPulse) handledPulse.current = pulseState.id;

    blocks.forEach((b, i) => {
      const half = b.size / 2;
      const r = Math.hypot(b.p.x, b.p.z);
      const onIsland = r < ISLAND_RADIUS;
      const grounded = onIsland && b.p.y <= half + 0.001;

      // Player bump.
      tmp.set(b.p.x - player.position.x, 0, b.p.z - player.position.z);
      const d = tmp.length();
      const reach = 0.9 + half;
      if (d < reach && d > 0.001) {
        tmp.divideScalar(d);
        const push = Math.max(player.velocity.length(), 3) * 1.15;
        b.v.x = tmp.x * push + player.velocity.x * 0.4;
        b.v.z = tmp.z * push + player.velocity.z * 0.4;
        b.v.y = Math.max(b.v.y, 2 + push * 0.25);
        b.spin.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        b.p.x = player.position.x + tmp.x * reach;
        b.p.z = player.position.z + tmp.z * reach;
      }
      // Shockwave.
      if (freshPulse) {
        tmp.set(b.p.x - pulseState.origin.x, 0, b.p.z - pulseState.origin.z);
        const pd = tmp.length();
        if (pd < 9) {
          const f = (1 - pd / 9) * 16;
          tmp.normalize();
          b.v.x += tmp.x * f;
          b.v.z += tmp.z * f;
          b.v.y += 5 + f * 0.5;
          b.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
        }
      }

      b.v.y -= 22 * dt;
      b.p.addScaledVector(b.v, dt);

      if (onIsland && b.p.y < half) {
        b.p.y = half;
        b.v.y = b.v.y < -2 ? -b.v.y * 0.35 : 0;
      }
      if (grounded) {
        const f = Math.exp(-dt * 3.2);
        b.v.x *= f;
        b.v.z *= f;
        b.spin.multiplyScalar(Math.exp(-dt * 4));
      }
      for (const z of ZONES) {
        tmp.set(b.p.x - z.position[0], 0, b.p.z - z.position[2]);
        const zd = tmp.length();
        const min = z.radius + half;
        if (zd < min && zd > 0.001 && b.p.y < 6) {
          tmp.divideScalar(zd);
          b.p.x = z.position[0] + tmp.x * min;
          b.p.z = z.position[2] + tmp.z * min;
          const vn = b.v.x * tmp.x + b.v.z * tmp.z;
          if (vn < 0) {
            b.v.x -= tmp.x * vn * 1.6;
            b.v.z -= tmp.z * vn * 1.6;
          }
        }
      }
      {
        const sd = Math.hypot(b.p.x, b.p.z);
        const min = 2.6 + half;
        if (sd < min && sd > 0.001 && b.p.y < 1.5) {
          b.p.x *= min / sd;
          b.p.z *= min / sd;
          b.v.x *= -0.5;
          b.v.z *= -0.5;
        }
      }
      // Fell off the island → rain back from the sky.
      if (b.p.y < -40) {
        spawnPoint(Math.random, b.p);
        b.p.y = 18 + Math.random() * 6;
        b.v.set(0, 0, 0);
      }

      const m = refs.current[i];
      if (m) {
        m.position.copy(b.p);
        m.rotation.x += b.spin.x * dt;
        m.rotation.y += b.spin.y * dt + (grounded ? 0 : 0);
        m.rotation.z += b.spin.z * dt;
        if (grounded && b.spin.lengthSq() < 0.5) {
          // Settle flat on the ground.
          m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, Math.round(m.rotation.x / (Math.PI / 2)) * (Math.PI / 2), 1 - Math.exp(-dt * 6));
          m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, Math.round(m.rotation.z / (Math.PI / 2)) * (Math.PI / 2), 1 - Math.exp(-dt * 6));
        }
      }
    });
  });

  return (
    <group>
      {blocks.map((b, i) => (
        <mesh key={i} ref={(m) => void (refs.current[i] = m)} position={b.p} raycast={() => null}>
          <boxGeometry args={[b.size, b.size, b.size]} />
          <meshStandardMaterial color="#120e1f" metalness={0.6} roughness={0.35} emissive={b.color} emissiveIntensity={0.12} />
          <Edges color={b.color} threshold={15} />
        </mesh>
      ))}
    </group>
  );
}
