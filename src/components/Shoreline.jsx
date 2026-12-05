import { useEffect, useMemo, useState } from "react";

// Top-down shoreline drawn in outlines only, in shades of the brand blue:
// wave lines out at sea, the wave edge washing in and out, and a faint line
// where the last wave reached. Full screen width, no box, no fills.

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
    const phase = x / 30 + Math.sin(x / 110 + p1) * 0.9;
    const scallop = Math.sqrt(Math.sin(phase) ** 2 + 0.12) * amp; // rounded tongues, soft dips between
    const sweep = Math.sin(x / 170 + p2) * amp * 0.4; // a long, slow bend along the beach
    pts.push([x, y - amp * 0.6 + scallop + sweep]);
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
    const edge = edgePoints(7, W, EDGE, 16, 4);
    const edgePath = smooth(edge);
    const wetLine = smooth(edge.map(([x, y]) => [x, y + 12 + Math.sin(x / 40) * 3]));
    const inner = [
      // foam lines behind the edge follow the same bends, smaller further out
      smooth(edge.map(([x, y]) => [x, EDGE - 10 + (y - EDGE) * 0.75])),
      smooth(edge.map(([x, y]) => [x, EDGE - 24 + (y - EDGE) * 0.5 + Math.sin(x / 33) * 3])),
      smooth(edge.map(([x, y]) => [x, EDGE - 40 + (y - EDGE) * 0.3 + Math.sin(x / 51) * 4])),
    ];
    return { edgePath, wetLine, inner };
  }, [W]);

  return (
    <svg
      viewBox={`0 0 ${W} 120`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      style={style}
      aria-hidden="true"
    >

      {/* where the last wave reached: a faint line on the sand */}
      <path
        d={g.wetLine}
        fill="none"
        stroke="#0e7490"
        strokeOpacity="0.35"
        strokeWidth="1"
        strokeDasharray="2 5"
        strokeLinecap="round"
        style={{ animation: "shore-wet 7s ease-in-out infinite" }}
      />

      {/* the wave lines and the edge wash in and out together */}
      <g style={{ animation: "shore-wash 7s ease-in-out infinite" }}>
        {g.inner.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={["#22d3ee", "#0891b2", "#0e7490"][i]}
            strokeOpacity={0.45 - i * 0.1}
            strokeWidth={1.2 - i * 0.2}
           
          />
        ))}
        {/* foam edge: a soft wide line under a crisp one */}
                <path d={g.edgePath} fill="none" stroke="#67e8f9" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
