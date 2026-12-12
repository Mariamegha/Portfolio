"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { INTRO_CENTER } from "./IntroCore";
import { ZONE_BY_ID } from "./layout";
import { input, intro, player } from "./rig";

const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();
const look = new THREE.Vector3(0, 62, 0);
const tmp = new THREE.Vector3();

function followPosition(out: THREE.Vector3, yawOffset = 0) {
  const yaw = input.yaw + yawOffset;
  const d = input.distance;
  out.set(
    player.position.x + Math.sin(yaw) * Math.cos(input.pitch) * d,
    Math.sin(input.pitch) * d + 1,
    player.position.z + Math.cos(yaw) * Math.cos(input.pitch) * d,
  );
  return out;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** One camera, many moods: intro hover, cinematic dive, third-person follow, zone focus, portfolio orbit. */
export default function CameraRig() {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]), []);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const cam = state.camera;
    const s = useStore.getState();
    const t = state.clock.elapsedTime;
    let damp = 1 - Math.exp(-dt * 3.2);
    const px = s.reducedMotion ? 0 : input.pointer.x;
    const py = s.reducedMotion ? 0 : input.pointer.y;

    if (s.phase === "loading" || s.phase === "intro") {
      desiredPos.set(INTRO_CENTER.x + px * 1.6, INTRO_CENTER.y + py * 1.0, INTRO_CENTER.z + 17 - intro.converge * 3);
      desiredLook.copy(INTRO_CENTER);
    } else if (s.phase === "entering") {
      const k = ease(intro.dive);
      followPosition(tmp);
      curve.points[0].set(INTRO_CENTER.x, INTRO_CENTER.y, INTRO_CENTER.z + 14);
      curve.points[1].set(INTRO_CENTER.x, INTRO_CENTER.y - 6, INTRO_CENTER.z + 2);
      curve.points[2].set(tmp.x * 0.4, 30, tmp.z + 26);
      curve.points[3].copy(tmp);
      curve.getPoint(k, desiredPos);
      desiredLook.lerpVectors(INTRO_CENTER, player.position, Math.min(1, k * 1.4));
      damp = 1 - Math.exp(-dt * 12);
    } else if (s.phase === "world") {
      if (s.activeZone === "about") {
        // Close, low, heroic angle on the statue; framed left of the panel on wide screens.
        const w = window.innerWidth;
        const fx = player.position.x;
        const fz = player.position.z;
        const fl = Math.hypot(fx, fz) || 1;
        const nx = fx / fl;
        const nz = fz / fl;
        desiredPos.set(nx * 9.5, 3.2, nz * 9.5);
        const shift = w > 900 ? 3 : 0;
        desiredLook.set(-nz * shift * -1, w > 900 ? 4.4 : 3, nx * shift * -1);
        damp = 1 - Math.exp(-dt * 2.4);
      } else if (s.activeZone) {
        const z = ZONE_BY_ID[s.activeZone];
        const [zx, , zz] = z.position;
        const len = Math.hypot(zx, zz);
        // Stand between the zone and the centre. On wide screens aim to the right of the zone so it
        // sits in the left half of the frame, clear of the side panel.
        const nx = -zx / len;
        const nz = -zz / len;
        const w = window.innerWidth;
        const shift = w > 900 ? z.focus.distance * 0.34 : 0;
        const lift = w <= 900 ? -z.focus.distance * 0.22 : 0; // mobile: bottom sheet → push zone up
        desiredPos.set(zx + nx * z.focus.distance, z.focus.height, zz + nz * z.focus.distance);
        desiredLook.set(zx + nz * shift, z.focus.lookY + lift, zz - nx * shift);
        damp = 1 - Math.exp(-dt * 2.4);
      } else {
        followPosition(desiredPos, input.dragging ? 0 : px * 0.12);
        desiredPos.y += input.dragging ? 0 : py * 0.6;
        desiredLook.set(player.position.x, 1.4, player.position.z);
        // While dragging the camera tracks the hand closely; otherwise it glides.
        damp = 1 - Math.exp(-dt * (input.dragging ? 14 : 4.5));
      }
    } else {
      // Portfolio hero: the statue is the anchor. Scrolling swings the camera from a
      // close, low hero angle to a high, wide orbit; the mouse adds subtle parallax.
      const p = s.scroll;
      const idle = s.reducedMotion ? 0 : Math.sin(t * 0.15) * 0.12;
      const a = 0.35 + idle + p * 2.4 + px * 0.08;
      const r = 12.5 + p * 16;
      const h = 3.4 + p * 13 + py * 0.6;
      desiredPos.set(Math.sin(a) * r, h, Math.cos(a) * r);
      // Frame the statue on the right of wide screens (hero copy sits on the left).
      const shift = window.innerWidth > 900 ? 3.4 * (1 - p) : 0;
      desiredLook.set(-Math.cos(a) * shift, 4.2 - p * 2.5, Math.sin(a) * shift);
      damp = 1 - Math.exp(-dt * 2.2);
    }

    cam.position.lerp(desiredPos, damp);
    look.lerp(desiredLook, damp);
    cam.lookAt(look);
  });

  return null;
}
