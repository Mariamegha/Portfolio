"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { type PanelId, profile, statue, statueCards } from "@/data/portfolio";
import { setCursor } from "@/lib/cursor";
import { sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { seeded } from "./layout";
import MeghaStatue, { preloadStatue } from "./MeghaStatue";
import { input, intro } from "./rig";
import { BronzePlinth, CasualFigure, IconOrbit, PLINTH_RADIUS, PLINTH_TOP } from "./StatueFigure";

if (statue.model) preloadStatue(statue.model);

export const STATUE_RADIUS = PLINTH_RADIUS + 0.1;
const PEDESTAL_H = PLINTH_TOP;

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
  const els = useRef<(HTMLButtonElement | null)[]>([]);
  const phase = useStore((s) => s.phase);
  const anyActive = useStore((s) => s.activeZone !== null);
  const menuOpen = useStore((s) => s.menuOpen);
  // Backdrop blur over a moving WebGL canvas re-blurs every frame: skip it on weak GPUs.
  const lite = useStore((s) => s.lite);
  const wp = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    if (!anyActive) g.rotation.y += dt * 0.035;
    // Cards on the far side of the statue fade back so the near ones stay readable.
    const cx = state.camera.position.x;
    const cz = state.camera.position.z;
    const cl = Math.hypot(cx, cz) || 1;
    g.children.forEach((c, i) => {
      const el = els.current[i];
      if (!el) return;
      c.getWorldPosition(wp);
      const facing = (wp.x * cx + wp.z * cz) / ((Math.hypot(wp.x, wp.z) || 1) * cl); // 1 = toward camera
      const o = THREE.MathUtils.clamp((facing + 0.35) / 0.9, 0.08, 1);
      el.style.opacity = o.toFixed(2);
      el.style.pointerEvents = o < 0.35 ? "none" : "auto";
    });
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
                  ref={(b) => void (els.current[i] = b)}
                  type="button"
                  onClick={() => openPanel(c.panel, c.focus ?? null)}
                  onMouseEnter={() => {
                    setCursor("hover", "Open");
                    sfx.hover();
                  }}
                  onMouseLeave={() => setCursor("default")}
                  className={`statue-card group block whitespace-nowrap rounded-2xl border px-4 py-2.5 text-left transition-[transform,background-color] duration-300 hover:scale-110 hover:bg-[rgba(12,9,22,0.88)] ${lite ? "bg-[rgba(14,11,26,0.8)]" : "bg-[rgba(12,9,22,0.55)] backdrop-blur-md"}`}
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

/** The visual anchor of the universe: the statue on its bronze plinth. */
export default function Statue() {
  const quality = useStore((s) => s.quality);
  const lite = useStore((s) => s.lite);
  const phase = useStore((s) => s.phase);
  const figure = useRef<THREE.Group>(null);
  const key = useRef<THREE.SpotLight>(null);
  const rim = useRef<THREE.PointLight>(null);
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
      // The textured likeness needs a more neutral key than the stylised stand-in.
      key.current.intensity = (statue.model ? 40 : 160) + Math.sin(t * 0.8) * 8;
    }
    if (rim.current) {
      rim.current.color.copy(tmp).lerp(cBlue, 0.5);
      rim.current.position.set(Math.sin(t * 0.3) * 4, 6, Math.cos(t * 0.3) * -4);
    }
  });

  const showSign = phase === "world";

  return (
    <group>
      <BronzePlinth />

      <group ref={figure} position-y={PEDESTAL_H} scale={scale}>
        {statue.model ? (
          <Suspense fallback={<CasualFigure />}>
            <group scale={1 / scale}>
              <MeghaStatue url={statue.model} height={statue.height} rotationY={statue.rotationY} rim={tmp} />
            </group>
          </Suspense>
        ) : (
          <CasualFigure />
        )}
      </group>

      {/* Cinematic lighting rig dedicated to the statue */}
      <primitive object={target} position={[0, 4.2, 0]} />
      <spotLight ref={key} position={[3.5, 11, 6]} angle={0.42} penumbra={0.8} intensity={160} distance={30} decay={1.6} color="#9d5cff" target={target} />
      <spotLight position={[-4, 7, 7]} angle={0.5} penumbra={0.9} intensity={statue.model ? 80 : 90} distance={22} decay={1.6} color="#fff0e4" target={target} />
      <pointLight ref={rim} position={[0, 6, -4]} intensity={40} distance={14} decay={1.8} color="#4cc9f0" />
      <pointLight position={[0, 2.5, 3.5]} intensity={statue.model ? 3 : 8} distance={8} color="#fff4ea" />

      <Halo count={quality === "high" ? (lite ? 300 : 520) : 200} />
      <IconOrbit height={PEDESTAL_H + 3.4} />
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
