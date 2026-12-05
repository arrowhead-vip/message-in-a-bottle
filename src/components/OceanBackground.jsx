export default function OceanBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b from-[#050d1a] via-[#0a1e3a] to-[#0d3b54]">
      {/* Bioluminescent particles */}
      <div className="absolute inset-0">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-cyan-300/20"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animation: `float-particle ${p.duration}s ease-in-out ${p.delay}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Moonlight glow */}
      <div
        className="absolute top-[8%] right-[15%] w-40 h-40 rounded-full opacity-20"
        style={{
          background: "radial-gradient(circle, rgba(186,230,253,0.4) 0%, transparent 70%)",
        }}
      />

      {/* Animated waves */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg
          viewBox="0 0 1440 320"
          className="w-full h-[35vh] block"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="wave1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(14, 116, 144, 0.15)" />
              <stop offset="100%" stopColor="rgba(14, 116, 144, 0.3)" />
            </linearGradient>
            <linearGradient id="wave2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(8, 145, 178, 0.2)" />
              <stop offset="100%" stopColor="rgba(8, 145, 178, 0.4)" />
            </linearGradient>
            <linearGradient id="wave3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(6, 78, 99, 0.3)" />
              <stop offset="100%" stopColor="rgba(6, 78, 99, 0.6)" />
            </linearGradient>
          </defs>

          <path
            fill="url(#wave1)"
            d="M0,160 C320,220 480,100 720,160 C960,220 1120,100 1440,160 L1440,320 L0,320 Z"
            style={{ animation: "wave-drift 12s ease-in-out infinite" }}
          />
          <path
            fill="url(#wave2)"
            d="M0,200 C240,260 560,140 840,200 C1080,260 1200,180 1440,200 L1440,320 L0,320 Z"
            style={{ animation: "wave-drift 8s ease-in-out infinite reverse" }}
          />
          <path
            fill="url(#wave3)"
            d="M0,250 C360,290 600,210 960,250 C1140,270 1260,230 1440,250 L1440,320 L0,320 Z"
            style={{ animation: "wave-drift 6s ease-in-out infinite" }}
          />

          {/* line crests on top of each wave */}
          <g fill="none" strokeLinecap="round">
            <path
              d="M0,160 C320,220 480,100 720,160 C960,220 1120,100 1440,160"
              stroke="rgba(165,243,252,0.18)"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              style={{ animation: "wave-drift 12s ease-in-out infinite" }}
            />
            <path
              d="M0,200 C240,260 560,140 840,200 C1080,260 1200,180 1440,200"
              stroke="rgba(165,243,252,0.22)"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              style={{ animation: "wave-drift 8s ease-in-out infinite reverse" }}
            />
            <path
              d="M0,250 C360,290 600,210 960,250 C1140,270 1260,230 1440,250"
              stroke="rgba(165,243,252,0.28)"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              style={{ animation: "wave-drift 6s ease-in-out infinite" }}
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

const PARTICLES = [
  { left: 10, top: 20, size: 3, duration: 8, delay: 0 },
  { left: 25, top: 60, size: 2, duration: 12, delay: 2 },
  { left: 45, top: 15, size: 4, duration: 10, delay: 1 },
  { left: 60, top: 50, size: 2, duration: 14, delay: 3 },
  { left: 75, top: 25, size: 3, duration: 9, delay: 0.5 },
  { left: 85, top: 55, size: 2, duration: 11, delay: 1.5 },
  { left: 35, top: 40, size: 2, duration: 13, delay: 2.5 },
  { left: 55, top: 70, size: 3, duration: 10, delay: 0.8 },
  { left: 15, top: 75, size: 2, duration: 12, delay: 3.5 },
  { left: 90, top: 35, size: 3, duration: 11, delay: 2.2 },
  { left: 5, top: 45, size: 2, duration: 9, delay: 1.2 },
  { left: 70, top: 65, size: 4, duration: 14, delay: 0.3 },
];