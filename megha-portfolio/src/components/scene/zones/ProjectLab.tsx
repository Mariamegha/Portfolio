"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { type Project, projects } from "@/data/portfolio";
import { Beam, ZoneShell, canvasFont, useGlow, useZoneHot } from "./ZoneShell";

function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > max && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawScreen(p: Project) {
  const W = 512;
  const H = 320;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#0d0a18");
  grad.addColorStop(1, "#05040a");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // Grid
  g.strokeStyle = "rgba(255,255,255,0.05)";
  for (let x = 0; x < W; x += 24) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y < H; y += 24) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.strokeStyle = p.accent;
  g.lineWidth = 4;
  g.strokeRect(2, 2, W - 4, H - 4);
  g.fillStyle = p.accent;
  g.font = canvasFont(400, 16, "mono");
  g.fillText(`PROJECT ${p.index}`, 28, 44);
  g.fillStyle = "#ffffff";
  g.font = canvasFont(700, 30, "display");
  wrap(g, p.shortTitle, W - 56).forEach((l, i) => g.fillText(l, 28, 92 + i * 36));
  g.fillStyle = "rgba(236,233,245,0.65)";
  g.font = canvasFont(500, 15, "sans");
  wrap(g, p.kicker, W - 56).forEach((l, i) => g.fillText(l, 28, 150 + i * 20));
  const m = p.impact[0];
  g.fillStyle = p.accent;
  g.font = canvasFont(800, 54, "display");
  g.fillText(m.value, 28, 250);
  g.fillStyle = "rgba(236,233,245,0.75)";
  g.font = canvasFont(500, 14, "mono");
  g.fillText(m.label.toUpperCase(), 28, 282);
  g.fillStyle = "rgba(255,255,255,0.5)";
  g.fillText("CLICK TO OPEN ›", W - 170, H - 26);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Screen({ p, angle }: { p: Project; angle: number }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    let alive = true;
    let t: THREE.Texture | null = null;
    document.fonts.ready.then(() => {
      if (!alive) return;
      t = drawScreen(p);
      setTex(t);
    });
    return () => {
      alive = false;
      t?.dispose();
    };
  }, [p]);
  useFrame((state, dt) => {
    if (!ref.current) return;
    ref.current.position.y = 2.7 + Math.sin(state.clock.elapsedTime * 1.2 + angle * 3) * 0.15;
    const s = hover ? 1.12 : 1;
    ref.current.scale.lerp(new THREE.Vector3(s, s, s), 1 - Math.exp(-dt * 8));
  });
  return (
    <group rotation-y={angle}>
      <group ref={ref} position={[0, 2.7, 4.6]}>
        <mesh
          userData={{ project: p.id }}
          onPointerOver={() => setHover(true)}
          onPointerOut={() => setHover(false)}
        >
          <planeGeometry args={[2.9, 1.81]} />
          {tex ? <meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} /> : <meshBasicMaterial color="#0d0a18" />}
        </mesh>
        <mesh position-z={-0.02} raycast={() => null}>
          <planeGeometry args={[3.05, 1.96]} />
          <meshBasicMaterial color={p.accent} transparent opacity={hover ? 0.6 : 0.25} toneMapped={false} />
        </mesh>
        <mesh position={[0, -1.25, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
          <meshBasicMaterial color={p.accent} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function ProjectLabInner() {
  const hot = useZoneHot();
  const carousel = useRef<THREE.Group>(null);
  const knot = useRef<THREE.Mesh>(null);
  const glow = useGlow(hot, 1.4, 3);
  const angles = useMemo(() => projects.map((_, i) => (i - (projects.length - 1) / 2) * 0.95), []);

  useFrame((state, dt) => {
    if (carousel.current) carousel.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.35;
    if (knot.current) {
      knot.current.rotation.x += dt * 0.4;
      knot.current.rotation.y += dt * 0.6;
    }
  });

  return (
    <>
      {/* Hexagonal lab floor */}
      <mesh position-y={0.2}>
        <cylinderGeometry args={[4.6, 5, 0.4, 6]} />
        <meshStandardMaterial color="#120e1f" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position-y={0.41} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[3.9, 4.05, 6]} />
        <meshBasicMaterial color="#b26bff" toneMapped={false} />
      </mesh>
      {/* Glass research dome */}
      <mesh position-y={0.4} raycast={() => null}>
        <sphereGeometry args={[3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#6a3fd0" transparent opacity={0.12} roughness={0.1} metalness={0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position-y={0.4} raycast={() => null}>
        <sphereGeometry args={[3.62, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color="#b98bff" wireframe transparent opacity={0.18} />
      </mesh>
      {/* Experiment core */}
      <mesh position-y={0.9}>
        <cylinderGeometry args={[0.8, 1, 1, 6]} />
        <meshStandardMaterial color="#1a1430" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh ref={knot} position-y={2.6}>
        <torusKnotGeometry args={[0.7, 0.18, 128, 16]} />
        <meshStandardMaterial ref={glow} color="#ffffff" emissive="#9d5cff" emissiveIntensity={1.4} metalness={0.3} roughness={0.2} />
      </mesh>
      <Beam color="#b26bff" height={7} radius={0.9} position={[0, 1.4, 0]} opacity={0.08} />
      <group ref={carousel}>
        {projects.map((p, i) => (
          <Screen key={p.id} p={p} angle={angles[i]} />
        ))}
      </group>
    </>
  );
}

export default function ProjectLab() {
  return (
    <ZoneShell id="projects" labelY={8.4}>
      <ProjectLabInner />
    </ZoneShell>
  );
}
