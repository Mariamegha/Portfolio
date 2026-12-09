"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { seeded } from "./layout";
import { intro } from "./rig";

export const INTRO_CENTER = new THREE.Vector3(0, 62, 0);

const vert = /* glsl */ `
  attribute vec3 aStart;
  attribute float aSeed;
  uniform float uTime;
  uniform float uConverge;
  uniform float uExplode;
  uniform float uPixel;
  varying float vSeed;
  varying float vFade;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  void main() {
    vSeed = aSeed;
    vec3 p = aStart;
    // Converge: spiral inwards into a tight shell around the core.
    float k = smoothstep(0.0, 1.0, clamp(uConverge * (1.2 - aSeed * 0.35), 0.0, 1.0));
    vec3 target = normalize(aStart) * (0.9 + aSeed * 0.9);
    p = mix(p, target, k);
    p.xz *= rot(k * 3.5 + uTime * (0.08 + aSeed * 0.25));
    p.xy *= rot(sin(uTime * 0.3 + aSeed * 6.0) * 0.08);
    // Idle drift.
    p += vec3(sin(uTime * 0.7 + aSeed * 30.0), cos(uTime * 0.5 + aSeed * 20.0), sin(uTime * 0.6 + aSeed * 10.0)) * (1.0 - k) * 0.4;
    // Explosion outwards.
    p += normalize(aStart + 0.001) * uExplode * (30.0 + aSeed * 60.0);
    vFade = 1.0 - smoothstep(0.4, 1.0, uExplode);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.2 + aSeed * 2.4 + uExplode * 4.0) * uPixel * (24.0 / -mv.z);
  }
`;
const frag = /* glsl */ `
  uniform float uAlpha;
  varying float vSeed;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    vec3 violet = vec3(0.72, 0.45, 1.0);
    vec3 blue = vec3(0.35, 0.8, 1.0);
    vec3 pink = vec3(1.0, 0.45, 0.7);
    vec3 c = vSeed < 0.6 ? violet : (vSeed < 0.88 ? blue : pink);
    gl_FragColor = vec4(c * 1.6, a * uAlpha * vFade);
  }
`;

const glowFrag = /* glsl */ `
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float g = pow(max(1.0 - d, 0.0), 2.6) + pow(max(1.0 - d, 0.0), 12.0) * 2.0;
    gl_FragColor = vec4(uColor * g * uIntensity, g * uIntensity);
  }
`;
const glowVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/** The particle singularity the intro sequence is built around. */
export default function IntroCore() {
  const quality = useStore((s) => s.quality);
  const count = quality === "high" ? 2200 : 900;
  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const rings = useRef<THREE.Group>(null);

  const geo = useMemo(() => {
    const rnd = seeded(2024);
    const start = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = rnd() * 2 - 1;
      const t = rnd() * Math.PI * 2;
      const r = 5 + Math.pow(rnd(), 0.6) * 24;
      const s = Math.sqrt(1 - u * u);
      start.set([Math.cos(t) * s * r, u * r * 0.7, Math.sin(t) * s * r], i * 3);
      seed[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 200);
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uConverge: { value: 0 }, uExplode: { value: 0 }, uAlpha: { value: 0 }, uPixel: { value: 1 } }),
    [],
  );
  const glowUniforms = useMemo(() => ({ uIntensity: { value: 0 }, uColor: { value: new THREE.Color("#a66bff") } }), []);

  useFrame((state) => {
    const phase = useStore.getState().phase;
    const show = phase === "loading" || phase === "intro" || phase === "entering";
    if (!group.current) return;
    group.current.visible = show;
    if (!show) return;
    uniforms.uPixel.value = state.gl.getPixelRatio();
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uConverge.value = intro.converge;
    uniforms.uExplode.value = intro.explode;
    uniforms.uAlpha.value = intro.particles;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.06;
    glowUniforms.uIntensity.value = intro.core * (1 - intro.explode);
    if (glow.current) {
      glow.current.quaternion.copy(state.camera.quaternion);
      glow.current.scale.setScalar((5 + intro.converge * 3 + intro.explode * 30) * pulse);
    }
    if (rings.current) {
      rings.current.rotation.y = state.clock.elapsedTime * 0.5;
      rings.current.rotation.x = 0.4 + Math.sin(state.clock.elapsedTime * 0.3) * 0.1;
      const s = intro.converge * (1 + intro.explode * 8);
      rings.current.scale.setScalar(Math.max(s, 0.0001));
      rings.current.children.forEach((c) => {
        const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
        m.opacity = intro.converge * 0.7 * (1 - intro.explode);
      });
    }
  });

  return (
    <group ref={group} position={INTRO_CENTER}>
      <points geometry={geo} frustumCulled={false} raycast={() => null}>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
          uniforms={uniforms}
          vertexShader={vert}
          fragmentShader={frag}
        />
      </points>
      <mesh ref={glow} raycast={() => null}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
          uniforms={glowUniforms}
          vertexShader={glowVert}
          fragmentShader={glowFrag}
        />
      </mesh>
      <group ref={rings}>
        {[2.2, 3.1, 4.3].map((r, i) => (
          <mesh key={r} rotation={[Math.PI / 2 + i * 0.5, i * 0.7, 0]} raycast={() => null}>
            <torusGeometry args={[r, 0.012, 6, 160]} />
            <meshBasicMaterial color={i === 1 ? "#4cc9f0" : "#b98bff"} transparent opacity={0} toneMapped={false} fog={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
