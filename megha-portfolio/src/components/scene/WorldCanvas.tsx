"use client";

import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor, Preload } from "@react-three/drei";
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
  const lite = useStore((s) => s.lite);
  const setEnv = useStore((s) => s.setEnv);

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
        dpr={quality === "high" ? (lite ? [1, 1.25] : [1, 1.6]) : [0.75, 1.1]}
        gl={{
          // The post-processing pass renders offscreen, so canvas MSAA would be wasted work.
          antialias: quality !== "high",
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
        {/* Sustained low frame rate → drop to the light renderer (no post-processing). */}
        {/* Only judged while actually viewing (not during loading/intro shader warm-up). */}
        {(phase === "world" || phase === "portfolio") && !paused && (
          <PerformanceMonitor
            ms={400}
            iterations={10}
            bounds={() => [28, 55]}
            flipflops={2}
            onDecline={() => {
              if (document.visibilityState === "visible") setEnv({ quality: "low", lite: true });
            }}
          />
        )}
      </Canvas>
    </div>
  );
}
