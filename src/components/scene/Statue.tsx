"use client";

import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { type PanelId, profile, skillGroups, statue, statueCards } from "@/data/portfolio";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { seeded } from "./layout";
import { input, intro } from "./rig";

export const STATUE_RADIUS = 2.5;
const PEDESTAL_H = 1.2;

/* ───────────────────────── Materials ───────────────────────── */

function marbleTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ece9f4";
  g.fillRect(0, 0, S, S);
  const rnd = seeded(314);
  // Soft clouding
  for (let i = 0; i < 60; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 40 + rnd() * 120;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${200 + rnd() * 30},${195 + rnd() * 30},${215 + rnd() * 30},0.25)`);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
  }
  // Veins
  for (let i = 0; i < 22; i++) {
    g.strokeStyle = rnd() < 0.3 ? `rgba(130,100,190,${0.15 + rnd() * 0.2})` : `rgba(90,85,110,${0.08 + rnd() * 0.18})`;
    g.lineWidth = 0.6 + rnd() * 1.8;
    g.beginPath();
    let x = rnd() * S;
    let y = 0;
    g.moveTo(x, y);
    while (y < S) {
      x += (rnd() - 0.5) * 40;
      y += 10 + rnd() * 30;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function useMaterials() {
  return useMemo(() => {
    const map = typeof document !== "undefined" ? marbleTexture() : null;
    return {
      marble: new THREE.MeshPhysicalMaterial({ color: "#f3f0fa", map, roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color("#b9a6ff") }),
      hair: new THREE.MeshPhysicalMaterial({ color: "#3a261c", roughness: 0.32, metalness: 0.75, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
      plinth: new THREE.MeshStandardMaterial({ color: "#141022", metalness: 0.8, roughness: 0.25 }),
      violet: new THREE.MeshBasicMaterial({ color: "#b98bff", toneMapped: false }),
      blue: new THREE.MeshBasicMaterial({ color: "#6fd6ff", toneMapped: false }),
    };
  }, []);
}

/* ─────────────────── Placeholder sculpture ─────────────────── */

const v2 = (x: number, y: number) => new THREE.Vector2(x, y);

/** A sculpted, deliberately non-photoreal stand-in until the real GLB likeness is supplied. */
function PlaceholderFigure() {
  const m = useMaterials();
  const geo = useMemo(() => {
    // Long tailored coat / dress silhouette.
    const body = new THREE.LatheGeometry(
      [v2(0, 0), v2(0.62, 0), v2(0.58, 0.25), v2(0.5, 1.0), v2(0.42, 1.7), v2(0.33, 2.25), v2(0.36, 2.55), v2(0.44, 2.95), v2(0.5, 3.18), v2(0.38, 3.32), v2(0.13, 3.42), v2(0.12, 3.58), v2(0, 3.6)],
      48,
    );
    body.scale(1, 1, 0.72);
    // Arms: relaxed, one hand resting forward.
    const arm = (side: number, forward: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.47, 3.15, 0),
          new THREE.Vector3(side * 0.58, 2.7, 0.02),
          new THREE.Vector3(side * 0.56, 2.25, 0.08 + forward * 0.12),
          new THREE.Vector3(side * 0.46, 1.85, 0.16 + forward * 0.25),
        ]),
        24,
        0.075,
        10,
        false,
      );
    // Long wavy hair: strands from the crown flowing down the back and shoulders.
    const rnd = seeded(77);
    const strands: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI * 0.95 + (i / 21) * Math.PI * 0.9 + (rnd() - 0.5) * 0.08; // back hemisphere
      const len = 1.35 + rnd() * 0.45;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const spread = 0.27 + t * 0.2;
        const wave = Math.sin(t * 9 + i) * 0.05 * t;
        pts.push(new THREE.Vector3(Math.sin(a) * spread + wave, 3.95 - t * len, Math.cos(a) * spread * 0.95 - t * 0.05 + wave));
      }
      strands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.055 - rnd() * 0.012, 6, false));
    }
    return { body, armL: arm(-1, 0), armR: arm(1, 1), strands };
  }, []);

  return (
    <group>
      <mesh geometry={geo.body} material={m.marble} />
      <mesh geometry={geo.armL} material={m.marble} />
      <mesh geometry={geo.armR} material={m.marble} />
      {/* Head + neck */}
      <mesh position={[0, 3.82, 0.02]} scale={[0.86, 1.08, 0.95]} material={m.marble}>
        <sphereGeometry args={[0.27, 40, 40]} />
      </mesh>
      {/* Hair cap */}
      <mesh position={[0, 3.86, -0.02]} scale={[0.94, 1.08, 1.0]} rotation-x={-0.25} material={m.hair}>
        <sphereGeometry args={[0.285, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
      </mesh>
      {geo.strands.map((g, i) => (
        <mesh key={i} geometry={g} material={m.hair} />
      ))}
      {/* Illuminated details: collar, belt, pendant */}
      <mesh position={[0, 3.36, 0]} rotation-x={Math.PI / 2} scale={[1, 0.72, 1]} material={m.blue}>
        <torusGeometry args={[0.2, 0.012, 8, 48]} />
      </mesh>
      <mesh position={[0, 2.28, 0]} rotation-x={Math.PI / 2} scale={[1, 0.72, 1]} material={m.violet}>
        <torusGeometry args={[0.345, 0.018, 8, 64]} />
      </mesh>
      <mesh position={[0, 3.05, 0.31]} material={m.violet}>
        <octahedronGeometry args={[0.05, 0]} />
      </mesh>
      {[0.6, 1.3].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2} scale={[1, 0.72, 1]} material={m.violet}>
          <torusGeometry args={[0.6 - y * 0.12, 0.006, 6, 64]} />
        </mesh>
      ))}
    </group>
  );
}

/** Real likeness: any GLB/GLTF, auto-scaled to `statue.height` and grounded on the plinth. */
function GlbFigure({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const s = statue.height / (size.y || 1);
    clone.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(clone);
    const c = b2.getCenter(new THREE.Vector3());
    clone.position.set(-c.x, -b2.min.y, -c.z);
    clone.rotation.y = statue.rotationY;
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).raycast = () => null;
    });
    return clone;
  }, [scene]);
  return <primitive object={obj} />;
}

/* ─────────────────────── Surroundings ─────────────────────── */

function Halo({ count }: { count: number }) {
  const geo = useMemo(() => {
    const rnd = seeded(808);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      seed[i] = rnd();
      pos.set([0, 0, 0], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 10);
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 1 } }), []);
  useFrame((s) => {
    uniforms.uTime.value = s.clock.elapsedTime;
    uniforms.uPixel.value = s.gl.getPixelRatio();
  });
  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uPixel;
          varying float vSeed;
          void main() {
            vSeed = aSeed;
            float a = aSeed * 80.0 + uTime * (0.15 + aSeed * 0.35) * (aSeed > 0.5 ? 1.0 : -1.0);
            float r = 2.2 + fract(aSeed * 13.7) * 2.6;
            float y = 1.4 + fract(aSeed * 7.3) * 6.0 + sin(uTime * 0.6 + aSeed * 30.0) * 0.4;
            vec4 mv = modelViewMatrix * vec4(cos(a) * r, y, sin(a) * r, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (1.5 + aSeed * 3.0) * uPixel * (14.0 / -mv.z);
          }`}
        fragmentShader={/* glsl */ `
          varying float vSeed;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            vec3 c = vSeed < 0.55 ? vec3(0.75, 0.55, 1.0) : (vSeed < 0.85 ? vec3(0.45, 0.85, 1.0) : vec3(1.0, 0.55, 0.8));
            gl_FragColor = vec4(c * 1.4, smoothstep(0.5, 0.0, d) * 0.85);
          }`}
      />
    </points>
  );
}

