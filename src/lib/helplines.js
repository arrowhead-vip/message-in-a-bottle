// Crisis help lines by country (two-letter code), used when someone casts a
// message that suggests they may hurt themselves, and in Settings.
// Anywhere not listed falls back to Find A Helpline, which covers 175+ countries.
//
// Checked Dec 2026: PH, CA, FR, ZA, GB text line, SG emergency number.
// The rest are long-standing national numbers; double-check them before launch.

export const HELPLINES = {
  PH: { country: "Philippines", name: "NCMH Crisis Hotline", call: "1553", alt: "0919-057-1553 (Smart) · 0917-899-8727 (Globe)", emergency: "911" },
  US: { country: "United States", name: "988 Suicide & Crisis Lifeline", call: "988", text: "988", emergency: "911" },
  CA: { country: "Canada", name: "9-8-8 Suicide Crisis Helpline", call: "988", text: "988", emergency: "911" },
  GB: { country: "United Kingdom", name: "Samaritans", call: "116 123", alt: "Text SHOUT to 85258", emergency: "999" },
  IE: { country: "Ireland", name: "Samaritans", call: "116 123", emergency: "112" },
  AU: { country: "Australia", name: "Lifeline", call: "13 11 14", emergency: "000" },
  NZ: { country: "New Zealand", name: "Need to talk?", call: "1737", text: "1737", emergency: "111" },
  SG: { country: "Singapore", name: "Samaritans of Singapore", call: "1767", emergency: "995" },
  MY: { country: "Malaysia", name: "Befrienders KL", call: "03-7627 2929", emergency: "999" },
  IN: { country: "India", name: "Tele-MANAS", call: "14416", emergency: "112" },
  FR: { country: "France", name: "3114 (prévention du suicide)", call: "3114", emergency: "112" },
  DE: { country: "Germany", name: "TelefonSeelsorge", call: "0800 111 0 111", emergency: "112" },
  ES: { country: "Spain", name: "Línea 024", call: "024", emergency: "112" },
  ZA: { country: "South Africa", name: "SADAG", call: "0800 567 567", emergency: "112" },
};

export function findHelpline(code) {
  return (code && HELPLINES[code]) || null;
}

export function helplineDirectory(code) {
  return code ? `https://findahelpline.com/countries/${code.toLowerCase()}` : "https://findahelpline.com";
}

export function telHref(number) {
  return `tel:${number.replace(/[^\d+]/g, "")}`;
}

// The region chosen in Settings ("auto" = from the connection).
const KEY = "mib-region";
export function getRegionSetting() {
  try {
    return localStorage.getItem(KEY) || "auto";
  } catch {
    return "auto";
  }
}
export function setRegionSetting(value) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* ignore */
  }
}
