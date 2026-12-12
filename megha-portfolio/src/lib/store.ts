import { create } from "zustand";
import type { PanelId, ZoneId } from "@/data/portfolio";

export type Phase = "loading" | "intro" | "entering" | "world" | "portfolio";
export type Quality = "high" | "low";

type State = {
  phase: Phase;
  quality: Quality;
  reducedMotion: boolean;
  isTouch: boolean;
  webgl: boolean;
  /** Integrated / mobile GPU: lighter render settings at the same visual design. */
  lite: boolean;
  /** Loading stages that have actually completed. */
  loaded: { fonts: boolean; engine: boolean; scene: boolean };
  soundOn: boolean;
  activeZone: PanelId | null;
  nearZone: ZoneId | null;
  focusProject: string | null;
  menuOpen: boolean;
  showHelp: boolean;
  heroVisible: boolean;
  /** Hero scroll progress 0..1 in portfolio mode (read per-frame via getState). */
  scroll: number;
  setPhase: (p: Phase) => void;
  setEnv: (e: Partial<Pick<State, "quality" | "reducedMotion" | "isTouch" | "webgl" | "lite">>) => void;
  markLoaded: (k: keyof State["loaded"]) => void;
  setSound: (on: boolean) => void;
  openZone: (z: PanelId | null, project?: string | null) => void;
  setNearZone: (z: ZoneId | null) => void;
  setMenu: (o: boolean) => void;
  setHelp: (o: boolean) => void;
  setHeroVisible: (v: boolean) => void;
};

export const useStore = create<State>((set) => ({
  phase: "loading",
  scroll: 0,
  quality: "high",
  reducedMotion: false,
  isTouch: false,
  webgl: true,
  lite: false,
  loaded: { fonts: false, engine: false, scene: false },
  soundOn: false,
  activeZone: null,
  nearZone: null,
  focusProject: null,
  menuOpen: false,
  showHelp: true,
  heroVisible: true,
  setPhase: (phase) => set({ phase }),
  setEnv: (e) => set(e),
  markLoaded: (k) => set((s) => (s.loaded[k] ? s : { loaded: { ...s.loaded, [k]: true } })),
  setSound: (soundOn) => set({ soundOn }),
  openZone: (activeZone, project = null) => set({ activeZone, focusProject: project, menuOpen: false }),
  setNearZone: (nearZone) => set((s) => (s.nearZone === nearZone ? s : { nearZone })),
  setMenu: (menuOpen) => set({ menuOpen }),
  setHelp: (showHelp) => set({ showHelp }),
  setHeroVisible: (heroVisible) => set((s) => (s.heroVisible === heroVisible ? s : { heroVisible })),
}));
