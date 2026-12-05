import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";

// Top-down shoreline in outlines only, in shades of the brand blue.
// Like a real shore, each wave line lives its own cycle:
//   out at sea (faint, nearly flat) → rushes up the sand (curvy, brightest)
//   → slides back slowly while fading.
// Every wave has its own speed and start time, so they overlap: one wave rushes
// in while the last is still pulling back, and they drift in and out of step.
// Drawn at the real screen width (1 unit = 1px), so nothing stretches.

const H = 120; // strip height in px
const REACH = 70; // how far up the sand the waves run (px from the top)

// Small seeded random so the shapes are the same on every render.
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function smooth(pts) {
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += ` Q${x0.toFixed(1)},${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)},${((y0 + y1) / 2).toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${last[0].toFixed(1)},${last[1].toFixed(1)}`;
}

// One wave's line at a given moment: y = where it is, amp = how curved.
// Same x positions for every shape, so the browser can morph between them.
// `shift` slides the ripples along the line, so morphing between shapes with
// different shifts makes the wave travel and wobble along its length.
function waveLine(xs, seed, y, amp, shift = 0) {
  const r = rng(seed);
  const p1 = r() * 6, p2 = r() * 6, w1 = 34 + r() * 16;
  return smooth(
    xs.map((x) => {
      const phase = x / w1 + shift + Math.sin(x / 120 + p1 + shift * 0.5) * 0.9;
      const scallop = Math.sqrt(Math.sin(phase) ** 2 + 0.12) * amp; // rounded tongues
      const sweep = Math.sin(x / 190 + p2 - shift * 0.4) * amp * 0.5; // long bend along the beach
      return [x, y - amp * 0.6 + scallop + sweep];
    })
  );
}

const WAVES = [
  // period (s), start offset (s), how far up it runs (px), stroke
  // + sway: its own sideways drift (px, seconds), and the direction its ripples travel
  { dur: 8.0, delay: 0.0, reach: 0, color: "#67e8f9", width: 1.6, sway: 14, swayDur: 5.3, dir: 1 },
  { dur: 8.9, delay: 2.3, reach: -8, color: "#22d3ee", width: 1.4, sway: 18, swayDur: 6.7, dir: -1 },
  { dur: 7.4, delay: 4.6, reach: -3, color: "#a5f3fc", width: 1.3, sway: 11, swayDur: 4.6, dir: 1 },
  { dur: 9.6, delay: 6.1, reach: -14, color: "#06b6d4", width: 1.2, sway: 20, swayDur: 7.9, dir: -1 },
  { dur: 8.4, delay: 1.2, reach: -20, color: "#0891b2", width: 1.1, sway: 15, swayDur: 5.9, dir: 1 },
];

export default function Shoreline({ className = "", style }) {
  const reduce = useReducedMotion();
  const [W, setW] = useState(400);
  useEffect(() => {
    const update = () => setW(Math.max(320, Math.min(2400, Math.round(window.innerWidth / 40) * 40)));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const waves = useMemo(() => {
    const xs = [];
    for (let x = -40; x <= W + 40; x += 8) xs.push(x); // extra width so swaying never shows an end
    return WAVES.map((w, i) => {
      const seed = 11 + i * 17;
      const top = REACH + w.reach;
      const d = w.dir;
      // the wave's journey: out at sea → building → rushing up → peak → sliding back → fading out.
      // Each step shifts the ripples a little further along, so the line keeps undulating.
      const shapes = [
        waveLine(xs, seed, 6, 4, 0),
        waveLine(xs, seed, top * 0.45, 9, 0.7 * d),
        waveLine(xs, seed, top - 4, 15, 1.4 * d),
        waveLine(xs, seed, top, 17, 2.0 * d),
        waveLine(xs, seed, top - 12, 11, 2.7 * d),
        waveLine(xs, seed, top - 26, 7, 3.4 * d),
      ];
      return {
        ...w,
        values: [...shapes, shapes[0]].join(";"),
        start: shapes[0],
        still: waveLine(xs, seed, top - 6, 12),
      };
    });
  }, [W]);

  // the far-off swell: two slow lines that just drift sideways
  const swell = useMemo(() => {
    const xs = [];
    for (let x = -60; x <= W + 60; x += 10) xs.push(x);
    return [waveLine(xs, 3, 14, 4), waveLine(xs, 5, 26, 5)];
  }, [W]);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} style={style} aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        {swell.map((d, i) => (
          <path
            key={`s${i}`}
            d={d}
            stroke="#0e7490"
            strokeOpacity={0.35}
            strokeWidth="1"
            style={reduce ? undefined : { animation: `wave-drift ${11 + i * 4}s ease-in-out infinite ${i ? "reverse" : ""}` }}
          />
        ))}

        {waves.map((w, i) =>
          reduce ? (
            <path key={i} d={w.still} stroke={w.color} strokeOpacity={0.5 - i * 0.07} strokeWidth={w.width} />
          ) : (
            <path key={i} d={w.start} stroke={w.color} strokeWidth={w.width} opacity="0">
              {/* in fast, back slow, rippling the whole way */}
              <animate
                attributeName="d"
                dur={`${w.dur}s`}
                begin={`-${w.delay}s`}
                repeatCount="indefinite"
                values={w.values}
                keyTimes="0;0.14;0.28;0.38;0.6;0.84;1"
                calcMode="spline"
                keySplines="0.3 0 0.6 1; 0.2 0.5 0.4 1; 0.2 0.6 0.4 1; 0.45 0 0.55 1; 0.4 0 0.6 1; 0.4 0 0.6 1"
              />
              <animate
                attributeName="opacity"
                dur={`${w.dur}s`}
                begin={`-${w.delay}s`}
                repeatCount="indefinite"
                values="0;0.5;0.85;0.9;0.6;0.3;0"
                keyTimes="0;0.14;0.28;0.38;0.6;0.84;1"
              />
              {/* its own sideways sway, out of step with the others */}
              <animateTransform
                attributeName="transform"
                type="translate"
                dur={`${w.swayDur}s`}
                begin={`-${w.delay}s`}
                repeatCount="indefinite"
                values={`0 0;${-w.sway} 0;0 0;${w.sway * 0.7} 0;0 0`}
                calcMode="spline"
                keyTimes="0;0.25;0.5;0.75;1"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1; 0.45 0 0.55 1"
              />
            </path>
          )
        )}
      </g>
    </svg>
  );
}
