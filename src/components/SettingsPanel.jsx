import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Settings as SettingsIcon, X } from "lucide-react";
import { api, getDeviceId } from "@/lib/api";
import { HELPLINES, getRegionSetting, setRegionSetting } from "@/lib/helplines";
import CareCard from "@/components/CareCard";
import WelcomePopup from "@/components/WelcomePopup";

// App settings. Region decides which help line we suggest: by default it comes
// from the internet connection (country only, no location permission, nothing
// stored); people can pick their country here instead.

export default function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState(getRegionSetting);
  const [detected, setDetected] = useState(null);
  const [showId, setShowId] = useState(false);
  const [about, setAbout] = useState(false);

  useEffect(() => {
    if (!open || detected) return;
    api.post("/api/region").then(({ data }) => setDetected(data.country || "")).catch(() => setDetected(""));
  }, [open, detected]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const choose = (value) => {
    setRegion(value);
    setRegionSetting(value);
  };

  const detectedName = detected ? HELPLINES[detected]?.country || detected : null;
  const effective = region === "auto" ? detected || null : region;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Settings"
        className="flex items-center rounded-full bg-white/5 backdrop-blur-sm border border-white/10 p-2 text-cyan-100/60 hover:bg-white/10 hover:text-cyan-100 transition-colors"
      >
        <SettingsIcon className="w-3.5 h-3.5" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#020812]/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#071426] border border-white/10 px-6 pt-6 pb-8 text-left"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl text-cyan-50/90">Settings</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close settings"
                  className="p-2 rounded-full text-cyan-100/60 hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <section className="mb-7">
                <label htmlFor="region" className="block text-xs uppercase tracking-widest text-cyan-200/50 mb-2">
                  Region for help lines
                </label>
                <select
                  id="region"
                  value={region}
                  onChange={(e) => choose(e.target.value)}
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-sm text-cyan-50 focus:outline-none focus:ring-1 focus:ring-cyan-300/40"
                >
                  <option value="auto">
                    Automatic{detected === null ? "" : detectedName ? ` (${detectedName})` : " (not detected)"}
                  </option>
                  {Object.entries(HELPLINES)
                    .sort((a, b) => a[1].country.localeCompare(b[1].country))
                    .map(([code, h]) => (
                      <option key={code} value={code}>
                        {h.country}
                      </option>
                    ))}
                </select>
                <p className="text-xs text-cyan-100/40 leading-relaxed mt-2">
                  Automatic uses the country of your internet connection, with no location permission needed and
                  nothing saved. Choose your country if it's wrong (for example on a VPN).
                </p>
              </section>

              <section className="mb-7">
                <p className="text-xs uppercase tracking-widest text-cyan-200/50 mb-3">Need to talk to someone?</p>
                <CareCard key={effective || "none"} detected={effective} compact />
              </section>

              <section>
                <p className="text-xs uppercase tracking-widest text-cyan-200/50 mb-2">About</p>
                <button
                  type="button"
                  onClick={() => setAbout(true)}
                  className="mb-3 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-cyan-50/90 hover:bg-white/10"
                >
                  What is Message In A Bottle?
                </button>
                <p className="text-xs text-cyan-100/40 leading-relaxed">
                  Message In A Bottle is for people 18 and over. Messages are anonymous and are deleted within a day.
                </p>
                <p className="text-xs text-cyan-100/40 leading-relaxed mt-3">
                  <a href="/privacy.html" className="underline underline-offset-4 hover:text-cyan-100">Privacy policy</a>
                  {" · "}
                  <a href="/terms.html" className="underline underline-offset-4 hover:text-cyan-100">Terms of use</a>
                </p>
                <button
                  type="button"
                  onClick={() => setShowId((v) => !v)}
                  className="mt-3 text-xs text-cyan-100/40 underline underline-offset-4 hover:text-cyan-100"
                >
                  {showId ? "Hide my device ID" : "Show my device ID"}
                </button>
                {showId && (
                  <p className="mt-1 text-[11px] font-mono text-cyan-100/60 break-all select-all">{getDeviceId()}</p>
                )}
              </section>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <WelcomePopup open={about} onClose={() => setAbout(false)} />
    </>
  );
}
