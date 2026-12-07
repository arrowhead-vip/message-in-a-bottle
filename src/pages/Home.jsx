import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import OceanBackground from "@/components/OceanBackground";
import CastBottle from "@/components/CastBottle";
import Shore from "@/components/Shore";
import NotifyToggle from "@/components/NotifyToggle";
import SoundToggle from "@/components/SoundToggle";
import SettingsPanel from "@/components/SettingsPanel";
import AgeGate, { isAdult } from "@/components/AgeGate";
import WelcomePopup, { hasSeenWelcome } from "@/components/WelcomePopup";
import { cn } from "@/lib/utils";

// A notification tap opens /?view=shore
function initialView() {
  try {
    return new URLSearchParams(window.location.search).get("view") === "shore" ? "shore" : "cast";
  } catch {
    return "cast";
  }
}

export default function Home() {
  const [view, setView] = useState(initialView);
  const [fromNotification] = useState(() => initialView() === "shore");
  // new people see "what is this?" once, right after the age question
  const [welcome, setWelcome] = useState(() => (isAdult() && !hasSeenWelcome() ? "first" : null));

  return (
    <div className="min-h-screen relative flex flex-col">
      <OceanBackground />
      <AgeGate onAdult={() => !hasSeenWelcome() && setWelcome("first")} />
      <WelcomePopup open={!!welcome} first={welcome === "first"} onClose={() => setWelcome(null)} />
      <div className="fixed top-3 right-3 z-40 flex items-start gap-2">
        <SoundToggle />
        <NotifyToggle />
        <SettingsPanel />
      </div>

      {/* Header */}
      <header className="pt-12 pb-4 px-6 text-center">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="font-display text-3xl sm:text-4xl text-cyan-50/95 tracking-wide"
        >
          Message In A Bottle
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="text-xs text-cyan-200/40 mt-2 tracking-[0.2em] uppercase"
        >
          Share. Send. Forget.
        </motion.p>
      </header>

      {/* View Toggle */}
      <div className="flex justify-center mb-8 px-6">
        <div className="inline-flex rounded-full bg-white/5 backdrop-blur-sm border border-white/10 p-1">
          <ToggleButton
            active={view === "cast"}
            onClick={() => setView("cast")}
          >
            Cast
          </ToggleButton>
          <ToggleButton
            active={view === "shore"}
            onClick={() => setView("shore")}
          >
            Shore
          </ToggleButton>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex items-start justify-center px-6 pb-32">
        <AnimatePresence mode="wait">
          {view === "cast" ? (
            <motion.div
              key="cast"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="w-full flex justify-center pt-4"
            >
              <CastBottle />
            </motion.div>
          ) : (
            <motion.div
              key="shore"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="w-full flex justify-center pt-4"
            >
              <Shore autoCheck={fromNotification} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="pb-8 px-6 text-center relative z-10">
        <p className="text-[11px] text-cyan-200/20 leading-relaxed max-w-xs mx-auto">
          No profiles. No replies. No connections.
          <br />
          Just knowing someone, somewhere, is here too.
        </p>
      </footer>
    </div>
  );
}

function ToggleButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-8 py-2 rounded-full text-sm transition-all duration-300",
        active
          ? "bg-cyan-400/20 text-cyan-50 shadow-sm"
          : "text-cyan-200/40 hover:text-cyan-200/70"
      )}
    >
      {children}
    </button>
  );
}