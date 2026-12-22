// app/src/resume/voiceLang.js
// fix/coach-input: the language the coach's mic listens in. English / اردو / سنڌي only (no auto-detect: Whisper guessed
// Hindi for Urdu and wrote Devanagari). The last choice is remembered on the phone; the first time it follows the
// phone's language. Roman Urdu needs nothing here: typed Roman Urdu goes to the coach as it is.
import AsyncStorage from "@react-native-async-storage/async-storage";

export const VOICE_LANGS = [
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
  { code: "sd", label: "سنڌي" },
];
const KEY = "tdc.resume.voiceLang";
const valid = (c) => VOICE_LANGS.some((l) => l.code === c);

/** "en" | "ur" | "sd" from a locale like "ur-PK" (anything else: English) */
export function langOfLocale(locale) {
  const base = String(locale || "").toLowerCase().split(/[-_]/)[0];
  return valid(base) ? base : "en";
}
export function phoneLang() {
  try { return langOfLocale(Intl.DateTimeFormat().resolvedOptions().locale); } catch { return "en"; }
}
export async function loadVoiceLang() {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (valid(saved)) return saved;
  } catch { /* the phone's language */ }
  return phoneLang();
}
export async function saveVoiceLang(code) {
  if (!valid(code)) return;
  try { await AsyncStorage.setItem(KEY, code); } catch { /* best effort */ }
}

// Arabic-script text (Urdu, Sindhi) reads right to left: the box aligns right when most of its letters are Arabic script
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN = /[A-Za-z]/g;
export function isRtlText(text) {
  const t = String(text || "");
  const a = (t.match(ARABIC) || []).length;
  return a > 0 && a >= (t.match(LATIN) || []).length;
}
