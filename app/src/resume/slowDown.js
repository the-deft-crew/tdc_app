// app/src/resume/slowDown.js
// feat/coach-limits: students have no visible daily limit on the coach, voice, rewrite, feedback or cover letter.
// The server keeps a hidden abuse guard (a per-minute rate and a high safety cap) and answers 429 code "SLOW_DOWN"
// with `messages` in 4 languages and the `lang` it detected. Every 429 on these screens shows one friendly
// "wait a moment" line in the student's language: never "daily limit", "today" or "tomorrow".
// The same words as the server (utils/coachLimits.js SLOW_DOWN).
export const SLOW_DOWN = Object.freeze({
  en: "lots of requests right now. wait a moment and try again.",
  roman_ur: "thora ruk ke try karein, abhi bohat requests aa gayi hain.",
  ur: "تھوڑا رک کر دوبارہ کوشش کریں، ابھی بہت زیادہ درخواستیں آ گئی ہیں۔",
  sd: "ٿورو ترسي وري ڪوشش ڪريو، هن وقت گهڻيون درخواستون آيون آهن.",
});
const known = (l) => typeof l === "string" && Object.prototype.hasOwnProperty.call(SLOW_DOWN, l);

export const isSlowDown = (e) => e?.response?.status === 429;
// admins keep the old daily caps (server side); for those the server's own sentence is shown, the app has none
const ADMIN_CAPS = new Set(["AGENT_DAILY_LIMIT", "VOICE_DAILY_LIMIT", "AI_DAILY_LIMIT"]);

/** the friendly line for a 429: the student's language (lang), else the server's detected one, else English */
export function slowDownLine(e, lang) {
  const body = e?.response?.data || {};
  if (ADMIN_CAPS.has(body.code) && typeof body.message === "string" && body.message.trim()) return body.message;
  const l = known(lang) ? lang : known(body.lang) ? body.lang : "en";
  return SLOW_DOWN[l];
}

/** the line for a 429, else null (the caller's own message for every other error) */
export const slowDownText = (e, lang) => (isSlowDown(e) ? slowDownLine(e, lang) : null);
