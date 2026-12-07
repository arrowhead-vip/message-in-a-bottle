import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// First visit: Message In A Bottle is for adults (18+). The answer is remembered
// on this device. Under 18 keeps the app closed on this device.

const KEY = "mib-age";

function load() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function save(value) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* ignore */
  }
}

export function isAdult() {
  return load() === "adult";
}

export default function AgeGate({ onAdult }) {
  const [answer, setAnswer] = useState(load);

  const choose = (value) => {
    save(value);
    setAnswer(value);
    if (value === "adult") onAdult?.();
  };

  return (
    <AnimatePresence>
      {answer !== "adult" && (
        <motion.div
          key="gate"
          className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-[#050d1a]/95 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Age check"
        >
          <div className="w-full max-w-sm text-center">
            <h1 className="font-display text-3xl text-cyan-50/90 mb-2">Message In A Bottle</h1>
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/40 mb-8">Share. Send. Forget.</p>

            {answer === "minor" ? (
              <p className="text-sm text-cyan-100/60 leading-relaxed">
                Sorry, this ocean is only for people 18 and over. Take good care of yourself.
              </p>
            ) : (
              <>
                <p className="text-sm text-cyan-100/70 leading-relaxed mb-8">
                  Here, strangers share anonymous thoughts. It's for people 18 and over.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => choose("adult")}
                    className="rounded-full border border-cyan-300/40 px-6 py-2.5 text-sm text-cyan-100 hover:bg-cyan-400/10"
                  >
                    I'm 18 or older
                  </button>
                  <button
                    type="button"
                    onClick={() => choose("minor")}
                    className="rounded-full px-6 py-2.5 text-sm text-cyan-100/50 hover:bg-white/5"
                  >
                    I'm under 18
                  </button>
                </div>
                <p className="mt-8 text-[11px] text-cyan-100/35">
                  By continuing you agree to the{" "}
                  <a href="/terms.html" className="underline underline-offset-4">terms</a> and{" "}
                  <a href="/privacy.html" className="underline underline-offset-4">privacy policy</a>.
                </p>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
