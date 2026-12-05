import { useEffect, useMemo, useState } from "react";

// Top-down shoreline: sea at the top, a foamy wave edge, a band of
// wet sand, then dry sand fading into the page. The foam washes in and out.
// Drawn full screen width, with no box around it.

const EDGE = 64; // where the foam edge sits (px from the top of the 120px strip)

// Small seeded random so the foam looks the same on every render.
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// A bent, scalloped edge like a wave washing onto sand: rounded tongues of foam
// reaching down onto the sand, with sharp points between them, of uneven sizes.
function edgePoints(seed, W, y, amp, step) {
  const r = rng(seed);
  const pts = [];
  const p1 = r() * 6, p2 = r() * 6;
  for (let x = -10; x <= W + 10; x += step * (0.7 + r() * 0.6)) {
    // the phase speeds up and slows down so scallops vary in width
    const phase = x / 21 + Math.sin(x / 90 + p1) * 1.2;
    const scallop = Math.abs(Math.sin(phase)) * amp; // rounded tongues, cusps between
    const sweep = Math.sin(x / 170 + p2) * amp * 0.4; // a long, slow bend along the beach
    pts.push([x, y - amp * 0.5 + scallop + sweep + (r() - 0.5) * amp * 0.12]);
  }
  return pts;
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

export default function Shoreline({ className = "", style }) {
  // Draw at the real screen width (1 unit = 1px) so the foam never stretches.
  const [W, setW] = useState(400);
  useEffect(() => {
    const update = () => setW(Math.max(320, Math.min(2400, Math.round(window.innerWidth / 40) * 40)));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const g = useMemo(() => {
    const edge = edgePoints(7, W, EDGE, 22, 3);
    const edgePath = smooth(edge);
    const water = `${edgePath} L${W + 10},-10 L-10,-10 Z`;
    // wet band: from just under the foam down to a wavy line; follows the foam's shape
    const lower = edge.map(([x, y]) => [x, y + 14 + Math.sin(x / 40) * 4]).reverse();
    const wet = `${smooth(edge.map(([x, y]) => [x, y + 2]))} L${lower[0][0].toFixed(1)},${lower[0][1].toFixed(1)} ${smooth(lower).replace(/^M/, "L")} Z`;
    const inner = [
      // foam lines behind the edge follow the same bends, smaller further out
      smooth(edge.map(([x, y]) => [x, EDGE - 10 + (y - EDGE) * 0.75])),
      smooth(edge.map(([x, y]) => [x, EDGE - 24 + (y - EDGE) * 0.5 + Math.sin(x / 33) * 3])),
      smooth(edge.map(([x, y]) => [x, EDGE - 40 + (y - EDGE) * 0.3 + Math.sin(x / 51) * 4])),
    ];
    return { edgePath, water, wet, inner };
  }, [W]);

  return (
    <svg
      viewBox={`0 0 ${W} 120`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sl-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e7490" stopOpacity="0" />
          <stop offset="0.55" stopColor="#0e7490" stopOpacity="0.28" />
          <stop offset="1" stopColor="#67e8f9" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="sl-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d6b47f" stopOpacity="0" />
          <stop offset="0.4" stopColor="#d6b47f" stopOpacity="0.08" />
          <stop offset="0.6" stopColor="#d6b47f" stopOpacity="0.14" />
          <stop offset="1" stopColor="#d6b47f" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sl-wet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a47a48" stopOpacity="0.28" />
          <stop offset="1" stopColor="#a47a48" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      {/* dry sand fading into the page */}
      <rect x="-10" y="0" width={W + 20} height="120" fill="url(#sl-sand)" />

      {/* wet sand left behind by the last wave */}
      <path d={g.wet} fill="url(#sl-wet)" style={{ animation: "shore-wet 7s ease-in-out infinite" }} />

      {/* the wave: water, foam lines and the foam edge wash in and out together */}
      <g style={{ animation: "shore-wash 7s ease-in-out infinite" }}>
        <path d={g.water} fill="url(#sl-water)" />
        {g.inner.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke="#ecfeff"
            strokeOpacity={0.35 - i * 0.08}
            strokeWidth={1.2 - i * 0.2}
           
          />
        ))}
        {/* foam edge: a soft wide line under a crisp one */}
        <path d={g.edgePath} fill="none" stroke="#ecfeff" strokeOpacity="0.2" strokeWidth="4" strokeLinecap="round" />
        <path d={g.edgePath} fill="none" stroke="#f0fdff" strokeOpacity="0.85" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
