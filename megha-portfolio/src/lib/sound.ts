/**
 * Procedural sound design with the Web Audio API – no audio files to download.
 * Everything is silent until the visitor turns sound on (a user gesture), which
 * also satisfies browser autoplay rules. Volumes are deliberately low.
 */

type Ambient = { stop: () => void };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambient: Ambient | null = null;
let enabled = false;
let lastTick = 0;

function ensure() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
  }
  return ctx;
}

function startAmbient() {
  const c = ensure();
  if (!c || !master || ambient) return;
  const out = c.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.11, c.currentTime + 3);
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  filter.Q.value = 0.6;
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 0.05;
  lfoGain.gain.value = 260;
  lfo.connect(lfoGain).connect(filter.frequency);
  // A soft, slightly detuned D-minor-ish pad.
  const freqs = [73.42, 110.0, 146.83, 174.61, 220.0];
  const oscs = freqs.map((f, i) => {
    const o = c.createOscillator();
    o.type = i % 2 ? "triangle" : "sine";
    o.frequency.value = f;
    o.detune.value = (i - 2) * 6;
    const g = c.createGain();
    g.gain.value = 0.16 / (i + 1);
    o.connect(g).connect(filter);
    o.start();
    return o;
  });
  filter.connect(out).connect(master);
  lfo.start();
  ambient = {
    stop: () => {
      const t = c.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 0.6);
      setTimeout(() => {
        oscs.forEach((o) => o.stop());
        lfo.stop();
        out.disconnect();
      }, 700);
    },
  };
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  const c = ensure();
  if (!c || !master) return;
  if (on) {
    void c.resume();
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.linearRampToValueAtTime(0.9, c.currentTime + 0.4);
    startAmbient();
  } else {
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.linearRampToValueAtTime(0, c.currentTime + 0.3);
    ambient?.stop();
    ambient = null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
  if (!enabled) return;
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noiseSweep(dur: number, from: number, to: number, vol: number) {
  if (!enabled) return;
  const c = ensure();
  if (!c || !master) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.2;
  const t = c.currentTime;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
  g.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start();
}

export const sfx = {
  click: () => {
    tone(880, 0.12, "sine", 0.08, 1320);
  },
  hover: () => {
    const now = performance.now();
    if (now - lastTick < 60) return;
    lastTick = now;
    tone(1760, 0.05, "sine", 0.025);
  },
  open: () => {
    tone(392, 0.35, "triangle", 0.06, 784);
    tone(587, 0.4, "sine", 0.04, 1174);
  },
  close: () => tone(660, 0.25, "triangle", 0.05, 330),
  portal: () => {
    noiseSweep(1.4, 200, 3200, 0.16);
    tone(110, 1.2, "sine", 0.1, 440);
  },
  pulse: () => {
    tone(140, 0.4, "sine", 0.14, 50);
    noiseSweep(0.4, 1200, 200, 0.06);
  },
};
