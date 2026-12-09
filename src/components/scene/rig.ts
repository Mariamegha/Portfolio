import * as THREE from "three";

/**
 * Mutable, frame-rate state shared between the scene and the DOM HUD.
 * Deliberately outside React so per-frame updates never trigger re-renders.
 */
export const input = {
  keys: new Set<string>(),
  /** Touch joystick vector, x = right, y = forward, both -1..1. */
  joy: new THREE.Vector2(),
  /** Click-to-move destination on the ground. */
  target: null as THREE.Vector3 | null,
  /** Zone to open on arrival when travelling via click / minimap. */
  arriveZone: null as string | null,
  pulse: false,
  /** Camera orbit controlled by mouse drag / pointer. */
  yaw: 0,
  pitch: 0.42,
  distance: 13,
  pointer: new THREE.Vector2(),
  dragging: false,
};

export const player = {
  position: new THREE.Vector3(0, 0, 9),
  velocity: new THREE.Vector3(),
  heading: Math.PI,
};

/** Values animated by the intro GSAP timeline and read inside useFrame. */
export const intro = {
  particles: 0, // 0 → scattered & hidden, 1 → visible
  converge: 0, // 0 → scattered, 1 → collapsed into the core
  core: 0, // glow intensity of the central light
  explode: 0, // burst on entering the world
  dive: 0, // camera flight from intro to the island
};

export function resetInput() {
  input.keys.clear();
  input.joy.set(0, 0);
  input.target = null;
  input.arriveZone = null;
}
