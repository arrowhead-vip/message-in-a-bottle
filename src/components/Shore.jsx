import { api } from "@/lib/api";
import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Loader2, Sparkles, Flag, Ban } from "lucide-react";
import Bottle from "@/components/Bottle";
import Creature, { CREATURES } from "@/components/Creature";
import Shoreline from "@/components/Shoreline";
import AdSlot from "@/components/AdSlot";
import { cn } from "@/lib/utils";

const MOOD_STYLES = {
  good: { dot: "bg-amber-400", label: "Bright", glass: "text-amber-200/80" },
  neutral: { dot: "bg-sky-400", label: "Calm", glass: "text-cyan-200/70" },
  bad: { dot: "bg-slate-400", label: "Stormy", glass: "text-slate-300/70" },
};

// Where things come to rest on the sand: left %, top px within the shore area.
const SPOTS = [
  { left: 20, top: 150, rotate: -62 },
  { left: 50, top: 172, rotate: 58 },
  { left: 80, top: 145, rotate: -48 },
];
const WATERLINE = 48; // px: where the drawn waterline sits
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

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Shore({ autoCheck = true }) {
  const [bottles, setBottles] = useState([]);
  const [arriving, setArriving] = useState(new Set());
  const [slots, setSlots] = useState({}); // bottle id -> spot index
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [shoreSize, setShoreSize] = useState(3);
  const [arrivalsLeft, setArrivalsLeft] = useState(5);
  const [canReceiveMore, setCanReceiveMore] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [opened, setOpened] = useState(() => loadOpened());
  const [reading, setReading] = useState(null);

  const checkShore = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post("/api/shore");
      const list = data.bottles || [];
      setSlots((prev) => assignSlots(prev, list));
      setArriving(new Set(data.newIds || []));
      setBottles(list);
      setShoreSize(data.shoreSize || 3);
      setArrivalsLeft(Math.max(0, (data.dailyArrivals || 5) - (data.arrivalsToday || 0)));
      setCanReceiveMore(data.canReceiveMore !== false);
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || "The tide is out. Try again later.");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, []);

  const didAuto = useRef(false);
  useEffect(() => {
    if (autoCheck && !didAuto.current) {
      didAuto.current = true;
      checkShore();
    }
  }, [autoCheck, checkShore]);

  // Room on the shore and more could come today: look again every minute.
  useEffect(() => {
    if (!hasLoaded || bottles.length >= shoreSize || !canReceiveMore) return;
    const t = setInterval(() => {
      if (!document.hidden) checkShore();
    }, 60000);
    return () => clearInterval(t);
  }, [hasLoaded, bottles.length, shoreSize, canReceiveMore, checkShore]);

  const openBottle = (bottle) => {
    setReading(bottle);
    if (!opened.has(bottle.id)) {
      const next = new Set(opened);
      next.add(bottle.id);
      setOpened(next);
      saveOpened(next);
    }
  };

  // Let it go: it drifts back out to sea, and a new one may wash up in its place.
  const letGo = async (bottle) => {
    setReading(null);
    setBottles((prev) => prev.filter((b) => b.id !== bottle.id));
    try {
      await api.post("/api/letgo", { id: bottle.id });
      await wait(2600);
      await checkShore();
    } catch (err) {
      setError(err?.response?.data?.error || "The tide is out. Try again later.");
    }
  };

  // Report or block: the item leaves this person's shore right away, then the
  // shore refills like after "Let it go".
  const moderate = async (bottle, path, body) => {
    const { data } = await api.post(path, { id: bottle.id, ...body });
    setBottles((prev) => prev.filter((b) => b.id !== bottle.id));
    wait(2600).then(checkShore).catch(() => {});
    return data;
  };

  const unopened = bottles.filter((b) => !opened.has(b.id)).length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md mx-auto">
      <div className="text-center">
        <h2 className="font-display text-2xl text-cyan-50/90 mb-2">The Shore</h2>
        <p className="text-sm text-cyan-200/50 leading-relaxed">
          Thoughts that washed up for you. Read them. Let them go.
        </p>
      </div>

      <Beach
        bottles={bottles}
        arriving={arriving}
        slots={slots}
        opened={opened}
        onOpen={openBottle}
        onArrived={(id) =>
          setArriving((prev) => {
            if (!prev.has(id)) return prev;
            const next = new Set(prev);
            next.delete(id);
            return next;
          })
        }
      />

      <div className="text-center min-h-[1.25rem]">
        {loading && bottles.length === 0 && (
          <span className="inline-flex items-center gap-2 text-sm text-cyan-200/40">
            <Loader2 className="w-4 h-4 animate-spin" /> Waiting for the tide…
          </span>
        )}
        {hasLoaded && !error && bottles.length > 0 && (
          <span className="text-xs text-cyan-200/40 uppercase tracking-widest">
            {unopened > 0
              ? `${unopened} unopened · tap to read`
              : arrivalsLeft > 0
                ? `Let one go and the tide brings another · ${arrivalsLeft} left today`
                : "That's all for today · the shore clears at midnight"}
          </span>
        )}
        {hasLoaded && !error && bottles.length === 0 && !loading && (
          <span className="text-sm text-cyan-200/40">
            {canReceiveMore
              ? "The tide hasn't brought anything yet. It'll wash up here when it does."
              : "That's all the ocean has for you today. The shore clears at midnight."}
          </span>
        )}
      </div>

      {error && <p className="text-sm text-rose-300/80 text-center pt-3 leading-relaxed">{error}</p>}


      <AdSlot />

      <ReadingNote
        bottle={reading}
        onClose={() => setReading(null)}
        onLetGo={letGo}
        onReport={(b, reason, block) => moderate(b, "/api/report", { reason, block })}
        onBlock={(b) => moderate(b, "/api/block", {})}
      />
    </motion.div>
  );
}

