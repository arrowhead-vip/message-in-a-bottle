import { api } from "@/lib/api";
import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Waves, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MOOD_STYLES = {
  good: { dot: "bg-amber-400", label: "Bright", text: "text-amber-300" },
  neutral: { dot: "bg-sky-400", label: "Calm", text: "text-sky-300" },
  bad: { dot: "bg-slate-400", label: "Stormy", text: "text-slate-300" },
};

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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="text-center mb-6">
        <h2 className="font-display text-2xl text-cyan-50/90 mb-2">
          The Shore
        </h2>
        <p className="text-sm text-cyan-200/50 leading-relaxed">
          Thoughts that washed up for you. Read them. Let them go.
        </p>
      </div>

      {hasLoaded && bottles.length > 0 && (
        <div className="text-center mb-5">
          <span className="text-xs text-cyan-200/40 uppercase tracking-widest">
            {receivedToday} of {dailyLimit} washed up today
          </span>
        </div>
      )}

      <AnimatePresence mode="popLayout">
        {bottles.map((bottle, i) => {
          const mood = MOOD_STYLES[bottle.mood] || MOOD_STYLES.neutral;
          return (
            <motion.div
              key={bottle.id || i}
              initial={{ opacity: 0, y: 30, rotate: -1 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className={cn(
                "mb-4 rounded-2xl backdrop-blur-xl border p-5 shadow-xl",
                bottle.system
                  ? "bg-cyan-400/[0.03] border-dashed border-cyan-200/15"
                  : "bg-white/5 border-white/10"
              )}
            >
              {bottle.system ? (
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-200/50" />
                  <span className="text-xs text-cyan-200/60">
                    Starter bottle · written by the app, not a person
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-3">
                  <span className={cn("w-1.5 h-1.5 rounded-full", mood.dot)} />
                  <span className={cn("text-xs", mood.text)}>{mood.label}</span>
                  <span className="text-xs text-cyan-200/25 ml-auto">
                    {timeAgo(bottle.created_date)}
                  </span>
                </div>
              )}
              <p
                className={cn(
                  "leading-relaxed font-body text-[15px]",
                  bottle.system ? "text-cyan-50/60 italic" : "text-cyan-50/80"
                )}
              >
                {bottle.message}
              </p>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {hasLoaded && bottles.length === 0 && !error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <p className="text-cyan-200/40 leading-relaxed">
            The shore is empty. The tide hasn't brought anything yet.
          </p>
        </motion.div>
      )}

      {error && (
        <p className="text-sm text-rose-300/80 text-center py-6 leading-relaxed">
          {error}
        </p>
      )}

      {!hasLoaded && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <p className="text-cyan-200/40 mb-6 leading-relaxed">
            Walk to the water's edge and see what the tide has brought.
          </p>
        </motion.div>
      )}

      <div className="flex justify-center mt-6">
        <Button
          onClick={checkShore}
          disabled={loading}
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
              {hasLoaded && !canReceiveMore
                ? "The ocean is quiet now"
                : "Check the shore"}
            </>
          )}
        </Button>
      </div>

      {hasLoaded && !canReceiveMore && (
        <p className="text-xs text-cyan-200/30 text-center mt-4 leading-relaxed">
          You've received all the bottles the ocean has for you today. Come back tomorrow.
        </p>
      )}
    </motion.div>
  );
}