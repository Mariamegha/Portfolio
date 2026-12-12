"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useStore } from "@/lib/store";

/*
 * The real statue: public/models/megha-statue.glb (source: assets/3d/megha-statue.blend).
 * Skinned on a 6-bone spine chain with a looping "Idle" clip (breathing, sway, look-around).
 * The material is upgraded at load to a polished statue finish with a violet fresnel rim
 * whose colour follows the scene lighting; a soft light follows the pointer.
 */

type Props = {
  url: string;
  /** Target height in scene units; the model is scaled to it and grounded at y = 0. */
  height: number;
  rotationY?: number;
  /** Rim colour driven by the parent (scroll / zone). Mutated in place, read every frame. */
  rim?: THREE.Color;
};

const RIM_DEFAULT = new THREE.Color("#8f86ff");

function statueMaterial(src: THREE.MeshStandardMaterial, rimUniform: { value: THREE.Color }, strength: { value: number }) {
  // Standard (not Physical) material: the cheapest lit shader that still reads as a
  // polished statue. The violet fresnel rim below supplies the "glow" the clearcoat used to.
  const m = new THREE.MeshStandardMaterial({
    map: src.map,
    normalMap: src.normalMap ?? null,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.78, // matte fabric/skin: no blown-out hotspots up close
    metalness: 0,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = rimUniform;
    shader.uniforms.uRimStrength = strength;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;\nuniform float uRimStrength;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float fres = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 4.0);
        totalEmissiveRadiance += uRim * fres * uRimStrength;`,
      );
  };
  return m;
}

export default function MeghaStatue({ url, height, rotationY = 0, rim }: Props) {
  const { scene, animations } = useGLTF(url);
  const root = useRef<THREE.Group>(null);
  const pointerLight = useRef<THREE.PointLight>(null);
  const rimUniform = useMemo(() => ({ value: new THREE.Color().copy(rim ?? RIM_DEFAULT) }), [rim]);
  const rimStrength = useMemo(() => ({ value: 0.35 }), []);

  const model = useMemo(() => {
    const c = cloneSkinned(scene) as THREE.Group;
    c.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.raycast = () => null; // the statue never steals clicks from the cards / ground
      mesh.frustumCulled = false; // skinned bounds don't follow the pose
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mm) => statueMaterial(mm as THREE.MeshStandardMaterial, rimUniform, rimStrength));
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
    });
    // Scale to the requested height and stand it on y = 0.
    const box = new THREE.Box3().setFromObject(c);
    const size = box.getSize(new THREE.Vector3());
    const s = height / (size.y || 1);
    c.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(c);
    const ctr = b2.getCenter(new THREE.Vector3());
    c.position.set(-ctr.x, -b2.min.y, -ctr.z);
    return c;
  }, [scene, height, rimUniform, rimStrength]);

  useEffect(
    () => () =>
      model.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
      }),
    [model],
  );

  const { actions } = useAnimations(animations, root);
  const reducedMotion = useStore((s) => s.reducedMotion);
  useEffect(() => {
    const idle = actions.Idle ?? Object.values(actions)[0];
    if (!idle) return;
    if (reducedMotion) {
      idle.stop();
      return;
    }
    idle.reset().fadeIn(0.8).play();
    return () => void idle.fadeOut(0.4);
  }, [actions, reducedMotion]);

  useFrame((state, dt) => {
    if (rim) rimUniform.value.lerp(rim, 1 - Math.exp(-dt * 3));
    rimStrength.value = 0.32 + Math.sin(state.clock.elapsedTime * 0.9) * 0.08;
    // Pointer-follow light: a soft key that slides across the front of the statue.
    const l = pointerLight.current;
    if (l) {
      const tx = state.pointer.x * height * 0.55;
      const ty = height * (0.62 + state.pointer.y * 0.3);
      l.position.x += (tx - l.position.x) * (1 - Math.exp(-dt * 4));
      l.position.y += (ty - l.position.y) * (1 - Math.exp(-dt * 4));
    }
  });

  return (
    <group ref={root} rotation-y={rotationY}>
      <primitive object={model} />
      <pointLight ref={pointerLight} position={[0, height * 0.62, height * 0.75]} intensity={height * 0.9} distance={height * 1.8} decay={2} color="#ffe6d2" />
    </group>
  );
}

export function preloadStatue(url: string) {
  useGLTF.preload(url);
}
