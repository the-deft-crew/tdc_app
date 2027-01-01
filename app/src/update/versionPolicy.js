// app/src/update/versionPolicy.js
// The update rules (feat/app-update-screen). The admin sets them (portal: Feature switches → app version);
// the server sends them at GET /api/app/version-policy?platform=android|ios (feat/app-version-v2: each store's own
// versions; an admin switch turns it all off).
//   below minimum      → "required": a full screen with "update now" (it can't be closed)
//   below recommended  → "recommended": a banner the student can close (once per recommended version)
//   otherwise, switched off, or no / broken policy → nothing (a server problem never blocks the app)
// Both screens show two lines: English, then a short Roman Urdu one (the admin's, else the built-in ones).
// "later" on the banner hides it for 24 hours; a newer recommended version shows it again at once.
// No React Native here, so the rules are tested on their own (tests/app/app-update.test.js).
const VERSION_RE = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;

export const PLAY_STORE_PACKAGE = "com.aqkhan110.tdc";
export const APP_STORE_ID = "6765877675";
export const STORES = {
  android: `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE}`,
  ios: `https://apps.apple.com/app/id${APP_STORE_ID}`,
};

export const isVersion = (v) => VERSION_RE.test(String(v || ""));

export const LATER_MS = 24 * 60 * 60 * 1000;
// the built-in lines (when the admin left a message empty); {v} = the version to update to
export const DEFAULT_LINES = Object.freeze({
  required: Object.freeze({
    en: "this version of tdc is too old to keep working. update to {v} to carry on, it takes a minute.",
    roman_ur: "ye version purana ho gaya hai. app chalane ke liye update karein.",
  }),
  recommended: Object.freeze({
    en: "update for the latest features and fixes.",
    roman_ur: "naya version aa gaya hai, update kar lein.",
  }),
});
const line = (v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : "");

/** { en, roman_ur }: the admin's lines, else the built-in ones for that state */
export function linesFor(state, policy, target) {
  const d = DEFAULT_LINES[state] || DEFAULT_LINES.recommended;
  const en = line(policy?.message_en) || line(policy?.message) || d.en;
  const ru = line(policy?.message_roman_ur) || d.roman_ur;
  return { en: en.replace("{v}", target || "the new version"), roman_ur: ru.replace("{v}", target || "") };
}

/** "later" was tapped less than 24 h ago (the saved value is the time it was tapped) */
export function laterActive(saved, now = Date.now()) {
  const t = Number(saved);
  return Number.isFinite(t) && t > 0 && t <= now + 60 * 1000 && now - t < LATER_MS;
}

/** -1 | 0 | 1, by numbers (1.3.10 > 1.3.9) */
export function compareVersions(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

/** { state: "required" | "recommended" | null, target, message } */
export function decide(current, policy) {
  const none = { state: null, target: null, message: "" };
  if (!isVersion(current) || !policy || typeof policy !== "object" || policy.enabled === false) return none;
  const message = line(policy.message_en) || line(policy.message);
  if (isVersion(policy.minimum) && compareVersions(current, policy.minimum) < 0) {
    return { state: "required", target: isVersion(policy.recommended) ? policy.recommended : policy.minimum, message };
  }
  if (isVersion(policy.recommended) && compareVersions(current, policy.recommended) < 0) {
    return { state: "recommended", target: policy.recommended, message };
  }
  return none;
}

/** the key that remembers "later" (the time it was tapped) for one recommended version (a newer one: a new key) */
export const dismissKey = (target) => `tdc_update_later_${target}`;

