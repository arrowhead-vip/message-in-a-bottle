import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// First visit: Message In A Bottle is for adults (18+), and people must agree to
// the terms before they can cast (Google Play's user-generated content rules).
// Both answers are remembered on this device. Under 18 keeps the app closed here.
// Bump TERMS_VERSION when the terms change, so everyone agrees to the new ones.

const KEY = "mib-age";
const TERMS_KEY = "mib-terms";
const TERMS_VERSION = "2026-12-07";

function termsAccepted() {
  try {
    return localStorage.getItem(TERMS_KEY) === TERMS_VERSION;
  } catch {
    return false;
  }
}

function acceptTerms() {
  try {
    localStorage.setItem(TERMS_KEY, TERMS_VERSION);
  } catch {
    /* ignore */
  }
}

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
  return load() === "adult" && termsAccepted();
}

export default function AgeGate({ onAdult }) {
  const [answer, setAnswer] = useState(() => (load() === "adult" && !termsAccepted() ? null : load()));
  const [agreed, setAgreed] = useState(false);

  const choose = (value) => {
    if (value === "adult") acceptTerms();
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
                <label className="mb-6 flex items-start gap-3 text-left text-sm text-cyan-100/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-cyan-400"
                  />
                  <span>
                    I agree to the{" "}
                    <a href="/terms.html" className="underline underline-offset-4 text-cyan-100">terms of use</a> and{" "}
                    <a href="/privacy.html" className="underline underline-offset-4 text-cyan-100">privacy policy</a>,
                    including no contact details and no harmful content.
                  </span>
                </label>
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => choose("adult")}
                    disabled={!agreed}
                    className="rounded-full border border-cyan-300/40 px-6 py-2.5 text-sm text-cyan-100 hover:bg-cyan-400/10 disabled:opacity-35 disabled:hover:bg-transparent"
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
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
