"use client";

import { Trail } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { ZoneId } from "@/data/portfolio";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { ISLAND_RADIUS, PLAYER_RADIUS, ZONES } from "./layout";
import { input, player } from "./rig";
import { STATUE_RADIUS } from "./Statue";

export const pulseState = { time: -10, id: 0, origin: new THREE.Vector3() };

const tmp = new THREE.Vector3();
const dir = new THREE.Vector3();
const desired = new THREE.Vector3();

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.75)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** The visitor's avatar: a hovering energy probe. */
export default function Player() {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const sats = useRef<THREE.Group>(null);
  const wave = useRef<THREE.Mesh>(null);
  const shadow = useMemo(() => (typeof document === "undefined" ? null : shadowTexture()), []);
  const quality = useStore((s) => s.quality);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const s = useStore.getState();
    const controllable = s.phase === "world" && !s.activeZone && !s.menuOpen;

    // ── Input → desired direction (camera-relative) ──
    let fx = 0;
    let fz = 0;
    if (controllable) {
      const k = input.keys;
      if (k.has("w") || k.has("arrowup")) fz += 1;
      if (k.has("s") || k.has("arrowdown")) fz -= 1;
      if (k.has("d") || k.has("arrowright")) fx += 1;
      if (k.has("a") || k.has("arrowleft")) fx -= 1;
      fx += input.joy.x;
      fz += input.joy.y;
    }
    const sy = Math.sin(input.yaw);
    const cy = Math.cos(input.yaw);
    dir.set(-sy * fz + cy * fx, 0, -cy * fz - sy * fx);
    if (dir.lengthSq() > 1) dir.normalize();

    if (dir.lengthSq() > 0.001) {
      input.target = null;
      input.arriveZone = null;
      if (s.showHelp) s.setHelp(false);
    } else if (input.target && s.phase === "world") {
      tmp.subVectors(input.target, player.position).setY(0);
      const dist = tmp.length();
      if (dist < 0.5) {
        const arrive = input.arriveZone as ZoneId | null;
        input.target = null;
        input.arriveZone = null;
        if (arrive && !s.activeZone) {
          s.openZone(arrive);
          sfx.open();
        }
      } else dir.copy(tmp.normalize()).multiplyScalar(Math.min(1, dist / 2.5));
    }

    const boost = input.keys.has("shift") ? 1.7 : 1;
    desired.copy(dir).multiplyScalar(11 * boost);
    player.velocity.lerp(desired, 1 - Math.exp(-dt * 5));
    player.position.addScaledVector(player.velocity, dt);

    // ── Collisions with zone footprints and the island rim ──
    for (const z of ZONES) {
      tmp.set(player.position.x - z.position[0], 0, player.position.z - z.position[2]);
      const min = z.radius + PLAYER_RADIUS;
      const d = tmp.length();
      if (d < min && d > 0.0001) {
        tmp.divideScalar(d);
        player.position.x = z.position[0] + tmp.x * min;
        player.position.z = z.position[2] + tmp.z * min;
        const vn = player.velocity.dot(tmp);
        if (vn < 0) player.velocity.addScaledVector(tmp, -vn);
      }
    }
    // The statue's plinth.
    {
      const d = Math.hypot(player.position.x, player.position.z);
      const min = STATUE_RADIUS + PLAYER_RADIUS;
      if (d < min && d > 0.0001) {
        tmp.set(player.position.x / d, 0, player.position.z / d);
        player.position.x = tmp.x * min;
        player.position.z = tmp.z * min;
        const vn = player.velocity.dot(tmp);
        if (vn < 0) player.velocity.addScaledVector(tmp, -vn);
      }
    }
    const r = Math.hypot(player.position.x, player.position.z);
    const maxR = ISLAND_RADIUS - 1.4;
    if (r > maxR) {
      player.position.x *= maxR / r;
      player.position.z *= maxR / r;
      player.velocity.multiplyScalar(0.5);
    }

    // ── Proximity to zones ──
    if (s.phase === "world") {
      let near: ZoneId | null = null;
      let best = Infinity;
      for (const z of ZONES) {
        const d = Math.hypot(player.position.x - z.position[0], player.position.z - z.position[2]) - z.radius;
        if (d < 4.2 && d < best) {
          best = d;
          near = z.id;
        }
      }
      s.setNearZone(near);
    }

    // ── Pulse (space) ──
    if (input.pulse) {
      input.pulse = false;
      if (controllable) {
        pulseState.time = t;
        pulseState.id++;
        pulseState.origin.copy(player.position);
        sfx.pulse();
      }
    }

    // ── Visuals ──
    const speed = player.velocity.length();
    if (speed > 0.4) {
      const target = Math.atan2(player.velocity.x, player.velocity.z);
      let diff = target - player.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      player.heading += diff * (1 - Math.exp(-dt * 8));
    }
    if (root.current) {
      root.current.position.set(player.position.x, 0, player.position.z);
      // In the classic portfolio the statue is the hero; the probe steps aside.
      root.current.visible = s.phase !== "portfolio";
    }
    if (body.current) {
      body.current.position.y = 1.05 + Math.sin(t * 2.4) * 0.12;
      body.current.rotation.y = player.heading;
      const lean = Math.min(speed / 11, 1) * 0.35;
      body.current.rotation.x = THREE.MathUtils.lerp(body.current.rotation.x, lean, 1 - Math.exp(-dt * 6));
    }
    if (shell.current) {
      shell.current.rotation.x += dt * 0.6;
      shell.current.rotation.y += dt * (0.8 + speed * 0.2);
    }
    if (ring.current) ring.current.rotation.z += dt * (1.5 + speed * 0.4);
    if (sats.current) sats.current.rotation.y = t * 2.2;
    if (wave.current) {
      const age = t - pulseState.time;
      const m = wave.current.material as THREE.MeshBasicMaterial;
      if (age < 0.9) {
        wave.current.visible = true;
        wave.current.scale.setScalar(0.5 + age * 11);
        m.opacity = (1 - age / 0.9) * 0.8;
      } else wave.current.visible = false;
    }
  });

  return (
    <group ref={root} position={[0, 0, 9]}>
      {shadow && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.02} raycast={() => null}>
          <planeGeometry args={[2.4, 2.4]} />
          <meshBasicMaterial map={shadow} transparent depthWrite={false} />
        </mesh>
      )}
      <mesh ref={wave} rotation-x={-Math.PI / 2} position-y={0.05} visible={false} raycast={() => null}>
        <ringGeometry args={[0.9, 1, 64]} />
        <meshBasicMaterial color="#8fdcff" transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
      <group ref={body}>
        {quality === "high" ? (
          <Trail width={1.3} length={5} color="#9d5cff" attenuation={(w) => w * w} decay={1.2}>
            <mesh raycast={() => null}>
              <sphereGeometry args={[0.38, 32, 32]} />
              <meshStandardMaterial color="#ffffff" emissive="#b67dff" emissiveIntensity={4} toneMapped={false} />
            </mesh>
          </Trail>
        ) : (
          <mesh raycast={() => null}>
            <sphereGeometry args={[0.38, 24, 24]} />
            <meshStandardMaterial color="#ffffff" emissive="#b67dff" emissiveIntensity={3} toneMapped={false} />
          </mesh>
        )}
        <mesh ref={shell} raycast={() => null}>
          <icosahedronGeometry args={[0.66, 1]} />
          <meshBasicMaterial color="#b98bff" wireframe transparent opacity={0.35} />
        </mesh>
        <mesh ref={ring} rotation-x={Math.PI / 2} raycast={() => null}>
          <torusGeometry args={[0.95, 0.04, 8, 64]} />
          <meshBasicMaterial color="#6fd6ff" toneMapped={false} />
        </mesh>
        <group ref={sats}>
          <mesh position={[1.25, 0.15, 0]} raycast={() => null}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshBasicMaterial color="#ff7ab8" toneMapped={false} />
          </mesh>
          <mesh position={[-1.25, -0.15, 0]} raycast={() => null}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshBasicMaterial color="#8fdcff" toneMapped={false} />
          </mesh>
        </group>
        <pointLight color="#a374ff" intensity={14} distance={9} decay={2} />
      </group>
    </group>
  );
}
