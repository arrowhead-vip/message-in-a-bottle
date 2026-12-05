import { api } from "@/lib/api";
import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Loader2, Waves, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Bottle from "@/components/Bottle";
import { cn } from "@/lib/utils";

const MOOD_STYLES = {
  good: { dot: "bg-amber-400", label: "Bright", text: "text-amber-300", glass: "text-amber-200/80" },
  neutral: { dot: "bg-sky-400", label: "Calm", text: "text-sky-300", glass: "text-cyan-200/70" },
  bad: { dot: "bg-slate-400", label: "Stormy", text: "text-slate-300", glass: "text-slate-300/70" },
};
const SYSTEM_GLASS = "text-cyan-100/50";

// Where today's bottles come to rest on the sand (left %, top %, tilt).
const SPOTS = [
  { left: 22, top: 70, rotate: -62 },
  { left: 52, top: 78, rotate: 58 },
  { left: 80, top: 68, rotate: -48 },
];

const OPENED_KEY = "mib-opened";

function loadOpened() {
  try {
    return new Set(JSON.parse(localStorage.getItem(OPENED_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function saveOpened(set) {
  try {
    localStorage.setItem(OPENED_KEY, JSON.stringify([...set].slice(-200)));
  } catch {
    /* storage unavailable: opened state lasts this visit only */
  }
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  const mins = Math.floor(diff / 60000);
  if (mins > 0) return `${mins}m ago`;
  return "just now";
}

export default function Shore() {
  const [bottles, setBottles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dailyLimit, setDailyLimit] = useState(3);
  const [receivedToday, setReceivedToday] = useState(0);
  const [canReceiveMore, setCanReceiveMore] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [opened, setOpened] = useState(() => loadOpened());
  const [reading, setReading] = useState(null);

  const checkShore = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/api/shore");
      if (res.data.error) {
        setError(res.data.error);
      } else {
        setBottles(res.data.bottles || []);
        setDailyLimit(res.data.dailyLimit || 3);
        setReceivedToday(res.data.receivedToday || 0);
        setCanReceiveMore(res.data.canReceiveMore !== false);
      }
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || "The tide is out. Try again later.";
      setError(msg);
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, []);

  const openBottle = (bottle) => {
    setReading(bottle);
    if (!opened.has(bottle.id)) {
      const next = new Set(opened);
      next.add(bottle.id);
      setOpened(next);
      saveOpened(next);
    }
  };

  const todays = bottles.filter((b) => b.today).slice(0, SPOTS.length);
  const earlier = bottles.filter((b) => !todays.includes(b));
  const unopened = todays.filter((b) => !opened.has(b.id)).length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md mx-auto">
      <div className="text-center mb-6">
        <h2 className="font-display text-2xl text-cyan-50/90 mb-2">The Shore</h2>
        <p className="text-sm text-cyan-200/50 leading-relaxed">
          Thoughts that washed up for you. Read them. Let them go.
        </p>
      </div>

      <Beach bottles={todays} opened={opened} onOpen={openBottle} />

      <div className="text-center mt-4 min-h-[1.25rem]">
        {hasLoaded && todays.length > 0 && (
          <span className="text-xs text-cyan-200/40 uppercase tracking-widest">
            {unopened > 0
              ? `${unopened} unopened · tap a bottle to read it`
              : `${receivedToday} of ${dailyLimit} washed up today`}
          </span>
        )}
        {hasLoaded && todays.length === 0 && !error && (
          <span className="text-sm text-cyan-200/40">
            {canReceiveMore
              ? "The shore is empty. The tide hasn't brought anything yet."
              : "Nothing new on the sand today."}
          </span>
        )}
        {!hasLoaded && (
          <span className="text-sm text-cyan-200/40">
            Walk to the water's edge and see what the tide has brought.
          </span>
        )}
      </div>

      {error && <p className="text-sm text-rose-300/80 text-center py-4 leading-relaxed">{error}</p>}

      <div className="flex justify-center mt-6">
        <Button
          onClick={checkShore}
          disabled={loading || (hasLoaded && !canReceiveMore)}
          variant="outline"
          className="border-cyan-400/20 text-cyan-200 hover:bg-cyan-400/10 hover:text-cyan-100 px-6 py-2.5 rounded-full backdrop-blur-sm"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Waiting for the tide…
            </>
          ) : (
            <>
              <Waves className="w-4 h-4 mr-2" />
              {hasLoaded && !canReceiveMore ? "The ocean is quiet now" : "Check the shore"}
            </>
          )}
        </Button>
      </div>

      {hasLoaded && !canReceiveMore && (
        <p className="text-xs text-cyan-200/30 text-center mt-4 leading-relaxed">
          You've received all the bottles the ocean has for you today. Come back tomorrow.
        </p>
      )}

      {earlier.length > 0 && (
        <div className="mt-10">
          <p className="text-xs text-cyan-200/30 uppercase tracking-widest text-center mb-4">Earlier finds</p>
          {earlier.map((bottle) => (
            <BottleCard key={bottle.id} bottle={bottle} />
          ))}
        </div>
      )}

      <ReadingNote bottle={reading} onClose={() => setReading(null)} />
    </motion.div>
  );
}

// ---------------------------------------------------------------- beach scene

export function Beach({ bottles, opened, onOpen }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative h-52 rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
      {/* water */}
      <div className="absolute inset-x-0 top-0 h-[48%] bg-gradient-to-b from-[#0a2a4a]/80 to-[#0e4a63]/70" />
      {/* sand */}
      <div className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-b from-[#3b4250]/70 to-[#4a4636]/60" />
      {/* foam line where the waves wash up */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute left-0 w-full h-8" style={{ top: "38%" }}>
        <path
          d="M0,12 C50,4 90,22 150,12 C210,2 260,22 320,12 C360,6 385,16 400,12 L400,30 L0,30 Z"
          fill="rgba(165,243,252,0.10)"
          style={{ animation: "wave-drift 5s ease-in-out infinite" }}
        />
        <path
          d="M0,12 C50,4 90,22 150,12 C210,2 260,22 320,12 C360,6 385,16 400,12"
          stroke="rgba(207,250,254,0.35)"
          strokeWidth="1.5"
          fill="none"
          style={{ animation: "wave-drift 5s ease-in-out infinite" }}
        />
      </svg>

      {bottles.map((bottle, i) => {
        const spot = SPOTS[i];
        const isOpen = opened.has(bottle.id);
        const glass = bottle.system ? SYSTEM_GLASS : (MOOD_STYLES[bottle.mood] || MOOD_STYLES.neutral).glass;
        return (
          <motion.button
            key={bottle.id}
            type="button"
            onClick={() => onOpen(bottle)}
            aria-label={`${isOpen ? "Read again" : "Open"} bottle ${i + 1}${bottle.system ? " (starter bottle from the app)" : ""}`}
            className="absolute -ml-7 -mt-7 w-14 h-14 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/60"
            style={{ left: `${spot.left}%` }}
            // Drift in from the water, then come to rest on the sand
            initial={reduce ? { top: `${spot.top}%`, opacity: 1 } : { top: "8%", opacity: 0, rotate: spot.rotate - 70 }}
            animate={{ top: `${spot.top}%`, opacity: 1, rotate: spot.rotate }}
            transition={{ duration: reduce ? 0 : 2.2, delay: reduce ? 0 : 0.3 + i * 0.8, ease: [0.22, 0.8, 0.3, 1] }}
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.92 }}
          >
            {/* glow for unopened bottles */}
            {!isOpen && (
              <span
                className="absolute inset-1 rounded-full bg-cyan-300/15 blur-md"
                style={{ animation: reduce ? undefined : "bottle-glow 2.4s ease-in-out infinite" }}
              />
            )}
            <span
              className="relative block"
              style={{ animation: reduce ? undefined : `bottle-rock 3.2s ease-in-out ${i * 0.4}s infinite` }}
            >
              <Bottle className={cn("w-7 h-11", isOpen && "opacity-50")} glass={glass} corked={!isOpen} />
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- the opened note

export function ReadingNote({ bottle, onClose }) {
  useEffect(() => {
    if (!bottle) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bottle, onClose]);

  const mood = bottle ? MOOD_STYLES[bottle.mood] || MOOD_STYLES.neutral : null;

  return (
    <AnimatePresence>
      {bottle && (
        <motion.div
          key="note"
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#020812]/70 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Message from the bottle"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-xl bg-[#efe6cf] text-[#3b3226] px-7 py-8 shadow-2xl origin-top"
            // Unrolls like a scroll
            initial={{ scaleY: 0.05, opacity: 0, y: -20 }}
            animate={{ scaleY: 1, opacity: 1, y: 0 }}
            exit={{ scaleY: 0.05, opacity: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 20 }}
          >
            {/* rolled edges */}
            <span className="absolute inset-x-0 top-0 h-2 rounded-t-xl bg-[#d9cba6]" />
            <span className="absolute inset-x-0 bottom-0 h-2 rounded-b-xl bg-[#d9cba6]" />

            {bottle.system ? (
              <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-[#7a6a4c] mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                Starter bottle · written by the app, not a person
              </p>
            ) : (
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[#7a6a4c] mb-4">
                <span className={cn("w-1.5 h-1.5 rounded-full", mood.dot)} />
                {mood.label} · cast {timeAgo(bottle.created_date)}
              </p>
            )}

            <motion.p
              className="font-display text-xl leading-relaxed whitespace-pre-wrap break-words"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35, duration: 0.6 }}
            >
              {bottle.message}
            </motion.p>

            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={onClose}
                autoFocus
                className="text-sm text-[#5b4d36] border border-[#5b4d36]/30 rounded-full px-5 py-1.5 hover:bg-[#5b4d36]/10 transition-colors"
              >
                Let it go
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------- earlier finds

function BottleCard({ bottle }) {
  const mood = MOOD_STYLES[bottle.mood] || MOOD_STYLES.neutral;
  return (
    <div
      className={cn(
        "mb-4 rounded-2xl backdrop-blur-xl border p-5 shadow-xl",
        bottle.system ? "bg-cyan-400/[0.03] border-dashed border-cyan-200/15" : "bg-white/5 border-white/10"
      )}
    >
      {bottle.system ? (
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-cyan-200/50" />
          <span className="text-xs text-cyan-200/60">Starter bottle · written by the app, not a person</span>
        </div>
      ) : (
        <div className="flex items-center gap-2 mb-3">
          <span className={cn("w-1.5 h-1.5 rounded-full", mood.dot)} />
          <span className={cn("text-xs", mood.text)}>{mood.label}</span>
          <span className="text-xs text-cyan-200/25 ml-auto">{timeAgo(bottle.created_date)}</span>
        </div>
      )}
      <p
        className={cn(
          "leading-relaxed font-body text-[15px] whitespace-pre-wrap break-words",
          bottle.system ? "text-cyan-50/60 italic" : "text-cyan-50/80"
        )}
      >
        {bottle.message}
      </p>
    </div>
  );
}
