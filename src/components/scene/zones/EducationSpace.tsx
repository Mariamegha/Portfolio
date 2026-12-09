"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { degreeProgress } from "@/lib/dates";
import { ZoneShell, useGlow, useZoneHot } from "./ZoneShell";

function EducationSpaceInner() {
  const hot = useZoneHot();
  const cap = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const progress = useMemo(() => degreeProgress(), []);
  const glow = useGlow(hot, 1.2, 2.6);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (cap.current) {
      cap.current.rotation.y = t * 0.5;
      cap.current.position.y = 4.6 + Math.sin(t * 1.3) * 0.18;
    }
    if (rings.current) rings.current.rotation.z = Math.sin(t * 0.4) * 0.08;
  });

  return (
    <>
      {/* Stepped amphitheatre */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position-y={0.15 + i * 0.3}>
          <cylinderGeometry args={[3.6 - i * 0.9, 3.7 - i * 0.9, 0.3, 48]} />
          <meshStandardMaterial color={i === 2 ? "#1a1630" : "#110e1c"} metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      <mesh position-y={0.92} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[1.75, 1.85, 48]} />
        <meshBasicMaterial color="#7b8cff" toneMapped={false} />
      </mesh>
      {/* Degree timeline ring: full track + completed arc */}
      <group ref={rings} position-y={4.6}>
        <mesh raycast={() => null}>
          <torusGeometry args={[2.3, 0.04, 8, 160]} />
          <meshBasicMaterial color="#2a2645" />
        </mesh>
        <mesh rotation-z={Math.PI / 2} scale={[-1, 1, 1]} raycast={() => null}>
          <torusGeometry args={[2.3, 0.08, 10, 160, Math.PI * 2 * progress]} />
          <meshBasicMaterial color="#9fb0ff" toneMapped={false} />
        </mesh>
        {[0, 0.25, 0.5, 0.75].map((f) => {
          const a = Math.PI / 2 - f * Math.PI * 2;
          return (
            <mesh key={f} position={[Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0]} raycast={() => null}>
              <sphereGeometry args={[0.1, 12, 12]} />
              <meshBasicMaterial color={f <= progress ? "#ffffff" : "#4a4570"} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      {/* Graduation cap */}
      <group ref={cap} position-y={4.6}>
        <mesh rotation-y={Math.PI / 4}>
          <boxGeometry args={[1.6, 0.08, 1.6]} />
          <meshStandardMaterial ref={glow} color="#1b1733" metalness={0.6} roughness={0.3} emissive="#7b8cff" emissiveIntensity={1.2} />
        </mesh>
        <mesh position-y={-0.3}>
          <cylinderGeometry args={[0.55, 0.6, 0.5, 24]} />
          <meshStandardMaterial color="#141127" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0.62, -0.25, 0.62]} raycast={() => null}>
          <cylinderGeometry args={[0.02, 0.02, 0.55, 6]} />
          <meshBasicMaterial color="#ffd166" toneMapped={false} />
        </mesh>
        <mesh position={[0.62, -0.55, 0.62]} raycast={() => null}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshBasicMaterial color="#ffd166" toneMapped={false} />
        </mesh>
      </group>
      {/* Open book pages on the top step */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.42, 1.05, 0.3]} rotation={[-Math.PI / 2 + 0.15, s * 0.25, 0]}>
          <planeGeometry args={[0.8, 1.05]} />
          <meshStandardMaterial color="#e6e8ff" emissive="#9fb0ff" emissiveIntensity={0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </>
  );
}

export default function EducationSpace() {
  return (
    <ZoneShell id="education" labelY={8.2}>
      <EducationSpaceInner />
    </ZoneShell>
  );
}
