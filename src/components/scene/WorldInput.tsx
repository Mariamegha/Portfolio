"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { setCursor } from "@/lib/cursor";
import { useStore } from "@/lib/store";
import { input } from "./rig";

const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"]);

/** Keyboard + mouse look + wheel zoom for the world. Only active while exploring. */
export default function WorldInput() {
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    const el = gl.domElement;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let pointerDown = false;
    const playing = () => {
      const s = useStore.getState();
      return s.phase === "world" && !s.activeZone && !s.menuOpen;
    };

    const isTyping = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      const k = e.key.toLowerCase();
      if (!playing()) return;
      if (MOVE_KEYS.has(k)) {
        input.keys.add(k);
        if (k.startsWith("arrow")) e.preventDefault();
      }
      if (k === " ") {
        e.preventDefault();
        if (!e.repeat) input.pulse = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase());
    const onBlur = () => input.keys.clear();

    const onPointerDown = (e: PointerEvent) => {
      if (useStore.getState().phase !== "world") return;
      pointerDown = true;
      downX = lastX = e.clientX;
      downY = lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      input.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      if (!pointerDown || !playing()) return;
      if (!input.dragging && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
        input.dragging = true;
        setCursor("drag");
      }
      if (input.dragging) {
        input.yaw -= (e.clientX - lastX) * 0.0055;
        input.pitch = Math.min(1.15, Math.max(0.16, input.pitch + (e.clientY - lastY) * 0.0035));
      }
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = () => {
      pointerDown = false;
      if (input.dragging) {
        input.dragging = false;
        setCursor("default");
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (!playing()) return;
      e.preventDefault();
      input.distance = Math.min(26, Math.max(7, input.distance + e.deltaY * 0.012));
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("wheel", onWheel);
    };
  }, [gl]);

  return null;
}
