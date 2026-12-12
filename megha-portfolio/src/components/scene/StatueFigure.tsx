"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { statue } from "@/data/portfolio";
import { seeded } from "./layout";

/*
 * Stylised stand-in for the real likeness, modelled after the reference artwork:
 * long wavy dark hair, maroon shirt with rolled sleeves, lavender jeans, hands clasped,
 * on a tiered bronze plinth with a nameplate and an orbit of glowing tech icons.
 * Replace with a GLB via `statue.model` (see docs/STATUE-WORKFLOW.md).
 */

export const PLINTH_TOP = 1.25;
export const PLINTH_RADIUS = 2.95;

const v2 = (x: number, y: number) => new THREE.Vector2(x, y);
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function useFigureMaterials() {
  return useMemo(
    () => ({
      skin: new THREE.MeshPhysicalMaterial({ color: "#8a5638", roughness: 0.48, metalness: 0.05, sheen: 0.5, sheenColor: new THREE.Color("#ffb38a"), clearcoat: 0.25 }),
      hair: new THREE.MeshPhysicalMaterial({ color: "#1f140f", roughness: 0.38, metalness: 0.35, sheen: 1, sheenColor: new THREE.Color("#7a4a33"), clearcoat: 0.6, clearcoatRoughness: 0.35 }),
      hairMass: new THREE.MeshPhysicalMaterial({ color: "#1c120d", roughness: 0.42, metalness: 0.3, sheen: 1, sheenColor: new THREE.Color("#6e4030"), side: THREE.DoubleSide }),
      shirt: new THREE.MeshPhysicalMaterial({ color: "#4a1427", roughness: 0.45, metalness: 0.1, sheen: 1, sheenColor: new THREE.Color("#a0406a"), sheenRoughness: 0.5 }),
      jeans: new THREE.MeshPhysicalMaterial({ color: "#a98bc4", roughness: 0.62, metalness: 0.02, sheen: 0.6, sheenColor: new THREE.Color("#e2d0ff") }),
      shoes: new THREE.MeshPhysicalMaterial({ color: "#16110f", roughness: 0.22, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
      button: new THREE.MeshStandardMaterial({ color: "#2a0a14", roughness: 0.3, metalness: 0.4 }),
      watch: new THREE.MeshStandardMaterial({ color: "#3b302b", roughness: 0.25, metalness: 0.9 }),
    }),
    [],
  );
}

export function CasualFigure() {
  const m = useFigureMaterials();
  const geo = useMemo(() => {
    const torso = new THREE.LatheGeometry(
      [v2(0.3, 2.02), v2(0.32, 2.22), v2(0.3, 2.45), v2(0.34, 2.78), v2(0.38, 3.02), v2(0.41, 3.16), v2(0.31, 3.29), v2(0.13, 3.36), v2(0, 3.37)],
      48,
    );
    torso.scale(1, 1, 0.68);

    const tube = (pts: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 12, false);
    const arm = (s: number) => {
      const shoulder = v3(s * 0.39, 3.17, 0);
      const elbow = v3(s * 0.44, 2.62, 0.02);
      const cuff = v3(s * 0.31, 2.37, 0.17);
      const wrist = v3(s * 0.11, 2.2, 0.28);
      return { sleeve: tube([shoulder, elbow, cuff], 0.088), forearm: tube([cuff, v3(s * 0.21, 2.28, 0.23), wrist], 0.058), cuff };
    };

    // Long, voluminous wavy hair: back curtain + a lock falling over the right shoulder.
    const rnd = seeded(2107);
    const strands: THREE.TubeGeometry[] = [];
    const strand = (a: number, len: number, front = false) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        const spread = 0.26 + t * (front ? 0.08 : 0.26);
        const wave = Math.sin(t * 10 + a * 7) * 0.06 * t;
        const fwd = front ? t * 0.16 : -t * 0.06;
        pts.push(v3(Math.sin(a) * spread + wave, 3.9 - t * len, Math.cos(a) * spread * 0.9 + fwd + wave * 0.5));
      }
      strands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.075 - rnd() * 0.02, 7, false));
    };
    for (let i = 0; i < 26; i++) strand(-Math.PI * 0.98 + (i / 25) * Math.PI * 0.96 + (rnd() - 0.5) * 0.06, 1.25 + rnd() * 0.45);
    for (let i = 0; i < 5; i++) strand(Math.PI * 0.42 + i * 0.07, 0.95 + rnd() * 0.25, true);

    // Full wavy hair mass draped down the back and sides (open toward the face).
    const prof: THREE.Vector2[] = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const y = 3.98 - t * 1.5;
      const r = t < 0.12 ? 0.08 + (t / 0.12) * 0.2 : 0.28 + Math.sin(Math.min(t, 0.7) * 2.2) * 0.17 - Math.max(0, t - 0.8) * 0.35;
      prof.push(v2(r, y));
    }
    const mass = new THREE.LatheGeometry(prof, 64, Math.PI * 0.36, Math.PI * 1.28);
    const mp = mass.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < mp.count; i++) {
      const x = mp.getX(i);
      const y = mp.getY(i);
      const z = mp.getZ(i);
      const phi = Math.atan2(x, z);
      const fall = Math.max(0, 3.75 - y);
      const k = 1 + Math.sin(phi * 14 + y * 7) * 0.06 * Math.min(fall, 1) + Math.sin(y * 11 + phi * 3) * 0.04 * Math.min(fall, 1);
      mp.setXYZ(i, x * k, y, z * k * 0.92 - fall * 0.03);
    }
    mass.computeVertexNormals();

    return { torso, armL: arm(-1), armR: arm(1), strands, mass };
  }, []);

  const buttons = [2.32, 2.55, 2.78, 3.0];
  return (
    <group>
      {/* Shoes */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.12, 0.075, 0.07]} rotation-x={Math.PI / 2} scale={[1.05, 1, 0.9]} material={m.shoes}>
          <capsuleGeometry args={[0.075, 0.22, 6, 12]} />
        </mesh>
      ))}
      {/* Jeans */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.12, 1.12, 0]} rotation-z={s * 0.015} material={m.jeans}>
          <cylinderGeometry args={[0.155, 0.088, 2.02, 20]} />
        </mesh>
      ))}
      <mesh position={[0, 2.12, 0]} scale={[0.33, 0.2, 0.235]} material={m.jeans}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
      {/* Shirt */}
      <mesh geometry={geo.torso} material={m.shirt} />
      {buttons.map((y) => {
        const r = y < 2.45 ? 0.3 : y < 2.78 ? 0.32 : 0.36;
        return (
          <mesh key={y} position={[0, y, r * 0.68 + 0.004]} material={m.button}>
            <sphereGeometry args={[0.018, 8, 8]} />
          </mesh>
        );
      })}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.085, 3.33, 0.1]} rotation={[-0.6, 0, s * 0.5]} material={m.shirt}>
          <boxGeometry args={[0.13, 0.02, 0.12]} />
        </mesh>
      ))}
      {[geo.armL, geo.armR].map((a, i) => (
        <group key={i}>
          <mesh geometry={a.sleeve} material={m.shirt} />
          <mesh position={a.cuff} material={m.shirt}>
            <sphereGeometry args={[0.1, 14, 10]} />
          </mesh>
          <mesh geometry={a.forearm} material={m.skin} />
        </group>
      ))}
      {/* Clasped hands + watch */}
      <mesh position={[0.05, 2.17, 0.31]} scale={[1.1, 0.85, 1.25]} material={m.skin}>
        <sphereGeometry args={[0.08, 16, 12]} />
      </mesh>
      <mesh position={[-0.04, 2.14, 0.3]} scale={[1.1, 0.85, 1.2]} material={m.skin}>
        <sphereGeometry args={[0.078, 16, 12]} />
      </mesh>
      <mesh position={[-0.13, 2.21, 0.275]} rotation={[0.3, 1.1, 0.5]} material={m.watch}>
        <torusGeometry args={[0.062, 0.018, 8, 20]} />
      </mesh>
      {/* Neck + head */}
      <mesh position={[0, 3.44, 0]} material={m.skin}>
        <cylinderGeometry args={[0.075, 0.085, 0.24, 16]} />
      </mesh>
      <mesh position={[0, 3.7, 0.02]} scale={[0.86, 1.07, 0.95]} material={m.skin}>
        <sphereGeometry args={[0.25, 40, 40]} />
      </mesh>
      <mesh position={[0, 3.75, -0.02]} scale={[0.98, 1.1, 1.02]} rotation-x={-0.22} material={m.hair}>
        <sphereGeometry args={[0.27, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
      </mesh>
      <mesh geometry={geo.mass} material={m.hairMass} />
      {geo.strands.map((g, i) => (
        <mesh key={i} geometry={g} material={m.hair} />
      ))}
    </group>
  );
}

