"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { zones } from "@/data/portfolio";
import { useStore } from "@/lib/store";
import { ISLAND_RADIUS, ZONE_ANGLES, seeded } from "./layout";
import { input, player } from "./rig";

const groundVert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const groundFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPlayer;
  uniform float uAngles[7];
  uniform vec3 uColors[7];
  uniform vec3 uTarget;
  uniform float uHasTarget;
  varying vec3 vWorld;

  void main() {
    vec2 p = vWorld.xz;
    float r = length(p);
    vec3 col = vec3(0.006, 0.005, 0.011);

    // Fine technical grid that fades towards the rim.
    vec2 gp = p / 2.0;
    vec2 g = abs(fract(gp - 0.5) - 0.5) / fwidth(gp);
    float grid = 1.0 - min(min(g.x, g.y), 1.0);
    col += vec3(0.32, 0.2, 0.62) * grid * 0.05 * smoothstep(38.0, 8.0, r);

    // Energy paths from the plaza to each zone.
    for (int i = 0; i < 7; i++) {
      vec2 d = vec2(sin(uAngles[i]), -cos(uAngles[i]));
      float t = clamp(dot(p, d), 6.5, 16.5);
      float dist = length(p - d * t);
      float along = dot(p, d);
      float inside = step(6.5, along) * step(along, 16.5);
      float line = smoothstep(0.12, 0.0, abs(dist - 0.55)) * inside;
      float flow = pow(0.5 + 0.5 * sin(along * 1.4 - uTime * 3.0), 6.0);
      col += uColors[i] * (line * (0.25 + 0.9 * flow) + exp(-dist * 1.6) * 0.015 * inside);
    }

    // Plaza rings.
    float ang = atan(p.y, p.x);
    col += vec3(0.62, 0.38, 1.0) * smoothstep(0.07, 0.0, abs(r - 5.6)) * 0.9;
    float dash = step(0.5, fract(ang * 36.0 / 6.2831 + uTime * 0.08));
    col += vec3(0.3, 0.75, 0.95) * smoothstep(0.05, 0.0, abs(r - 6.3)) * dash * 0.6;
    col += vec3(0.4, 0.2, 0.8) * smoothstep(5.6, 0.0, r) * 0.015;

    // Rim light.
    col += vec3(0.55, 0.32, 1.0) * smoothstep(1.6, 0.0, abs(r - ${ISLAND_RADIUS.toFixed(1)} + 0.4)) * 0.7;

    // Soft glow under the player.
    float pd = length(p - uPlayer.xz);
    col += vec3(0.5, 0.3, 1.0) * exp(-pd * pd * 0.12) * 0.12;

    // Click-to-move target marker.
    float td = length(p - uTarget.xz);
    float pulse = 0.5 + 0.5 * sin(uTime * 8.0);
    col += vec3(0.3, 0.8, 1.0) * uHasTarget * (smoothstep(0.08, 0.0, abs(td - 0.6 - pulse * 0.25)) + exp(-td * td * 4.0) * 0.4);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function Island() {
  const quality = useStore((s) => s.quality);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPlayer: { value: new THREE.Vector3() },
      uAngles: { value: ZONE_ANGLES },
      uColors: { value: zones.map((z) => new THREE.Color(z.color)) },
      uTarget: { value: new THREE.Vector3() },
      uHasTarget: { value: 0 },
    }),
    [],
  );

  // Low-poly rock underside with a little noise.
  const rock = useMemo(() => {
    const geo = new THREE.ConeGeometry(ISLAND_RADIUS, 24, 40, 8, true);
    geo.rotateX(Math.PI);
    geo.translate(0, -12.02, 0);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const rnd = seeded(7);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > -0.5) continue;
      const k = 1 + (rnd() - 0.5) * 0.28;
      pos.setXYZ(i, pos.getX(i) * k, y * (1 + (rnd() - 0.5) * 0.2), pos.getZ(i) * k);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const shards = useMemo(() => {
    const rnd = seeded(42);
    return Array.from({ length: quality === "high" ? 16 : 8 }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 6 + rnd() * 24;
      return { p: [Math.cos(a) * r, -6 - rnd() * 14 + r * 0.3, Math.sin(a) * r] as [number, number, number], s: 0.4 + rnd() * 1.2, c: rnd() };
    });
  }, [quality]);

  const ground = useRef<THREE.Mesh>(null);
  const down = useRef({ x: 0, y: 0 });

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uPlayer.value.copy(player.position);
    if (input.target) {
      uniforms.uTarget.value.copy(input.target);
      uniforms.uHasTarget.value = 1;
    } else uniforms.uHasTarget.value = 0;
  });

  return (
    <group>
      <mesh
        ref={ground}
        rotation-x={-Math.PI / 2}
        onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
        onClick={(e) => {
          const s = useStore.getState();
          if (s.phase !== "world" || s.activeZone) return;
          if (Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 6) return;
          e.stopPropagation();
          input.target = new THREE.Vector3(e.point.x, 0, e.point.z);
          input.arriveZone = null;
          if (s.showHelp) s.setHelp(false);
        }}
      >
        <circleGeometry args={[ISLAND_RADIUS, 128]} />
        <shaderMaterial vertexShader={groundVert} fragmentShader={groundFrag} uniforms={uniforms} />
      </mesh>

      {/* Rim line */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05}>
        <torusGeometry args={[ISLAND_RADIUS, 0.07, 6, 160]} />
        <meshBasicMaterial color="#b98bff" toneMapped={false} />
      </mesh>

      <mesh geometry={rock} raycast={() => null}>
        <meshStandardMaterial color="#120d1f" roughness={0.92} metalness={0.15} flatShading />
      </mesh>

      {shards.map((s, i) => (
        <mesh key={i} position={s.p} rotation-x={Math.PI} scale={[s.s * 0.5, s.s * 2.2, s.s * 0.5]} raycast={() => null}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#1a0f2e"
            emissive={s.c > 0.6 ? "#4cc9f0" : s.c > 0.25 ? "#9d5cff" : "#ff5fa2"}
            emissiveIntensity={1.6}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}
