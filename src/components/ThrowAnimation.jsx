import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Bottle from "@/components/Bottle";

// The throw, over the whole screen: the sealed bottle tilts back to wind up,
// launches in a big spinning arc (leaving a dashed trail), splashes into the
// sea at the bottom, then bobs along the water and drifts off the edge.
// Rendered in a portal so parent transforms don't trap it inside the page.
// `from` is where the corked bottle sits when the throw begins, `fromScale` its size.
export default function ThrowAnimation({ glass = "text-cyan-200/70", from, fromScale = 1 }) {
  const reduce = useReducedMotion();
  const [size, setSize] = useState(null);
  const [splashed, setSplashed] = useState(false);

  useEffect(() => {
    setSize({ w: window.innerWidth, h: window.innerHeight });
  }, []);

  if (!size || reduce || typeof document === "undefined") return null;

  const { w, h } = size;
  const start = from || { x: w * 0.5, y: h * 0.62 };
  const peak = { x: w * 0.6, y: h * 0.12 };
  const land = { x: w * 0.78, y: h * 0.82 }; // on the waves
  const windup = { x: start.x - 18, y: start.y + 14 };
  const BW = 40, BH = 64; // bottle size
  // the arc the bottle flies along, drawn as a fading dashed trail
  const arc = `M${start.x},${start.y} Q${(peak.x * 2 - (start.x + land.x) / 2).toFixed(0)},${(peak.y * 2 - (start.y + land.y) / 2).toFixed(0)} ${land.x},${land.y}`;

  return createPortal(
    <div className="fixed inset-0 z-30 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* dashed trail following the throw */}
      <svg className="absolute left-0 top-0" width={w} height={h}>
        <motion.path
          d={arc}
          fill="none"
          stroke="rgba(165,243,252,0.55)"
          strokeWidth="1.4"
          strokeDasharray="3 7"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 0, 1], opacity: [0, 0.9, 0] }}
          transition={{ duration: 2.4, times: [0, 0.2, 1], ease: "easeOut", delay: 0.05 }}
        />
      </svg>

      <AnimatePresence>
        {!splashed && (
          <motion.div
            key="flying"
            className="absolute left-0 top-0"
            initial={{ x: start.x - BW / 2, y: start.y - BH / 2, rotate: 0, scale: fromScale }}
            // wind up (tilt back), launch, spin over the top, drop into the sea
            animate={{
              x: [start.x, windup.x, peak.x, land.x].map((v) => v - BW / 2),
              y: [start.y, windup.y, peak.y, land.y].map((v) => v - BH / 2),
              rotate: [0, -35, 240, 470],
              scale: [fromScale, fromScale * 1.04, Math.max(1, fromScale * 0.8), 0.6],
            }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 1.9, ease: ["easeOut", "easeOut", "easeIn"], times: [0, 0.2, 0.6, 1] }}
            onAnimationComplete={() => setSplashed(true)}
          >
            <Bottle className="w-10 h-16" glass={glass} />
          </motion.div>
        )}
      </AnimatePresence>

      {splashed && (
        <>
          {/* splash: line rings and spray on the water */}
          <svg className="absolute left-0 top-0" width={w} height={h}>
            {[0, 0.25, 0.5].map((delay) => (
              <motion.ellipse
                key={delay}
                cx={land.x}
                cy={land.y + 10}
                rx={18}
                ry={4}
                fill="none"
                stroke="rgba(207,250,254,0.7)"
                strokeWidth="1.4"
                initial={{ scale: 0.3, opacity: 0.9 }}
                animate={{ scale: 4.2, opacity: 0 }}
                transition={{ duration: 1.6, delay, ease: "easeOut" }}
                style={{ transformOrigin: `${land.x}px ${land.y + 10}px` }}
              />
            ))}
            {[-22, -14, -6, 6, 14, 22].map((dx, i) => (
              <motion.line
                key={dx}
                x1={land.x}
                y1={land.y + 6}
                x2={land.x + dx * 0.5}
                y2={land.y - 2}
                stroke="rgba(207,250,254,0.7)"
                strokeWidth="1.4"
                strokeLinecap="round"
                initial={{ opacity: 1, x: 0, y: 0 }}
                animate={{ opacity: 0, x: dx * 1.6, y: -26 - (i % 3) * 10 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              />
            ))}
          </svg>

          {/* the bottle surfaces and drifts away along the waves */}
          <motion.div
            className="absolute left-0 top-0"
            initial={{ x: land.x - BW / 2, y: land.y - BH / 2 + 6, rotate: 70, scale: 0.6, opacity: 0 }}
            animate={{
              x: [land.x, land.x + 60, land.x + 140, w + 60].map((v) => v - BW / 2),
              y: [6, -2, 4, -2, 4, 0].map((dy) => land.y - BH / 2 + dy),
              rotate: [70, 62, 78, 64, 76, 70],
              scale: [0.6, 0.55, 0.5, 0.45],
              opacity: [0, 0.9, 0.9, 0.6],
            }}
            transition={{ duration: 9, delay: 0.4, ease: "easeInOut" }}
          >
            <Bottle className="w-10 h-16" glass={glass} />
          </motion.div>
        </>
      )}
    </div>,
    document.body
  );
}
