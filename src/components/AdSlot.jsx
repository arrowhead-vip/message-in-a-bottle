import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ADSENSE_CLIENT, ADSENSE_SLOT, adsMode, loadAdSense } from "@/lib/ads";

// One quiet banner at the bottom of a screen. Renders nothing while ads are off.
// Never used inside the opened note, the age notice, Settings, or the help line.
export default function AdSlot({ className = "" }) {
  const mode = adsMode();
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (mode !== "live") return;
    let cancelled = false;
    loadAdSense()
      .then(() => {
        if (cancelled || !ref.current || ref.current.dataset.filled) return;
        ref.current.dataset.filled = "1";
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      })
      .catch(() => !cancelled && setFailed(true)); // blocked by an ad blocker: just show nothing
    return () => {
      cancelled = true;
    };
  }, [mode]);

  if (mode === "off" || failed) return null;

  return (
    <motion.aside
      aria-label="Advertisement"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.2, duration: 1 }}
      className={`w-full max-w-md mx-auto mt-14 ${className}`}
    >
      <p className="text-[10px] uppercase tracking-[0.25em] text-cyan-200/25 text-center mb-1.5">Advertisement</p>
      {mode === "preview" ? (
        <div className="h-[90px] rounded-xl border border-dashed border-cyan-200/20 flex items-center justify-center text-xs text-cyan-200/30">
          Ad space (preview)
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden opacity-80 hover:opacity-100 transition-opacity min-h-[90px]">
          <ins
            ref={ref}
            className="adsbygoogle"
            style={{ display: "block" }}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={ADSENSE_SLOT}
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        </div>
      )}
    </motion.aside>
  );
}
