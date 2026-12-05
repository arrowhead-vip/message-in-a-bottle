import { api } from "@/lib/api";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Send, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CastSequence from "@/components/CastSequence";
import CareCard from "@/components/CareCard";
import AdSlot from "@/components/AdSlot";

// The invitation above the text box changes each time, from light to heavy.
const PROMPTS = [
  "Write what weighs on you.",
  "Say the thing you haven't said out loud.",
  "What's on your mind tonight?",
  "Share a small joy, a quiet worry, or a hope.",
  "Tell the ocean something no one else knows.",
  "Write the words you've been holding onto.",
  "Something you're grateful for? Something you regret?",
  "What would you tell a stranger if no one would ever know?",
  "Let go of a thought that's been taking up space.",
  "Write down a wish, big or small.",
];

function pickPrompt(previous) {
  let next;
  do {
    next = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
  } while (next === previous && PROMPTS.length > 1);
  return next;
}

const MOODS = [
  { value: "good", label: "Bright", desc: "Sharing light", color: "bg-amber-400", ring: "ring-amber-400/50", text: "text-amber-300", glass: "text-amber-200/80" },
  { value: "neutral", label: "Calm", desc: "Just a thought", color: "bg-sky-400", ring: "ring-sky-400/50", text: "text-sky-300", glass: "text-cyan-200/70" },
  { value: "bad", label: "Stormy", desc: "Weathering it", color: "bg-slate-400", ring: "ring-slate-400/50", text: "text-slate-300", glass: "text-slate-300/70" },
];

export default function CastBottle() {
  const [message, setMessage] = useState("");
  const [mood, setMood] = useState("neutral");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [thrown, setThrown] = useState(false);
  const [error, setError] = useState(null);
  const [warning, setWarning] = useState(null);
  const [care, setCare] = useState(null); // { country } when a gentle help line should show
  const [prompt, setPrompt] = useState(pickPrompt);

  const handleCast = async () => {
    if (!message.trim() || loading) return;
    setLoading(true);
    setError(null);
    setWarning(null);
    try {
      const res = await api.post("/api/cast", {
        message: message.trim(),
        mood,
      });
      if (res.data.error) {
        setError(res.data.error);
      } else {
        setResult(res.data.message || "Your thought is adrift on the ocean now.");
        setCare(res.data.care ? { country: res.data.country || null } : null);
      }
    } catch (err) {
      const data = err?.response?.data;
      if (data?.blocked && data?.strikesRemaining > 0) {
        setWarning(data);
      } else {
        setError(data?.error || err?.message || "The ocean is restless. Try again later.");
      }
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setMessage("");
    setMood("neutral");
    setResult(null);
    setThrown(false);
    setError(null);
    setWarning(null);
    setCare(null);
    setPrompt((p) => pickPrompt(p));
  };

  if (result) {
    const glass = MOODS.find((m) => m.value === mood)?.glass;
    return (
      <div className="flex flex-col items-center text-center max-w-md mx-auto w-full pt-16">
        <CastSequence text={message} glass={glass} onThrown={() => setThrown(true)} />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={thrown ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ delay: thrown ? 1.8 : 0, duration: 0.8 }}
          className="flex flex-col items-center"
        >
          <p className="text-lg font-display text-cyan-50/90 leading-relaxed mb-8">
            {result}
          </p>
          {care && (
            <div className="mb-8 w-full">
              <CareCard detected={care.country} delay={0.6} />
            </div>
          )}
          <Button
            onClick={reset}
            variant="outline"
            className="border-cyan-400/30 text-cyan-200 hover:bg-cyan-400/10 hover:text-cyan-100"
          >
            Cast another
          </Button>
          {/* no ad after the help line appears */}
          {!care && <AdSlot />}
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="text-center mb-8">
        <h2 className="font-display text-2xl text-cyan-50/90 mb-2">
          Cast a thought
        </h2>
        <p className="text-sm text-cyan-200/50 leading-relaxed">
          {prompt} Send it adrift. No one will know it was you.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 mb-6">
        <AlertTriangle className="w-4 h-4 text-amber-300/80 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/70 leading-relaxed text-left">
          No contact details — no emails, numbers, handles, links or locations, even disguised.
          Each attempt earns a warning, and five warnings ban this device for good.
        </p>
      </div>

      <div className="relative rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 p-5 shadow-2xl">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 500))}
          placeholder="The tide is listening…"
          rows={5}
          className="w-full bg-transparent text-cyan-50 placeholder:text-cyan-200/30 resize-none focus:outline-none text-base leading-relaxed font-body"
          disabled={loading}
        />
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
          <span className={cn(
            "text-xs",
            message.length > 450 ? "text-amber-300/70" : "text-cyan-200/30"
          )}>
            {message.length} / 500
          </span>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs text-cyan-200/40 mb-3 text-center uppercase tracking-widest">
          How does it feel?
        </p>
        <div className="flex justify-center gap-3">
          {MOODS.map((m) => (
            <button
              key={m.value}
              onClick={() => setMood(m.value)}
              disabled={loading}
              className={cn(
                "flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl transition-all",
                "border",
                mood === m.value
                  ? `bg-white/10 ring-2 ${m.ring} border-transparent`
                  : "bg-white/5 border-white/5 hover:bg-white/10 opacity-60 hover:opacity-100"
              )}
            >
              <span className={cn("w-2.5 h-2.5 rounded-full", m.color)} />
              <span className="text-xs text-cyan-50/80">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {warning && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3"
          >
            <p className="flex items-center gap-2 text-sm text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Warning {warning.strikes} of {warning.strikes + warning.strikesRemaining}
            </p>
            <p className="text-xs text-amber-200/70 mt-1 leading-relaxed">
              Contact information is not allowed. {warning.strikesRemaining}{" "}
              {warning.strikesRemaining === 1 ? "warning" : "warnings"} left before this device is banned.
            </p>
          </motion.div>
        )}

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-sm text-rose-300/80 text-center mt-4 leading-relaxed"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-6 flex justify-center">
        <Button
          onClick={handleCast}
          disabled={!message.trim() || loading}
          className="bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-50 border border-cyan-400/20 px-8 py-2.5 rounded-full backdrop-blur-sm transition-all disabled:opacity-30"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Casting…
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Cast into the ocean
            </>
          )}
        </Button>
      </div>

      <AdSlot />
    </motion.div>
  );
}