// Keep each thing in its spot; newcomers take the free spots.
function assignSlots(prev, list) {
  const next = {};
  const used = new Set();
  for (const b of list) {
    if (prev[b.id] !== undefined && !used.has(prev[b.id])) {
      next[b.id] = prev[b.id];
      used.add(prev[b.id]);
    }
  }
  for (const b of list) {
    if (next[b.id] === undefined) {
      const free = SPOTS.findIndex((_, i) => !used.has(i));
      next[b.id] = free === -1 ? 0 : free;
      used.add(next[b.id]);
    }
  }
  return next;
}

// ---------------------------------------------------------------- the shore (no box: lines on the background)

export function Beach({ bottles, arriving = new Set(), slots = {}, opened, onOpen, onArrived }) {
  const reduce = useReducedMotion();
  const vw = typeof window !== "undefined" ? window.innerWidth : 400;

  return (
    <div className="relative h-56 w-full mt-14">
      {/* the shoreline, full screen width */}
      <Shoreline
        className="absolute h-[120px]"
        style={{ top: WATERLINE - 62, left: "calc(50% - 50vw)", width: "100vw" }}
      />

      <AnimatePresence>
        {bottles.map((bottle, i) => {
          const slot = slots[bottle.id] ?? i;
          const spot = SPOTS[slot] || SPOTS[0];
          const side = spot.left < 50 ? -1 : 1;
          const offX = side * (vw / 2 + 80); // off-screen, out at sea
          const toWater = WATERLINE - spot.top;
          const isNew = arriving.has(bottle.id) && !reduce;
          const isOpen = opened.has(bottle.id);
          const label = bottle.system ? CREATURES[bottle.creature]?.label || "Shell" : "Bottle";

          return (
            <motion.button
              key={bottle.id}
              type="button"
              onClick={() => onOpen(bottle)}
              aria-label={`${isOpen ? "Read again" : "Open"}: ${label}${bottle.system ? " from the app" : ""}`}
              className="absolute -ml-7 -mt-7 w-14 h-14 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/60"
              style={{ left: `${spot.left}%`, top: spot.top }}
              // Floats in along the water from off-screen, then washes up onto the sand
              initial={isNew ? { x: offX, y: toWater, rotate: spot.rotate - 80, opacity: 0.9 } : false}
              animate={{
                x: isNew ? [offX, offX * 0.35, 0] : 0,
                y: isNew ? [toWater, toWater + 4, toWater - 4, 0] : 0,
                rotate: isNew ? [spot.rotate - 80, spot.rotate - 30, spot.rotate] : spot.rotate,
                opacity: 1,
              }}
              // Let go: it drifts back out to sea
              exit={
                reduce
                  ? { opacity: 0 }
                  : {
                      y: [0, toWater, toWater + 3],
                      x: [0, offX * 0.2, offX],
                      rotate: spot.rotate + 60,
                      opacity: [1, 1, 0],
                      transition: { duration: 2.4, ease: "easeIn" },
                    }
              }
              transition={{ duration: isNew ? 4.5 : 0, delay: isNew ? i * 0.9 : 0, ease: "easeOut" }}
              onAnimationComplete={() => isNew && onArrived?.(bottle.id)}
              whileHover={{ scale: 1.12 }}
              whileTap={{ scale: 0.92 }}
            >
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
                {bottle.system ? (
                  <Creature kind={bottle.creature} className="w-11 h-11" dim={isOpen} />
                ) : (
                  <Bottle
                    className={cn("w-7 h-11", isOpen && "opacity-50")}
                    glass={(MOOD_STYLES[bottle.mood] || MOOD_STYLES.neutral).glass}
                    corked={!isOpen}
                  />
                )}
              </span>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- the opened note

const REASONS = [
  ["contact", "Sharing contact details"],
  ["sexual", "Sexual or explicit"],
  ["hate", "Hate or harassment"],
  ["threat", "Threats or violence"],
  ["self_harm", "Someone may be in danger"],
  ["spam", "Spam or ads"],
  ["other", "Something else"],
];

export function ReadingNote({ bottle, onClose, onLetGo, onReport, onBlock }) {
  const [mode, setMode] = useState("read"); // read | report | block | done
  const [reason, setReason] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [doneText, setDoneText] = useState("");
  const [failed, setFailed] = useState("");

  useEffect(() => {
    setMode("read");
    setReason("");
    setAlsoBlock(false);
    setFailed("");
  }, [bottle?.id]);

  const run = async (fn, text) => {
    setBusy(true);
    setFailed("");
    try {
      await fn();
      setDoneText(text);
      setMode("done");
    } catch (err) {
      setFailed(err?.response?.data?.error || "That didn't go through. Try again.");
    } finally {
      setBusy(false);
    }
  };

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
          aria-label="Message from the sea"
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
            <span className="absolute inset-x-0 top-0 h-2 rounded-t-xl bg-[#d9cba6]" />
            <span className="absolute inset-x-0 bottom-0 h-2 rounded-b-xl bg-[#d9cba6]" />

            {bottle.system ? (
              <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-[#7a6a4c] mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                {CREATURES[bottle.creature]?.label || "Shell"} · written by the app, not a person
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

            {mode === "read" && (
              <>
                <div className="mt-7 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-sm text-[#5b4d36]/80 rounded-full px-4 py-1.5 hover:bg-[#5b4d36]/10 transition-colors"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => onLetGo(bottle)}
                    autoFocus
                    className="text-sm text-[#5b4d36] border border-[#5b4d36]/30 rounded-full px-5 py-1.5 hover:bg-[#5b4d36]/10 transition-colors"
                  >
                    Let it go
                  </button>
                </div>
                <div className="mt-5 flex justify-center gap-5 text-[11px] text-[#7a6a4c]">
                  <button type="button" onClick={() => setMode("report")} className="inline-flex items-center gap-1 hover:text-[#3b3226]">
                    <Flag className="w-3 h-3" /> Report
                  </button>
                  {!bottle.system && (
                    <button type="button" onClick={() => setMode("block")} className="inline-flex items-center gap-1 hover:text-[#3b3226]">
                      <Ban className="w-3 h-3" /> Block sender
                    </button>
                  )}
                </div>
              </>
            )}

            {mode === "report" && (
              <div className="mt-6 border-t border-[#5b4d36]/15 pt-5">
                <p className="text-sm text-[#3b3226] mb-3">What's wrong with this message?</p>
                <div className="space-y-1.5" role="radiogroup" aria-label="Reason">
                  {REASONS.map(([value, label]) => (
                    <label key={value} className="flex items-center gap-2 text-sm text-[#3b3226] cursor-pointer">
                      <input
                        type="radio"
                        name="reason"
                        value={value}
                        checked={reason === value}
                        onChange={() => setReason(value)}
                        className="accent-[#5b4d36]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                {!bottle.system && (
                  <label className="mt-4 flex items-start gap-2 text-xs text-[#5b4d36] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alsoBlock}
                      onChange={(e) => setAlsoBlock(e.target.checked)}
                      className="mt-0.5 accent-[#5b4d36]"
                    />
                    Also block this sender, so their bottles never reach me again
                  </label>
                )}
                {failed && <p className="mt-3 text-xs text-rose-700">{failed}</p>}
                <div className="mt-5 flex justify-center gap-3">
                  <button type="button" onClick={() => setMode("read")} className="text-sm text-[#5b4d36]/80 rounded-full px-4 py-1.5 hover:bg-[#5b4d36]/10">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!reason || busy}
                    onClick={() =>
                      run(
                        () => onReport(bottle, reason, alsoBlock),
                        alsoBlock
                          ? "Thank you. It's been reported, removed from your shore, and you won't get bottles from this sender again."
                          : "Thank you. It's been reported and removed from your shore."
                      )
                    }
                    className="text-sm text-[#5b4d36] border border-[#5b4d36]/30 rounded-full px-5 py-1.5 hover:bg-[#5b4d36]/10 disabled:opacity-40"
                  >
                    {busy ? "Sending…" : "Send report"}
                  </button>
                </div>
              </div>
            )}

            {mode === "block" && (
              <div className="mt-6 border-t border-[#5b4d36]/15 pt-5 text-center">
                <p className="text-sm text-[#3b3226]">Block this sender?</p>
                <p className="mt-1 text-xs text-[#5b4d36]">
                  This message leaves your shore, and their bottles will never reach you again. They won't know.
                </p>
                {failed && <p className="mt-3 text-xs text-rose-700">{failed}</p>}
                <div className="mt-5 flex justify-center gap-3">
                  <button type="button" onClick={() => setMode("read")} className="text-sm text-[#5b4d36]/80 rounded-full px-4 py-1.5 hover:bg-[#5b4d36]/10">
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => onBlock(bottle), "Blocked. You won't get bottles from this sender again.")}
                    className="text-sm text-[#5b4d36] border border-[#5b4d36]/30 rounded-full px-5 py-1.5 hover:bg-[#5b4d36]/10 disabled:opacity-40"
                  >
                    {busy ? "Blocking…" : "Block"}
                  </button>
                </div>
              </div>
            )}

            {mode === "done" && (
              <div className="mt-6 border-t border-[#5b4d36]/15 pt-5 text-center">
                <p className="text-sm text-[#3b3226]">{doneText}</p>
                <button
                  type="button"
                  onClick={onClose}
                  autoFocus
                  className="mt-5 text-sm text-[#5b4d36] border border-[#5b4d36]/30 rounded-full px-5 py-1.5 hover:bg-[#5b4d36]/10"
                >
                  Close
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
