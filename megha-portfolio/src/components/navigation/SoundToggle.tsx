"use client";

import { setSoundEnabled, sfx } from "@/lib/sound";
import { useStore } from "@/lib/store";

/** Visible sound switch. Off by default; turning it on is the user gesture that unlocks audio. */
export default function SoundToggle() {
  const on = useStore((s) => s.soundOn);
  const setSound = useStore((s) => s.setSound);
  return (
    <button
      type="button"
      onClick={() => {
        const next = !on;
        setSound(next);
        setSoundEnabled(next);
        if (next) setTimeout(() => sfx.click(), 50);
      }}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      className="glass inline-flex h-11 items-center gap-2 rounded-full px-4 hover:border-white/30"
    >
      <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="w-[2px] rounded-full bg-fg"
            style={{
              height: on ? undefined : 3,
              animation: on ? `eq 0.${7 + i}s ease-in-out ${i * 0.1}s infinite alternate` : "none",
            }}
          />
        ))}
      </span>
      <span className="font-mono text-[10px] tracking-[0.2em]">{on ? "SOUND ON" : "SOUND OFF"}</span>
      <style>{`@keyframes eq { from { height: 3px } to { height: 14px } }`}</style>
    </button>
  );
}
