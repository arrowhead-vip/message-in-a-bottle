import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import Bottle from "@/components/Bottle";
import ThrowAnimation from "@/components/ThrowAnimation";

// The whole cast, no hands:
//   1. the letter (with the person's words) appears
//   2. it folds in thirds: bottom up, then top down
//   3. it rolls into a little scroll
//   4. the scroll slides into an open bottle, the cork goes in
//   5. the bottle is thrown across the screen into the sea (ThrowAnimation)
// Calls onThrown once the bottle is in the air, so the page can show its text.

const PAPER = "#efe6cf";
const PAPER_BACK = "#e2d5b4";
const LW = 170; // letter width
const LH = 216; // letter height (3 panels of 72)
const PANEL = LH / 3;
const BOTTLE_SCALE = 1.6; // bottle drawn 40x64, shown at 64x102 while being filled
const T = 3.6; // seconds for fold + roll + tuck

function LetterFace({ text }) {
  return (
    <div className="absolute inset-0 px-4 pt-4" style={{ background: PAPER, boxShadow: "0 6px 18px rgba(0,0,0,0.25)" }}>
      <div
        className="absolute inset-x-4 top-4 bottom-4"
        style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 15px, rgba(91,77,54,0.16) 15px 16px)" }}
      />
      <p className="relative font-display text-[12px] leading-[16px] text-[#3b3226] break-words line-clamp-[12]">
        {text}
      </p>
    </div>
  );
}

// One third of the letter. It shows its slice of the face, and a plain back for when it folds over.
function Panel({ index, text, fold }) {
  const isTop = index === 0;
  const isBottom = index === 2;
  return (
    <motion.div
      className="absolute left-0"
      style={{
        top: index * PANEL,
        width: LW,
        height: PANEL,
        transformStyle: "preserve-3d",
        transformOrigin: isTop ? "50% 100%" : "50% 0%",
        zIndex: isBottom ? 2 : isTop ? 3 : 1,
      }}
      animate={fold ? { rotateX: isTop ? -178 : isBottom ? 178 : 0 } : { rotateX: 0 }}
      transition={{ duration: 0.55, ease: "easeInOut", delay: isTop ? 0.65 : 0 }}
    >
      <div className="absolute inset-0 overflow-hidden" style={{ backfaceVisibility: "hidden" }}>
        <div className="absolute left-0" style={{ top: -index * PANEL, width: LW, height: LH }}>
          <LetterFace text={text} />
        </div>
      </div>
      <div
        className="absolute inset-0"
        style={{ background: PAPER_BACK, transform: "rotateX(180deg)", backfaceVisibility: "hidden" }}
      />
    </motion.div>
  );
}

export default function CastSequence({ text = "", glass, onThrown }) {
  const reduce = useReducedMotion();
  const [size, setSize] = useState(null);
  const [step, setStep] = useState("letter"); // letter → fold → tuck → corked → throw

  useEffect(() => {
    setSize({ w: window.innerWidth, h: window.innerHeight });
  }, []);

  useEffect(() => {
    if (reduce) {
      onThrown?.();
      return;
    }
    const timers = [
      setTimeout(() => setStep("fold"), 700),
      setTimeout(() => setStep("tuck"), (T - 0.35) * 1000),
      setTimeout(() => setStep("corked"), (T + 0.1) * 1000),
      setTimeout(() => {
        setStep("throw");
        onThrown?.();
      }, (T + 0.7) * 1000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!size || reduce || typeof document === "undefined") return null;

  const cx = size.w / 2;
  const cy = Math.min(size.h * 0.4, size.h / 2 - 60);
  const bottle = { x: cx, y: cy + 150 }; // where the open bottle waits

  if (step === "throw") return <ThrowAnimation glass={glass} from={bottle} fromScale={BOTTLE_SCALE} />;

  const short = text.length > 180 ? text.slice(0, 177) + "…" : text;

  return createPortal(
    <div className="fixed inset-0 z-30 pointer-events-none" aria-hidden="true">
      {/* the letter: folds, rolls, then slides into the bottle */}
      <motion.div
        className="absolute"
        style={{ left: cx - LW / 2, top: cy - LH / 2, width: LW, height: LH, perspective: 900 }}
        initial={{ opacity: 0, scale: 0.92, y: 10 }}
        animate={{
          opacity: [0, 1, 1, 1, 1, 0],
          y: [10, 0, 0, 0, 110, 150],
          rotate: [0, 0, 0, 90, 90, 90],
          scaleX: [0.92, 1, 1, 0.3, 0.3, 0.14],
          scaleY: [0.92, 1, 1, 0.5, 0.5, 0.3],
        }}
        transition={{ duration: T, times: [0, 0.12, 0.55, 0.7, 0.88, 1], ease: "easeInOut" }}
      >
        <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {[0, 1, 2].map((i) => (
            <Panel key={i} index={i} text={short} fold={step !== "letter"} />
          ))}
        </div>
      </motion.div>

      {/* the open bottle waiting below; the note shows inside once tucked, then the cork goes in */}
      <motion.div
        className="absolute"
        style={{ left: bottle.x - 20, top: bottle.y - 32, width: 40, height: 64 }}
        initial={{ opacity: 0, scale: BOTTLE_SCALE * 0.8, y: 16 }}
        animate={{
          opacity: 1,
          scale: step === "corked" ? [BOTTLE_SCALE, BOTTLE_SCALE * 1.06, BOTTLE_SCALE] : BOTTLE_SCALE,
          y: 0,
        }}
        transition={{ duration: 0.6, delay: step === "letter" || step === "fold" ? 1.5 : 0 }}
      >
        <Bottle
          className="w-10 h-16"
          glass={glass}
          note={step === "tuck" || step === "corked"}
          corked={step === "corked"}
        />
        {step === "tuck" && (
          // the cork, dropping in
          <motion.span
            className="absolute left-1/2 block rounded-sm"
            style={{ width: 8, height: 7, marginLeft: -4, top: 0, background: "#b98b5e" }}
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: -2, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.05, ease: "easeIn" }}
          />
        )}
      </motion.div>
    </div>,
    document.body
  );
}
