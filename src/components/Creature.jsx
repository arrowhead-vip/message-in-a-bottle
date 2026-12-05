// Line-art sea creatures for the app's own starter messages.
// Seaweed carries the harder truths.

export const CREATURES = {
  starfish: { label: "Starfish", color: "text-orange-300/80" },
  shell: { label: "Shell", color: "text-rose-200/80" },
  seaweed: { label: "Seaweed", color: "text-emerald-300/75" },
  hermit: { label: "Hermit crab", color: "text-amber-200/80" },
  crab: { label: "Crab", color: "text-red-300/80" },
};

function starPath() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 27 : 11;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([32 + r * Math.cos(a), 33 + r * Math.sin(a)]);
  }
  // soften the arms with curves through the inner points
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i <= 10; i++) {
    const p = pts[i % 10];
    const prev = pts[i - 1];
    const cx = (p[0] + prev[0]) / 2 + (i % 2 ? 0 : 0);
    d += ` Q${cx.toFixed(1)} ${((p[1] + prev[1]) / 2).toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  }
  return d + "Z";
}
const STAR = starPath();

const SHAPES = {
  starfish: (
    <>
      <path d={STAR} fill="currentColor" fillOpacity="0.08" />
      <circle cx="32" cy="33" r="2" />
      <path d="M32 26v-8M38 31l7-3M36 39l5 7M28 39l-5 7M26 31l-7-3" strokeOpacity="0.45" strokeDasharray="1 3" />
    </>
  ),
  shell: (
    <>
      <path d="M32 54 L9 27 Q32 2 55 27 Z" fill="currentColor" fillOpacity="0.08" />
      <path d="M32 54 L17 18 M32 54 L25 11 M32 54 L32 9 M32 54 L39 11 M32 54 L47 18" strokeOpacity="0.6" />
      <path d="M26 54h12l-2 5h-8z" />
    </>
  ),
  seaweed: (
    <>
      <path d="M22 60 C14 50 28 44 20 34 C13 25 25 18 20 6" />
      <path d="M32 60 C38 50 26 42 33 31 C39 22 29 15 34 4" />
      <path d="M42 60 C49 52 38 46 44 38 C50 30 41 24 45 16" />
      <path d="M20 34 q-6 -2 -8 -7 M33 31 q6 -1 9 -6 M44 38 q5 1 8 -3 M21 18 q5 -1 7 -5" strokeOpacity="0.6" />
    </>
  ),
  hermit: (
    <>
      {/* spiral shell */}
      <path d="M40 46 C26 48 20 36 26 26 C32 16 48 18 50 30 C52 40 42 44 37 38 C33 33 37 27 42 29" fill="currentColor" fillOpacity="0.08" />
      {/* crab peeking out */}
      <path d="M24 44 q-6 2 -10 -1 M14 43 q-4 -5 1 -8 q4 2 2 6" />
      <path d="M22 36 l-3 -7 M26 35 l0 -7" />
      <circle cx="19" cy="28" r="1.6" fill="currentColor" />
      <circle cx="26" cy="27" r="1.6" fill="currentColor" />
      <path d="M27 47 l-4 7 M33 48 l-1 8 M39 47 l3 7" />
    </>
  ),
  crab: (
    <>
      <ellipse cx="32" cy="38" rx="14" ry="9" fill="currentColor" fillOpacity="0.08" />
      <path d="M27 30 l-2 -8 M37 30 l2 -8" />
      <circle cx="25" cy="21" r="1.8" fill="currentColor" />
      <circle cx="39" cy="21" r="1.8" fill="currentColor" />
      {/* claws */}
      <path d="M19 34 C11 31 8 24 12 19 C14 23 17 23 18 20 C21 25 20 30 19 34" />
      <path d="M45 34 C53 31 56 24 52 19 C50 23 47 23 46 20 C43 25 44 30 45 34" />
      {/* legs */}
      <path d="M19 40 l-7 4 M20 44 l-6 6 M45 40 l7 4 M44 44 l6 6" />
      <path d="M28 41 q4 3 8 0" strokeOpacity="0.6" />
    </>
  ),
};

export default function Creature({ kind = "shell", className = "", dim = false }) {
  const c = CREATURES[kind] || CREATURES.shell;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${c.color} ${className}`}
      style={dim ? { opacity: 0.5 } : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {SHAPES[kind] || SHAPES.shell}
    </svg>
  );
}
