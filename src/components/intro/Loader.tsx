"use client";

import { motion } from "framer-motion";
import { useStore } from "@/lib/store";

const STAGES = [
  { key: "fonts", label: "Typography" },
  { key: "engine", label: "3D engine" },
  { key: "scene", label: "World" },
] as const;

/** Honest loader: each tick reflects a real stage finishing, not a fake percentage. */
export default function Loader() {
  const loaded = useStore((s) => s.loaded);
  const done = STAGES.filter((s) => loaded[s.key]).length;
  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-end justify-center pb-[12vh] md:pb-[14vh]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.8 } }}
      aria-live="polite"
    >
      <div className="w-[min(320px,80vw)]">
        <div className="relative h-px w-full overflow-hidden bg-white/10">
          <motion.div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-violet via-violet-2 to-neon"
            animate={{ width: `${(done / STAGES.length) * 100}%` }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.div
            className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/70 to-transparent"
            animate={{ x: ["-4rem", "22rem"] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <div className="mt-4 flex justify-between font-mono text-[10px] tracking-[0.3em] text-muted">
          {STAGES.map((s) => (
            <span key={s.key} className={`transition-colors duration-500 ${loaded[s.key] ? "text-fg" : ""}`}>
              {loaded[s.key] ? "●" : "○"} {s.label.toUpperCase()}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