/* ───────────────────────── Plinth ───────────────────────── */

function plaqueTexture(name: string, title: string) {
  const W = 1024;
  const H = 228;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#3a2a1e");
  grad.addColorStop(0.5, "#5b4330");
  grad.addColorStop(1, "#2e2117");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(255,214,170,0.55)";
  g.lineWidth = 4;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.strokeStyle = "rgba(255,214,170,0.2)";
  g.strokeRect(22, 22, W - 44, H - 44);
  const css = getComputedStyle(document.documentElement);
  const script = css.getPropertyValue("--font-script").trim() || "cursive";
  const sans = css.getPropertyValue("--font-manrope").trim() || "sans-serif";
  g.textAlign = "center";
  g.shadowColor = "rgba(255,200,150,0.6)";
  g.shadowBlur = 12;
  g.fillStyle = "#f4d9b8";
  g.font = `400 104px ${script}`;
  g.fillText(name, W / 2, 122);
  g.shadowBlur = 6;
  g.fillStyle = "#e9d3bb";
  g.font = `600 40px ${sans}`;
  g.fillText(title, W / 2, 186);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function Nameplate() {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    let t: THREE.Texture | null = null;
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-script").trim();
    Promise.all([document.fonts.load(`400 64px ${fam || "cursive"}`), document.fonts.ready])
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        t = plaqueTexture(statue.plaque.name, statue.plaque.title);
        setTex(t);
      });
    return () => {
      alive = false;
      t?.dispose();
    };
  }, []);
  return (
    <group position={[0, 0.6, 2.4]}>
      <mesh>
        <boxGeometry args={[2.05, 0.48, 0.06]} />
        <meshPhysicalMaterial color="#a77a52" metalness={0.6} roughness={0.3} clearcoat={0.7} />
      </mesh>
      {tex && (
        <mesh position-z={0.032}>
          <planeGeometry args={[1.94, 0.432]} />
          <meshStandardMaterial map={tex} metalness={0.55} roughness={0.35} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.18} />
        </mesh>
      )}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.94, 0.17, 0.035]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshStandardMaterial color="#d7b48a" metalness={1} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function NeonRim({ r, y, color, tube = 0.022 }: { r: number; y: number; color: string; tube?: number }) {
  return (
    <mesh position-y={y} rotation-x={Math.PI / 2} raycast={() => null}>
      <torusGeometry args={[r, tube, 8, 160]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

/** Three-tier bronze plinth with glowing violet rims and an engraved nameplate. */
export function BronzePlinth() {
  const bronze = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#9a6c48", metalness: 0.55, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: new THREE.Color("#ffcf9e") }),
    [],
  );
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1d1520", metalness: 0.85, roughness: 0.35 }), []);
  const rings = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rings.current) rings.current.rotation.z += dt * 0.05;
  });
  return (
    <group>
      <mesh position-y={0.15} material={dark}>
        <cylinderGeometry args={[PLINTH_RADIUS, PLINTH_RADIUS + 0.05, 0.3, 96]} />
      </mesh>
      <mesh position-y={0.575} material={bronze}>
        <cylinderGeometry args={[2.3, 2.34, 0.55, 96]} />
      </mesh>
      <mesh position-y={1.05} material={bronze}>
        <cylinderGeometry args={[1.75, 1.8, 0.4, 96]} />
      </mesh>
      <NeonRim r={PLINTH_RADIUS + 0.02} y={0.3} color="#b26bff" tube={0.03} />
      <NeonRim r={PLINTH_RADIUS + 0.06} y={0.02} color="#8a4dff" />
      <NeonRim r={2.31} y={0.86} color="#c58bff" />
      <NeonRim r={1.76} y={1.255} color="#d6a8ff" />
      {/* Engraved concentric rings on top */}
      <group ref={rings} position-y={PLINTH_TOP + 0.004} rotation-x={-Math.PI / 2}>
        {[0.6, 1.0, 1.4].map((r) => (
          <mesh key={r} raycast={() => null}>
            <ringGeometry args={[r, r + 0.015, 96, 1, 0, Math.PI * 1.7]} />
            <meshBasicMaterial color="#e5c39d" transparent opacity={0.35} />
          </mesh>
        ))}
      </group>
      <Nameplate />
      {/* Floor glow pool */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} raycast={() => null}>
        <ringGeometry args={[PLINTH_RADIUS, PLINTH_RADIUS + 1.8, 96]} />
        <meshBasicMaterial color="#7d3cff" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ─────────────────────── Icon orbit ─────────────────────── */

type IconKind = "code" | "cloud" | "laptop" | "database" | "brain";

function iconTexture(kind: IconKind) {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.lineCap = "round";
  g.lineJoin = "round";
  const stroke = (w: number, color: string, blur: number) => {
    g.lineWidth = w;
    g.strokeStyle = color;
    g.shadowColor = "#b98bff";
    g.shadowBlur = blur;
    g.stroke();
  };
  const path = () => {
    g.beginPath();
    switch (kind) {
      case "code":
        g.roundRect(28, 64, 200, 128, 22);
        g.moveTo(98, 100);
        g.lineTo(72, 128);
        g.lineTo(98, 156);
        g.moveTo(158, 100);
        g.lineTo(184, 128);
        g.lineTo(158, 156);
        g.moveTo(138, 96);
        g.lineTo(118, 160);
        break;
      case "cloud":
        g.moveTo(70, 176);
        g.lineTo(190, 176);
        g.arc(186, 146, 30, Math.PI / 2, -Math.PI / 2, true);
        g.arc(132, 116, 44, -0.1, Math.PI + 0.6, true);
        g.arc(76, 146, 30, -Math.PI / 2, Math.PI / 2, true);
        break;
      case "laptop":
        g.rect(62, 70, 132, 88);
        g.moveTo(34, 184);
        g.lineTo(222, 184);
        g.lineTo(198, 162);
        g.lineTo(58, 162);
        g.closePath();
        break;
      case "database":
        g.ellipse(128, 76, 62, 20, 0, 0, Math.PI * 2);
        g.moveTo(66, 76);
        g.lineTo(66, 176);
        g.ellipse(128, 176, 62, 20, 0, Math.PI, 0, true);
        g.lineTo(190, 76);
        g.moveTo(66, 126);
        g.ellipse(128, 126, 62, 20, 0, Math.PI, 0, true);
        break;
      case "brain":
        g.roundRect(70, 70, 116, 116, 14);
        g.rect(102, 102, 52, 52);
        for (const x of [94, 128, 162]) {
          g.moveTo(x, 70);
          g.lineTo(x, 46);
          g.moveTo(x, 186);
          g.lineTo(x, 210);
        }
        for (const y of [94, 128, 162]) {
          g.moveTo(70, y);
          g.lineTo(46, y);
          g.moveTo(186, y);
          g.lineTo(210, y);
        }
        break;
    }
  };
  path();
  stroke(14, "rgba(185,139,255,0.6)", 28);
  path();
  stroke(6, "#f5ecff", 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Tilted glowing orbit with line-art tech icons riding along it. */
export function IconOrbit({ height }: { height: number }) {
  const icons = useMemo(() => {
    if (typeof document === "undefined") return [];
    const kinds: IconKind[] = ["code", "cloud", "laptop", "database", "brain"];
    return kinds.map((k, i) => ({ k, tex: iconTexture(k), a0: (i / kinds.length) * Math.PI * 2 }));
  }, []);
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  const R = 3.3;
  useFrame((s) => {
    const t = s.clock.elapsedTime * 0.18;
    icons.forEach((ic, i) => {
      const sp = refs.current[i];
      if (!sp) return;
      const a = ic.a0 + t;
      sp.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      // Dim icons travelling behind the statue.
      (sp.material as THREE.SpriteMaterial).opacity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(a));
    });
  });
  return (
    <group position-y={height} rotation={[Math.PI / 2 - 0.32, 0, -0.28]}>
      <mesh raycast={() => null}>
        <torusGeometry args={[R, 0.016, 6, 200]} />
        <meshBasicMaterial color="#c79bff" toneMapped={false} transparent opacity={0.85} />
      </mesh>
      <mesh rotation-z={0.6} scale={1.12} raycast={() => null}>
        <torusGeometry args={[R, 0.008, 6, 200, Math.PI * 1.1]} />
        <meshBasicMaterial color="#ffb37a" toneMapped={false} transparent opacity={0.6} />
      </mesh>
      {icons.map((ic, i) => (
        <sprite key={ic.k} ref={(sp) => void (refs.current[i] = sp)} scale={[0.85, 0.85, 1]} raycast={() => null}>
          <spriteMaterial map={ic.tex} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}
