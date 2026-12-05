// Ads (Google AdSense). Off until ADSENSE_CLIENT is filled in.
//
// To turn ads on after AdSense approves the site:
//   1. ADSENSE_CLIENT = your publisher ID, e.g. "ca-pub-1234567890123456"
//   2. ADSENSE_SLOT   = the ad unit ID of a "Display" responsive ad unit
//   3. put the same publisher ID in public/ads.txt
// AdSense also works inside the Play Store app (Trusted Web Activity), so this
// one setup covers both.
//
// Preview the placements without an account: open the site with ?ads=preview

export const ADSENSE_CLIENT = "";
export const ADSENSE_SLOT = "";

export function adsMode() {
  try {
    if (new URLSearchParams(window.location.search).get("ads") === "preview") return "preview";
  } catch {
    /* ignore */
  }
  return ADSENSE_CLIENT && ADSENSE_SLOT ? "live" : "off";
}

let loading = null;
export function loadAdSense() {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return loading;
}
