"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { codingProfiles } from "@/data/portfolio";
import { useStore } from "@/lib/store";
import { ZoneShell, canvasFont, useZoneHot } from "./ZoneShell";

const CODE = [
  "class Solution {",
  "  int maxProfit(vector<int>& p) {",
  "    int best = 0, lo = INT_MAX;",
  "    for (int x : p) {",
  "      lo = min(lo, x);",
  "      best = max(best, x - lo);",
  "    }",
  "    return best;",
  "  }",
  "};",
  "",
  "def shortest_path(graph, src):",
  "    dist = {src: 0}",
  "    pq = [(0, src)]",
  "    while pq:",
  "        d, u = heappop(pq)",
  "        for v, w in graph[u]:",
  "            if d + w < dist.get(v, inf):",
  "                dist[v] = d + w",
  "                heappush(pq, (d + w, v))",
  "    return dist",
];

function Terminal() {
  const canvas = useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 320;
    return c;
  }, []);
  const tex = useMemo(() => {
    if (!canvas) return null;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [canvas]);
  const state = useRef({ chars: 0, last: 0 });
  useEffect(() => () => tex?.dispose(), [tex]);

  useFrame((s) => {
    if (!canvas || !tex) return;
    const now = s.clock.elapsedTime;
    if (now - state.current.last < 0.05) return;
    state.current.last = now;
    const total = CODE.join("\n").length;
    state.current.chars = (state.current.chars + 2) % (total + 60);
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#07060d";
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = "#151226";
    g.fillRect(0, 0, 512, 26);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(16 + i * 18, 13, 5, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = "rgba(255,255,255,0.45)";
    g.font = canvasFont(400, 12, "mono");
    g.fillText("practice.cpp — daily problem solving", 80, 17);
    let remaining = state.current.chars;
    const lines = CODE;
    const visible = 13;
    let lineIdx = 0;
    let shown: string[] = [];
    for (const l of lines) {
      if (remaining <= 0) break;
      shown.push(l.slice(0, remaining));
      remaining -= l.length + 1;
      lineIdx++;
    }
    if (shown.length > visible) shown = shown.slice(shown.length - visible);
    g.font = canvasFont(400, 15, "mono");
    shown.forEach((l, i) => {
      g.fillStyle = "rgba(255,255,255,0.25)";
      g.fillText(String(lineIdx - shown.length + i + 1).padStart(2, " "), 12, 52 + i * 21);
      g.fillStyle = /^\s*(class|def|for|while|if|return|int)\b/.test(l) ? "#c792ff" : /[=<>]/.test(l) ? "#8fdcff" : "#e8e6f0";
      g.fillText(l, 44, 52 + i * 21);
    });
    if (Math.floor(now * 2) % 2 === 0) {
      const last = shown[shown.length - 1] ?? "";
      g.fillStyle = "#36e2c4";
      g.fillRect(44 + g.measureText(last).width + 2, 52 + (shown.length - 1) * 21 - 13, 8, 16);
    }
    tex.needsUpdate = true;
  });

  if (!tex) return null;
  return (
    <group position={[0, 3.3, -1.8]}>
      <mesh>
        <planeGeometry args={[4.2, 2.62]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position-z={-0.03} raycast={() => null}>
        <planeGeometry args={[4.36, 2.78]} />
        <meshBasicMaterial color="#36e2c4" transparent opacity={0.35} toneMapped={false} />
      </mesh>
      <mesh position={[0, -1.75, -0.05]} raycast={() => null}>
        <boxGeometry args={[0.15, 1.2, 0.15]} />
        <meshStandardMaterial color="#1a1528" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Pillars() {
  const hot = useZoneHot();
  const phase = useStore((s) => s.phase);
  const anyActive = useStore((s) => s.activeZone !== null);
  const max = Math.max(...codingProfiles.map((p) => p.primary.value));
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const grow = useRef(0);

  useFrame((_, dt) => {
    grow.current = Math.min(1, grow.current + dt * (hot ? 1.2 : 0.4));
    refs.current.forEach((m, i) => {
      if (!m) return;
      const h = (codingProfiles[i].primary.value / max) * 4.6 * (0.25 + 0.75 * grow.current);
      m.scale.y = h;
      m.position.y = 0.3 + h / 2;
    });
  });

  return (
    <group position={[0, 0, 1.1]}>
      {codingProfiles.map((p, i) => {
        const x = (i - (codingProfiles.length - 1) / 2) * 1.3;
        const h = (p.primary.value / max) * 4.6;
        return (
          <group key={p.id} position-x={x}>
            <mesh ref={(m) => void (refs.current[i] = m)} raycast={() => null}>
              <boxGeometry args={[0.7, 1, 0.7]} />
              <meshStandardMaterial color="#120f1f" emissive={p.color} emissiveIntensity={hot ? 1.1 : 0.55} metalness={0.4} roughness={0.3} transparent opacity={0.92} />
            </mesh>
            {phase === "world" && !anyActive && hot && (
              <Html position={[0, h + 0.9, 0]} center distanceFactor={9} style={{ pointerEvents: "none" }}>
                <div className="whitespace-nowrap text-center">
                  <div className="font-display text-[13px] font-bold" style={{ color: p.color }}>
                    {p.primary.value}
                    {p.primary.suffix}
                  </div>
                  <div className="font-mono text-[9px] tracking-widest text-white/80">{p.platform.toUpperCase()}</div>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function CodingArena() {
  return (
    <ZoneShell id="coding" labelY={7.4}>
      <mesh position-y={0.15}>
        <boxGeometry args={[6.6, 0.3, 5.6]} />
        <meshStandardMaterial color="#100e1a" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position-y={0.31} rotation-x={-Math.PI / 2} raycast={() => null}>
        <planeGeometry args={[6.2, 5.2]} />
        <meshBasicMaterial color="#36e2c4" wireframe transparent opacity={0.12} />
      </mesh>
      <Terminal />
      <Pillars />
    </ZoneShell>
  );
}