const TECH = ["Python", "Java", "TypeScript", "React", "Next.js", "FastAPI", "LangGraph", "PyTorch", "Spark", "AWS", "Kafka", "PostgreSQL", "Neo4j", "Redis", "C++", "Docker"];

function techTexture(name: string, color: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 72;
  const g = c.getContext("2d")!;
  const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains").trim() || "monospace";
  g.fillStyle = "rgba(10,8,20,0.82)";
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(4, 4, 248, 64, 32);
  g.fill();
  g.stroke();
  g.fillStyle = color;
  g.beginPath();
  g.arc(36, 36, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#fff";
  g.font = `600 26px ${fam}`;
  g.textBaseline = "middle";
  g.fillText(name, 56, 38);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function TechOrbit() {
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    if (typeof document === "undefined") return [];
    const colorOf = (n: string) => skillGroups.find((g) => g.items.includes(n))?.color ?? "#b26bff";
    return TECH.map((n, i) => ({ n, tex: techTexture(n, colorOf(n)), a: (i / TECH.length) * Math.PI * 2, y: 2.2 + (i % 4) * 1.15, r: 3.4 + (i % 3) * 0.45 }));
  }, []);
  useFrame((s, dt) => {
    if (!group.current) return;
    group.current.rotation.y += dt * 0.12;
    group.current.children.forEach((c, i) => {
      c.position.y = items[i].y + Math.sin(s.clock.elapsedTime * 0.8 + i) * 0.15;
    });
  });
  return (
    <group ref={group}>
      {items.map((it) => (
        <sprite key={it.n} position={[Math.cos(it.a) * it.r, it.y, Math.sin(it.a) * it.r]} scale={[1.15, 0.32, 1]} raycast={() => null}>
          <spriteMaterial map={it.tex} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

function openPanel(panel: PanelId, focus: string | null) {
  const s = useStore.getState();
  s.openZone(panel, focus);
  if (s.showHelp) s.setHelp(false);
  sfx.open();
  input.target = null;
}

/** Eight glass cards orbiting the statue, each with its own float rhythm. */
function FloatingCards() {
  const group = useRef<THREE.Group>(null);
  const phase = useStore((s) => s.phase);
  const anyActive = useStore((s) => s.activeZone !== null);
  const menuOpen = useStore((s) => s.menuOpen);
  useFrame((_, dt) => {
    if (group.current && !anyActive) group.current.rotation.y += dt * 0.035;
  });
  const visible = phase === "world" && !anyActive && !menuOpen;
  return (
    <group ref={group}>
      {statueCards.map((c, i) => {
        const a = (i / statueCards.length) * Math.PI * 2 + Math.PI / statueCards.length;
        const r = 6.4;
        return (
          <group key={c.id} position={[Math.sin(a) * r, i % 2 ? 4.6 : 3.1, Math.cos(a) * r]}>
            {visible && (
              <Html center distanceFactor={11} zIndexRange={[15, 0]}>
                <button
                  type="button"
                  onClick={() => openPanel(c.panel, c.focus ?? null)}
                  onMouseEnter={() => {
                    setCursor("hover", "Open");
                    sfx.hover();
                  }}
                  onMouseLeave={() => setCursor("default")}
                  className="statue-card group block whitespace-nowrap rounded-2xl border bg-[rgba(12,9,22,0.55)] px-4 py-2.5 text-left backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-[rgba(12,9,22,0.85)]"
                  style={{ borderColor: `${c.color}66`, animationDelay: `${i * 0.35}s`, boxShadow: `0 0 24px -10px ${c.color}` }}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color, boxShadow: `0 0 10px ${c.color}` }} />
                    <span className="font-display text-[13px] font-semibold tracking-[0.12em] text-white">{c.label.toUpperCase()}</span>
                  </span>
                  <span className="mt-0.5 block pl-3.5 font-mono text-[10px] tracking-wider text-white/60">{c.sub}</span>
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

/* ───────────────────────── Statue ───────────────────────── */

const cViolet = new THREE.Color("#9d5cff");
const cBlue = new THREE.Color("#4cc9f0");
const cPink = new THREE.Color("#ff5fa2");

/** The visual anchor of the universe: a marble likeness on a glowing plinth. */
export default function Statue() {
  const quality = useStore((s) => s.quality);
  const phase = useStore((s) => s.phase);
  const figure = useRef<THREE.Group>(null);
  const key = useRef<THREE.SpotLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const m = useMaterials();
  const target = useMemo(() => new THREE.Object3D(), []);
  const scale = statue.height / 4.45;
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((s, dt) => {
    const st = useStore.getState();
    const t = s.clock.elapsedTime;
    if (figure.current) {
      // Grand spin while the camera dives in, then a slow idle turn and gentle sway.
      if (st.phase === "entering") {
        // Full turn that ends facing the visitor (ends at 0 so the idle sway continues seamlessly).
        figure.current.rotation.y = -Math.PI * 2 * Math.pow(1 - Math.min(intro.dive * 1.1, 1), 3);
      } else figure.current.rotation.y = THREE.MathUtils.lerp(figure.current.rotation.y, Math.sin(t * 0.12) * 0.5, 1 - Math.exp(-dt * 0.8));
    }
    // Lighting follows scroll in the portfolio, and the active panel in the world.
    const p = st.phase === "portfolio" ? st.scroll : 0;
    if (p < 0.5) tmp.copy(cViolet).lerp(cBlue, p * 2);
    else tmp.copy(cBlue).lerp(cPink, (p - 0.5) * 2);
    if (key.current) {
      key.current.color.lerp(tmp, 1 - Math.exp(-dt * 3));
      key.current.intensity = 160 + Math.sin(t * 0.8) * 12;
    }
    if (rim.current) {
      rim.current.color.copy(tmp).lerp(cBlue, 0.5);
      rim.current.position.set(Math.sin(t * 0.3) * 4, 6, Math.cos(t * 0.3) * -4);
    }
  });

  const showSign = phase === "world";

  return (
    <group>
      {/* Plinth */}
      <mesh position-y={0.2} material={m.plinth}>
        <cylinderGeometry args={[2.3, 2.6, 0.4, 64]} />
      </mesh>
      <mesh position-y={0.8} material={m.plinth}>
        <cylinderGeometry args={[1.45, 1.75, 0.8, 64]} />
      </mesh>
      <mesh position-y={1.205} rotation-x={-Math.PI / 2} material={m.violet} raycast={() => null}>
        <ringGeometry args={[1.38, 1.44, 64]} />
      </mesh>
      <mesh position-y={0.41} rotation-x={-Math.PI / 2} material={m.blue} raycast={() => null}>
        <ringGeometry args={[2.18, 2.22, 96]} />
      </mesh>

      <group ref={figure} position-y={PEDESTAL_H} scale={scale}>
        {statue.model ? (
          <Suspense fallback={<PlaceholderFigure />}>
            <group scale={1 / scale}>
              <GlbFigure url={statue.model} />
            </group>
          </Suspense>
        ) : (
          <PlaceholderFigure />
        )}
      </group>

      {/* Cinematic lighting rig dedicated to the statue */}
      <primitive object={target} position={[0, 4.2, 0]} />
      <spotLight ref={key} position={[3.5, 11, 6]} angle={0.42} penumbra={0.8} intensity={160} distance={30} decay={1.6} color="#9d5cff" target={target} />
      <pointLight ref={rim} position={[0, 6, -4]} intensity={40} distance={14} decay={1.8} color="#4cc9f0" />
      <pointLight position={[0, 2.5, 3.5]} intensity={8} distance={8} color="#fff4ea" />

      <Halo count={quality === "high" ? 520 : 200} />
      <TechOrbit />
      <FloatingCards />

      {showSign && (
        <Html position={[0, statue.height + PEDESTAL_H + 1.6, 0]} center distanceFactor={16} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <div className="select-none whitespace-nowrap text-center">
            <div className="font-display text-[22px] font-semibold tracking-[0.18em] text-white">{profile.universe.toUpperCase()}</div>
            <div className="mt-1 font-mono text-[11px] tracking-[0.4em] text-violet-2/90">{profile.tagline.toUpperCase()}</div>
          </div>
        </Html>
      )}
    </group>
  );
}
