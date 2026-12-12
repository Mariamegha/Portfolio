"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { seeded } from "../layout";
import { Beam, ZoneShell, useGlow, useZoneHot } from "./ZoneShell";

const portalVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const portalFrag = /* glsl */ `
  uniform float uTime;
  uniform float uHot;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float a = atan(p.y, p.x);
    float swirl = sin(a * 5.0 + r * 14.0 - uTime * (2.5 + uHot * 3.0));
    float swirl2 = sin(a * 3.0 - r * 9.0 + uTime * 1.7);
    vec3 pink = vec3(1.0, 0.37, 0.64);
    vec3 violet = vec3(0.62, 0.36, 1.0);
    vec3 blue = vec3(0.3, 0.79, 0.94);
    vec3 col = mix(violet, pink, 0.5 + 0.5 * swirl);
    col = mix(col, blue, smoothstep(0.3, 1.0, swirl2) * 0.5);
    float core = pow(1.0 - r, 3.0) * 2.2;
    float edge = smoothstep(1.0, 0.85, r);
    float alpha = edge * (0.35 + 0.35 * (0.5 + 0.5 * swirl) + core);
    gl_FragColor = vec4(col * (0.6 + core + uHot * 0.4), alpha * (0.8 + uHot * 0.2));
  }
`;

const particleVert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixel;
  varying float vA;
  void main() {
    float life = fract(uTime * (0.12 + aSeed * 0.1) + aSeed);
    float ang = aSeed * 50.0 + life * 6.0;
    float rad = mix(6.5, 0.2, life);
    vec3 p = vec3(cos(ang) * rad, 3.4 + sin(ang) * rad * 0.9, -life * 0.6 + (1.0 - life) * 2.0 * (aSeed - 0.5));
    vA = sin(life * 3.14159);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.0 + aSeed * 3.0) * uPixel * (10.0 / -mv.z);
  }
`;
const particleFrag = /* glsl */ `
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(1.0, 0.55, 0.85, smoothstep(0.5, 0.0, d) * vA);
  }
`;

function ContactPortalInner() {
  const hot = useZoneHot();
  const quality = useStore((s) => s.quality);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uHot: { value: 0 } }), []);
  const pUniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 1 } }), []);
  const ring = useRef<THREE.Mesh>(null);
  const glow = useGlow(hot, 1.6, 3.2);
  const count = quality === "high" ? 260 : 110;
  const pgeo = useMemo(() => {
    const rnd = seeded(5);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: count }, () => rnd()), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.4, 0), 10);
    return g;
  }, [count]);

  useFrame((state, dt) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uHot.value += ((hot ? 1 : 0) - uniforms.uHot.value) * (1 - Math.exp(-dt * 4));
    pUniforms.uTime.value = state.clock.elapsedTime * (1 + uniforms.uHot.value);
    pUniforms.uPixel.value = state.gl.getPixelRatio();
    if (ring.current) ring.current.rotation.z += dt * (0.3 + uniforms.uHot.value);
  });

  return (
    <>
      <mesh position-y={0.12}>
        <cylinderGeometry args={[3.3, 3.5, 0.24, 48]} />
        <meshStandardMaterial color="#110d1a" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Pylons */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 3.05, 2.2, 0]}>
          <boxGeometry args={[0.4, 4.4, 0.6]} />
          <meshStandardMaterial color="#17122a" metalness={0.8} roughness={0.25} emissive="#ff5fa2" emissiveIntensity={0.2} />
        </mesh>
      ))}
      {/* Gateway ring */}
      <mesh position-y={3.4}>
        <torusGeometry args={[2.6, 0.22, 20, 96]} />
        <meshStandardMaterial ref={glow} color="#1b1230" metalness={0.8} roughness={0.25} emissive="#ff5fa2" emissiveIntensity={1.6} />
      </mesh>
      <mesh ref={ring} position-y={3.4}>
        <torusGeometry args={[2.95, 0.03, 6, 96, Math.PI * 1.3]} />
        <meshBasicMaterial color="#b98bff" toneMapped={false} />
      </mesh>
      {/* Swirling event horizon (clickable) */}
      <mesh position-y={3.4}>
        <circleGeometry args={[2.45, 64]} />
        <shaderMaterial transparent depthWrite={false} side={THREE.DoubleSide} uniforms={uniforms} vertexShader={portalVert} fragmentShader={portalFrag} blending={THREE.AdditiveBlending} />
      </mesh>
      <points geometry={pgeo} raycast={() => null} frustumCulled={false}>
        <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={pUniforms} vertexShader={particleVert} fragmentShader={particleFrag} />
      </points>
      <Beam color="#ff5fa2" height={10} radius={1.2} position={[0, 0.2, 0]} opacity={0.05} />
    </>
  );
}

export default function ContactPortal() {
  return (
    <ZoneShell id="contact" labelY={8}>
      <ContactPortalInner />
    </ZoneShell>
  );
}
