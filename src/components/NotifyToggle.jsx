import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

// Always-visible switch: "Tell me when something washes up".
// Uses the browser's push notifications through /sw.js.

function supported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function isIOS() {
  return typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function keyToBytes(base64url) {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  return reg ? reg.pushManager.getSubscription() : null;
}

export default function NotifyToggle() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const canPush = supported();

  useEffect(() => {
    if (!canPush) return;
    currentSubscription()
      .then((sub) => setOn(!!sub && Notification.permission === "granted"))
      .catch(() => {});
  }, [canPush]);

  const flash = (text) => {
    setNote(text);
    setTimeout(() => setNote(null), 6000);
  };

  const turnOn = async () => {
    if (!canPush) {
      flash(
        isIOS()
          ? "On iPhone, tap Share → Add to Home Screen first, then open the app from there to turn on notifications."
          : "This browser doesn't support notifications."
      );
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      flash("Notifications are blocked. You can allow them in your browser's site settings.");
      return;
    }
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const { data } = await api.post("/api/notify/key");
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(data.publicKey) });
    }
    await api.post("/api/notify/subscribe", { endpoint: sub.endpoint });
    setOn(true);
    flash("We'll let you know when something washes up on your shore.");
  };

  const turnOff = async () => {
    const sub = canPush ? await currentSubscription() : null;
    if (sub) await sub.unsubscribe().catch(() => {});
    await api.post("/api/notify/unsubscribe");
    setOn(false);
    flash("Notifications are off.");
  };

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await (on ? turnOff() : turnOn());
    } catch (err) {
      flash(err?.message || "Couldn't change notifications. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed top-3 right-3 z-40 flex flex-col items-end gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Notify me when something washes up"
        onClick={toggle}
        className="flex items-center gap-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 pl-3 pr-1.5 py-1.5 text-xs text-cyan-100/70 hover:bg-white/10 transition-colors"
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : on ? (
          <Bell className="w-3.5 h-3.5 text-cyan-200" />
        ) : (
          <BellOff className="w-3.5 h-3.5" />
        )}
        <span className="hidden sm:inline">Notify me</span>
        <span
          className={cn(
            "relative w-8 h-[18px] rounded-full transition-colors",
            on ? "bg-cyan-400/60" : "bg-white/15"
          )}
        >
          <span
            className={cn(
              "absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white transition-all",
              on ? "left-[16px]" : "left-[2px]"
            )}
          />
        </span>
      </button>
      {note && (
        <p role="status" className="max-w-[260px] text-right text-[11px] leading-snug text-cyan-100/80 bg-[#071426]/90 border border-white/10 rounded-lg px-3 py-2">
          {note}
        </p>
      )}
    </div>
  );
}
