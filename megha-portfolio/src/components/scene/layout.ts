import * as THREE from "three";
import type { ZoneId } from "@/data/portfolio";

/** World layout: where every zone sits on the island. Pure data, no React. */
export const ISLAND_RADIUS = 38;
export const PLAYER_RADIUS = 0.7;

export type ZoneLayout = {
  id: ZoneId;
  position: [number, number, number];
  /** Solid footprint the player can't drive through. */
  radius: number;
  /** Where the camera flies to when the zone is opened (relative to zone, rotated to face the centre). */
  focus: { distance: number; height: number; lookY: number };
};

const ring: { id: ZoneId; angle: number; r: number; radius: number; focus: ZoneLayout["focus"] }[] = [
  { id: "experience", angle: 0, r: 22, radius: 4.2, focus: { distance: 15, height: 7, lookY: 4.5 } },
  { id: "projects", angle: 51, r: 23, radius: 4.6, focus: { distance: 13, height: 5.5, lookY: 2.6 } },
  { id: "skills", angle: 103, r: 22, radius: 3.6, focus: { distance: 13, height: 5, lookY: 3.2 } },
  { id: "achievements", angle: 154, r: 23, radius: 4.4, focus: { distance: 13, height: 6, lookY: 2 } },
  { id: "coding", angle: 206, r: 22, radius: 3.8, focus: { distance: 13, height: 6, lookY: 2.8 } },
  { id: "education", angle: 257, r: 23, radius: 3.8, focus: { distance: 13, height: 5.5, lookY: 2.6 } },
  { id: "contact", angle: 309, r: 22, radius: 3.6, focus: { distance: 12, height: 3.5, lookY: 3.2 } },
];

export const ZONES: ZoneLayout[] = ring.map(({ id, angle, r, radius, focus }) => {
  const a = THREE.MathUtils.degToRad(angle);
  return { id, position: [Math.sin(a) * r, 0, -Math.cos(a) * r], radius, focus };
});

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<ZoneId, ZoneLayout>;

/** Y rotation that makes a zone's front face the island centre. */
export function faceCentre(p: [number, number, number]) {
  return Math.atan2(-p[0], -p[2]);
}

export const ZONE_ANGLES = ring.map((r) => THREE.MathUtils.degToRad(r.angle));

/** Deterministic pseudo-random for stable procedural layouts. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
