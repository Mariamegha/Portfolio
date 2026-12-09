/** Tiny pub/sub so both DOM and 3D objects can drive the custom cursor. */
export type CursorMode = "default" | "hover" | "explore" | "drag" | "text";
type Listener = (mode: CursorMode, label: string | null) => void;

const listeners = new Set<Listener>();
let current: CursorMode = "default";
let currentLabel: string | null = null;

export function setCursor(mode: CursorMode, label: string | null = null) {
  if (mode === current && label === currentLabel) return;
  current = mode;
  currentLabel = label;
  listeners.forEach((l) => l(mode, label));
}

export function onCursor(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
