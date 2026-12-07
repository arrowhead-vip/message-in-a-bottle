import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import AboutContent from "@/components/AboutContent";

// The "what is this?" popup: shown once to new people after the age question,
// and any time from Settings > About.

const KEY = "mib-welcomed";

export function hasSeenWelcome() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true; // storage blocked: don't nag every visit
  }
}

export function markWelcomeSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
}

export default function WelcomePopup({ open, onClose, first = false }) {
  const close = () => {
    markWelcomeSeen();
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="welcome"
          className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center bg-[#020812]/75 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label="About Message In A Bottle"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full sm:max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#071426] border border-white/10 px-6 pt-7 pb-8"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 28, delay: first ? 0.2 : 0 }}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute top-4 right-4 p-2 rounded-full text-cyan-100/50 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-display text-3xl text-cyan-50/90 mb-1 pr-8">
              {first ? "Welcome to the shore" : "About"}
            </h2>
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/40 mb-6">Message In A Bottle</p>

            <AboutContent />

            <div className="mt-8 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={close}
                autoFocus
                className="rounded-full border border-cyan-300/40 px-8 py-2.5 text-sm text-cyan-100 hover:bg-cyan-400/10"
              >
                {first ? "Cast your first thought" : "Back to the ocean"}
              </button>
              <a href="/about.html" className="text-[11px] text-cyan-100/35 underline underline-offset-4">
                Open as a page
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
