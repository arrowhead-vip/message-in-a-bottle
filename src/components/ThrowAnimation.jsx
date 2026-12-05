import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Bottle from "@/components/Bottle";

// Plays across the whole app background: the bottle is thrown in an arc from
// the middle of the screen, splashes into the sea at the bottom (drawn by
// OceanBackground), then bobs along the water and drifts off the edge.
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
  const peak = { x: w * 0.62, y: h * 0.22 };
  const land = { x: w * 0.74, y: h * 0.8 }; // on the waves
  const BW = 40, BH = 64; // bottle size

  return createPortal(
    <div className="fixed inset-0 -z-[5] pointer-events-none overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {!splashed && (
          <motion.div
            key="flying"
            className="absolute left-0 top-0"
            initial={{ x: start.x - BW / 2, y: start.y - BH / 2, rotate: 0, scale: fromScale }}
            animate={{
              x: [start.x, peak.x, land.x].map((v) => v - BW / 2),
              y: [start.y, peak.y, land.y].map((v) => v - BH / 2),
              rotate: [0, 200, 430],
              scale: [fromScale, Math.max(0.9, fromScale * 0.75), 0.6],
            }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 1.4, ease: "easeInOut", times: [0, 0.45, 1] }}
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
            {[0, 0.3].map((delay) => (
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
                animate={{ scale: 3.2, opacity: 0 }}
                transition={{ duration: 1.6, delay, ease: "easeOut" }}
                style={{ transformOrigin: `${land.x}px ${land.y + 10}px` }}
              />
            ))}
            {[-16, -6, 6, 16].map((dx, i) => (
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
                animate={{ opacity: 0, x: dx * 1.4, y: -18 - (i % 2) * 8 }}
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
