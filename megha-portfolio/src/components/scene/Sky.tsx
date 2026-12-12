"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { seeded } from "./layout";

const starVert = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixel;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0);
    vAlpha = tw;
    vColor = aColor;
    gl_PointSize = aSize * uPixel * (300.0 / -mv.z);
  }
`;
const starFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

const nebulaVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const nebulaFrag = /* glsl */ `
  varying vec3 vDir;
  uniform float uTime;
  float blob(vec3 d, vec3 c, float p) { return pow(max(dot(d, normalize(c)), 0.0), p); }
  void main() {
    vec3 d = normalize(vDir);
    vec3 col = vec3(0.0015, 0.001, 0.004);
    col += vec3(0.32, 0.12, 0.62) * blob(d, vec3(0.6, 0.15, -1.0), 7.0) * 0.07;
    col += vec3(0.08, 0.35, 0.6) * blob(d, vec3(-1.0, -0.1, 0.4), 8.0) * 0.06;
    col += vec3(0.55, 0.1, 0.35) * blob(d, vec3(0.2, -0.5, 1.0), 9.0) * 0.05;
    col += vec3(0.2, 0.1, 0.4) * smoothstep(0.2, -0.8, d.y) * 0.03;
    float band = exp(-pow(d.y * 3.2 - 0.4 * sin(atan(d.z, d.x) * 2.0 + uTime * 0.01), 2.0));
    col += vec3(0.16, 0.1, 0.3) * band * 0.04;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function Sky() {
  const quality = useStore((s) => s.quality);
  const count = quality === "high" ? 2600 : 1100;

  const stars = useMemo(() => {
    const rnd = seeded(1234);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    const color = new Float32Array(count * 3);
    const palette = [new THREE.Color("#ffffff"), new THREE.Color("#c8a8ff"), new THREE.Color("#8fdcff"), new THREE.Color("#ff9ccc")];
    for (let i = 0; i < count; i++) {
      const u = rnd() * 2 - 1;
      const t = rnd() * Math.PI * 2;
      const r = 140 + rnd() * 160;
      const s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(t) * s * r, u * r, Math.sin(t) * s * r], i * 3);
      size[i] = 0.6 + Math.pow(rnd(), 6) * 3.2;
      seed[i] = rnd();
      const c = palette[rnd() < 0.7 ? 0 : 1 + Math.floor(rnd() * 3)];
      color.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    return g;
  }, [count]);

  const starUniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 1 } }), []);
  const nebUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const group = useRef<THREE.Group>(null);

  // Floating asteroid debris (instanced).
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const rockCount = quality === "high" ? 42 : 18;
  const rocks = useMemo(() => {
    const rnd = seeded(99);
    return Array.from({ length: rockCount }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 50 + rnd() * 50;
      return {
        p: new THREE.Vector3(Math.cos(a) * r, -18 + rnd() * 40, Math.sin(a) * r),
        s: 0.6 + rnd() * 2.8,
        rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
        speed: 0.1 + rnd() * 0.3,
        phase: rnd() * 10,
      };
    });
  }, [rockCount]);

  useLayoutEffect(() => {
    starUniforms.uPixel.value = Math.min(window.devicePixelRatio, 2);
  }, [starUniforms]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    starUniforms.uTime.value = t;
    nebUniforms.uTime.value = t;
    if (group.current) group.current.rotation.y += dt * 0.004;
    const m = rocksRef.current;
    if (!m) return;
    rocks.forEach((r, i) => {
      dummy.position.set(r.p.x, r.p.y + Math.sin(t * r.speed + r.phase) * 1.2, r.p.z);
      dummy.rotation.set(r.rot.x + t * r.speed * 0.2, r.rot.y + t * r.speed * 0.3, r.rot.z);
      dummy.scale.setScalar(r.s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh raycast={() => null} renderOrder={-10}>
        <sphereGeometry args={[420, 32, 16]} />
        <shaderMaterial side={THREE.BackSide} depthWrite={false} fog={false} uniforms={nebUniforms} vertexShader={nebulaVert} fragmentShader={nebulaFrag} />
      </mesh>
      <group ref={group}>
        <points geometry={stars} raycast={() => null}>
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
            uniforms={starUniforms}
            vertexShader={starVert}
            fragmentShader={starFrag}
          />
        </points>
      </group>
      <instancedMesh ref={rocksRef} args={[undefined, undefined, rockCount]} raycast={() => null} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#1b1428" roughness={0.9} flatShading emissive="#2a1650" emissiveIntensity={0.25} />
      </instancedMesh>
    </group>
  );
}
