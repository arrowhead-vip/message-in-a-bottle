import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

// Soft sea waves, generated in the browser (no audio file): filtered noise
// that swells and fades on the same 7-second rhythm as the shore animation.
// Off by default; the choice is remembered on this device.

const KEY = "mib-sound";
const CYCLE = 7; // seconds, matches the shore-wash animation
const VOLUME = 0.22;

function makeNoise(ctx, seconds = 6) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // brown-ish noise: deep and soft
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    // tilt the end back to zero so the loop point doesn't click
    const end = data[len - 1];
    for (let i = 0; i < len; i++) data[i] -= (end * i) / (len - 1);
  }
  return buf;
}

function createSea() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const noise = ctx.createBufferSource();
  noise.buffer = makeNoise(ctx);
  noise.loop = true;

  // body of the wave
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 420;
  const swell = ctx.createGain();
  swell.gain.value = 0.55;

  // the hiss of foam as it rushes up the sand
  const hiss = ctx.createBiquadFilter();
  hiss.type = "bandpass";
  hiss.frequency.value = 2400;
  hiss.Q.value = 0.6;
  const hissGain = ctx.createGain();
  hissGain.gain.value = 0.05;

  noise.connect(low).connect(swell).connect(master);
  noise.connect(hiss).connect(hissGain).connect(master);

  // one slow wave every CYCLE seconds, moving volume and brightness together
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 1 / CYCLE;
  const toSwell = ctx.createGain();
  toSwell.gain.value = 0.45;
  const toFilter = ctx.createGain();
  toFilter.gain.value = 260;
  const toHiss = ctx.createGain();
  toHiss.gain.value = 0.05;
  lfo.connect(toSwell).connect(swell.gain);
  lfo.connect(toFilter).connect(low.frequency);
  lfo.connect(toHiss).connect(hissGain.gain);

  noise.start();
  lfo.start();
  return { ctx, master };
}

export default function SoundToggle() {
  const [on, setOn] = useState(false);
  const sea = useRef(null);

  const fadeTo = (value, seconds) => {
    const s = sea.current;
    if (!s) return;
    const t = s.ctx.currentTime;
    s.master.gain.cancelScheduledValues(t);
    s.master.gain.setValueAtTime(s.master.gain.value, t);
    s.master.gain.linearRampToValueAtTime(value, t + seconds);
  };

  const start = async () => {
    if (!sea.current) sea.current = createSea();
    if (sea.current.ctx.state === "suspended") await sea.current.ctx.resume();
    fadeTo(VOLUME, 2);
  };

  const stop = () => fadeTo(0, 1);

  // Remembered "on": browsers only allow sound after a tap, so start on the first one.
  useEffect(() => {
    let saved = false;
    try {
      saved = localStorage.getItem(KEY) === "on";
    } catch {
      /* ignore */
    }
    if (!saved) return;
    setOn(true);
    const kick = () => start().catch(() => {});
    window.addEventListener("pointerdown", kick, { once: true });
    return () => window.removeEventListener("pointerdown", kick);
  }, []);

  // Quiet while the app is in the background.
  useEffect(() => {
    const onVis = () => {
      const s = sea.current;
      if (!s) return;
      if (document.hidden) s.ctx.suspend();
      else if (on) s.ctx.resume();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [on]);

  useEffect(() => () => sea.current?.ctx.close(), []);

  const toggle = async () => {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(KEY, next ? "on" : "off");
    } catch {
      /* ignore */
    }
    if (next) await start().catch(() => {});
    else stop();
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Sea sounds"
      onClick={toggle}
      className={cn(
        "flex items-center gap-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 px-3 py-1.5 text-xs transition-colors hover:bg-white/10",
        on ? "text-cyan-100" : "text-cyan-100/60"
      )}
    >
      {on ? <Volume2 className="w-3.5 h-3.5 text-cyan-200" /> : <VolumeX className="w-3.5 h-3.5" />}
      <span className="hidden sm:inline">Sea sounds</span>
    </button>
  );
}
