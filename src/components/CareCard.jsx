import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Phone, MessageCircle, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import { findHelpline, helplineDirectory, telHref, getRegionSetting } from "@/lib/helplines";

// A gentle note with a local help line. Never says anything about moderation.
// `detected` is the country the server saw; Settings can override it.
export function useRegion(detected) {
  const [region, setRegion] = useState(() => {
    const s = getRegionSetting();
    return s !== "auto" ? s : detected || null;
  });
  useEffect(() => {
    const s = getRegionSetting();
    if (s !== "auto") return setRegion(s);
    if (detected) return setRegion(detected);
    api.post("/api/region").then(({ data }) => setRegion(data.country || null)).catch(() => {});
  }, [detected]);
  return region;
}

export default function CareCard({ detected, delay = 0, compact = false }) {
  const region = useRegion(detected);
  const line = findHelpline(region);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.8 }}
      className="w-full max-w-sm mx-auto rounded-2xl border border-cyan-200/20 px-5 py-5 text-left"
    >
      {!compact && (
        <p className="font-display text-lg text-cyan-50/90 leading-snug mb-2">
          Whatever you're carrying, you don't have to carry it alone.
        </p>
      )}
      <p className="text-sm text-cyan-100/60 leading-relaxed mb-4">
        If you'd like to talk to someone, kind people are there right now. It's free and private.
      </p>

      {line ? (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-cyan-200/50">{line.name}</p>
          <div className="flex flex-wrap gap-2">
            <a
              href={telHref(line.call)}
              className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 px-4 py-2 text-sm text-cyan-100 hover:bg-cyan-400/10"
            >
              <Phone className="w-4 h-4" /> Call {line.call}
            </a>
            {line.text && (
              <a
                href={`sms:${line.text}`}
                className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 px-4 py-2 text-sm text-cyan-100/80 hover:bg-cyan-400/10"
              >
                <MessageCircle className="w-4 h-4" /> Text {line.text}
              </a>
            )}
          </div>
          {line.alt && <p className="text-xs text-cyan-100/45">{line.alt}</p>}
          <p className="text-xs text-cyan-100/45 pt-1">
            If you're in danger right now, call {line.emergency}.
          </p>
        </div>
      ) : (
        <p className="text-xs text-cyan-100/45">If you're in danger right now, call your local emergency number.</p>
      )}

      <a
        href={helplineDirectory(region)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-1.5 text-xs text-cyan-200/70 underline underline-offset-4 hover:text-cyan-100"
      >
        {line ? "More help lines" : "Find a help line near you"} <ExternalLink className="w-3 h-3" />
      </a>
    </motion.div>
  );
}
