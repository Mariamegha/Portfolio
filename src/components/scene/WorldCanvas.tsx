"use client";

import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, Preload } from "@react-three/drei";
import { Suspense, useEffect } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import World from "./World";

/** Lazy-loaded entry point for everything WebGL. */
export default function WorldCanvas() {
  const quality = useStore((s) => s.quality);
  const phase = useStore((s) => s.phase);
  const heroVisible = useStore((s) => s.heroVisible);
  const markLoaded = useStore((s) => s.markLoaded);

  useEffect(() => markLoaded("engine"), [markLoaded]);

  // Pause rendering entirely when the world is scrolled out of view in portfolio mode.
  const paused = phase === "portfolio" && !heroVisible;

  return (
    <div
      className="fixed inset-0 z-0 transition-opacity duration-700"
      style={{ opacity: paused ? 0 : 1 }}
      aria-hidden={phase !== "world"}
    >
      <Canvas
        frameloop={paused ? "never" : "always"}
        dpr={quality === "high" ? [1, 1.75] : [0.75, 1.25]}
        gl={{
          antialias: quality === "high",
          powerPreference: "high-performance",
          alpha: false,
          stencil: false,
        }}
        camera={{ fov: 50, near: 0.1, far: 600, position: [0, 62, 16] }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          scene.background = new THREE.Color("#040308");
        }}
      >
        <Suspense fallback={null}>
          <World />
          <Preload all />
        </Suspense>
        <AdaptiveDpr pixelated={false} />
      </Canvas>
    </div>
  );
}
