import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Bottle from "@/components/Bottle";

// The bottle is thrown in an arc, splashes into the sea, then bobs away.
// Coordinates are offsets from the centre of the scene; the waterline is at y = 70.
const WATER_Y = 70;
const LAND_X = 80;

export default function ThrowAnimation({ glass = "text-cyan-200/70" }) {
  const reduce = useReducedMotion();
  const [splashed, setSplashed] = useState(!!reduce);

  return (
    <div className="relative w-full max-w-md h-56 mx-auto overflow-hidden" aria-hidden="true">
      {/* Sea surface */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-[70px]">
        <path
          d="M0,18 C60,8 120,28 200,18 C280,8 340,28 400,18 L400,60 L0,60 Z"
          fill="rgba(8,145,178,0.18)"
          style={{ animation: "wave-drift 6s ease-in-out infinite" }}
        />
        <path
          d="M0,28 C80,20 140,36 220,28 C300,20 350,34 400,28 L400,60 L0,60 Z"
          fill="rgba(6,78,99,0.35)"
          style={{ animation: "wave-drift 4s ease-in-out infinite reverse" }}
        />
      </svg>

      <div className="absolute left-1/2 top-1/2">
        <AnimatePresence>
          {!splashed && (
            // The throw
            <motion.div
              key="flying"
              className="absolute"
              style={{ marginLeft: -20, marginTop: -32 }}
              initial={{ x: -110, y: 60, rotate: -25, scale: 1 }}
              animate={{
                x: [-110, -10, LAND_X],
                y: [60, -95, WATER_Y],
                rotate: [-25, 190, 420],
                scale: [1, 0.85, 0.55],
              }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 1.3, ease: "easeInOut", times: [0, 0.45, 1] }}
              onAnimationComplete={() => setSplashed(true)}
            >
              <Bottle className="w-10 h-16" glass={glass} />
            </motion.div>
          )}
        </AnimatePresence>

        {splashed && (
          <>
            {/* Splash rings */}
            {!reduce &&
              [0, 0.25].map((delay) => (
                <motion.span
                  key={delay}
                  className="absolute rounded-[50%] border border-cyan-200/60"
                  style={{ left: LAND_X - 20, top: WATER_Y - 4, width: 40, height: 10 }}
                  initial={{ scale: 0.3, opacity: 0.9 }}
                  animate={{ scale: 3, opacity: 0 }}
                  transition={{ duration: 1.4, delay, ease: "easeOut" }}
                />
              ))}
            {/* Droplets */}
            {!reduce &&
              [-18, -6, 8, 20].map((dx, i) => (
                <motion.span
                  key={dx}
                  className="absolute w-1.5 h-1.5 rounded-full bg-cyan-100/70"
                  style={{ left: LAND_X - 3, top: WATER_Y - 3 }}
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: dx * 1.6, y: [0, -26 - (i % 2) * 10, 6], opacity: [1, 1, 0] }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                />
              ))}
            {/* The bottle surfaces and drifts away */}
            <motion.div
              className="absolute"
              style={{ left: LAND_X, top: WATER_Y - 8, marginLeft: -20, marginTop: -32 }}
              initial={{ opacity: 0, y: 10, x: 0, rotate: 70, scale: 0.55 }}
              animate={
                reduce
                  ? { opacity: 0.8, y: 0, rotate: 70 }
                  : {
                      opacity: [0, 0.9, 0.9, 0],
                      y: [10, 0, -3, 0, -3, 0],
                      x: [0, 30, 60, 90],
                      rotate: [70, 62, 76, 66, 74, 70],
                      scale: [0.55, 0.5, 0.45, 0.4],
                    }
              }
              transition={{ duration: 7, delay: 0.5, ease: "easeInOut" }}
            >
              <Bottle className="w-10 h-16" glass={glass} />
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}
