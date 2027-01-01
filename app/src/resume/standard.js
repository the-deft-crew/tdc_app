// app/src/resume/standard.js — feat/coach-v2-marker: the builder's answer to a save the resume standard refused
// (422 RESUME_STANDARD, server services/resumeStandard.js; only for an app that says coach-chat-v2, api/resumeClient.js).
// Same style as the coach chat (resume/agent.js STANDARD_LINE): one casual line in the student's language, nothing lost.
//   isStandardError(e)            → true for 422 RESUME_STANDARD
//   refusedLine(e)                → { field, index, entryId, rule, text, isNew } the first refused line, read back from what
//                                   this save sent (the server says field + line index + entry id), or null
//   langOfText(text, fallback)    → "roman_ur" | "ur" | "sd" | fallback ("en" / the remembered voice language)
//   standardNotice(e, fallback)   → { lang, title, text, kept, line } or null (not a resume-standard refusal)
import { STANDARD_LINE } from "./agent";
import { linesOfEntry, titleOf } from "../utils/entryMatch";
import { romanUrdu } from "../utils/resumeEnglish";

const LANGS = ["en", "roman_ur", "ur", "sd"];
export const STANDARD_TITLE = Object.freeze({
  en: "not saved yet",
  roman_ur: "abhi save nahi hua",
  ur: "ابھی محفوظ نہیں ہوا",
  sd: "اڃا محفوظ نه ٿيو",
});
export const STANDARD_KEPT = Object.freeze({
  en: "what you typed is still here.",
  roman_ur: "jo likha tha woh yahin hai.",
  ur: "جو لکھا تھا وہ یہیں ہے۔",
  sd: "جيڪو لکيو هو، اهو هتي ئي آهي.",
});
// the 16th skill (too_many_skills / replace weakest)
export const STANDARD_CAP = Object.freeze({
  en: "a CV looks best with 15 skills. take one off first?",
  roman_ur: "CV mein 15 skills hi achi lagti hain. pehle ek hata dein?",
  ur: "سی وی میں 15 اسکلز ہی اچھی لگتی ہیں۔ پہلے ایک ہٹا دیں؟",
  sd: "سي وي ۾ 15 اسڪلز ئي سٺيون لڳن ٿيون. پهريان هڪ هٽايو؟",
});

export const isStandardError = (e) => e?.response?.status === 422 && e?.response?.data?.code === "RESUME_STANDARD";

const SINDHI = /[ٺٽٿڀڃڄڇڊڌڍڎڏڙڦڪڱڳڻ]/;
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
export function langOfText(text, fallback = "en") {
  const t = String(text || "");
  if (SINDHI.test(t)) return "sd";
  if (ARABIC.test(t)) return "ur";
  if (romanUrdu(t)) return "roman_ur";
  return LANGS.includes(fallback) ? fallback : "en";
}

const sentOf = (e) => {
  const d = e?.config?.data;
  if (d && typeof d === "object") return d;
  try { return JSON.parse(d || "{}") || {}; } catch { return {}; }
};

export function refusedLine(e) {
  const errs = Array.isArray(e?.response?.data?.errors) ? e.response.data.errors : [];
  const first = errs.find((x) => x && x.field);
  if (!first) return null;
  const { field, rule } = first;
  const index = Number.isInteger(first.index) ? first.index : null;
  const entryId = first.entryId ? String(first.entryId) : null;
  const sent = sentOf(e);
  let text = "";
  let isNew = false;
  if (field === "skills") text = sent.skills?.[index ?? -1]?.name || "";
  else if (field === "professionalSummary") text = sent.professionalSummary?.summary || "";
  else if (Array.isArray(sent[field])) {
    const list = sent[field];
    // an entry added by this save has no id on the phone yet (the server gave it one): the one without an id
    let entry = entryId ? list.find((x) => x && String(x._id) === entryId) : null;
    if (!entry) { entry = list.filter((x) => x && !x._id).pop() || null; isNew = !!entry; }
    if (entry) text = index != null ? linesOfEntry(field, entry)[index] || "" : titleOf(field, entry) || "";
  }
  return { field, index, entryId, rule: rule || null, text: String(text || "").trim(), isNew };
}

export function standardNotice(e, fallbackLang = "en") {
  if (!isStandardError(e)) return null;
  const line = refusedLine(e);
  const lang = langOfText(line?.text, fallbackLang);
  const cap = line?.rule === "too_many_skills" || e?.response?.data?.suggestion?.action === "replace_weakest";
  return { lang, title: STANDARD_TITLE[lang], text: (cap ? STANDARD_CAP : STANDARD_LINE)[lang], kept: STANDARD_KEPT[lang], line };
}

// ---------- fix/refused-offline-save: a save made offline that the server later refused (context/ResumeContext.js
// REFUSED_KEY), shown the next time the student opens that section ----------
//   refusedNotice(rec, fallback) → the same box: the resume-standard lines for a 422 RESUME_STANDARD, else one line
//                                  that says the change wasn't saved (any other 4xx / 5xx)
//   stepsOfRefused(rec)          → the builder steps its fields belong to (1 personal … 11 languages)
//   changedItem(sent, server)    → the entry of a sent list that the server doesn't have (new, or edited)
export const REFUSED_LINE = Object.freeze({
  en: "this change wasn't saved. check it and save again.",
  roman_ur: "ye change save nahi hua. check karke dobara save karein.",
  ur: "یہ تبدیلی محفوظ نہیں ہوئی۔ دیکھ کر دوبارہ محفوظ کریں۔",
  sd: "هي تبديلي محفوظ نه ٿي. ڏسي ٻيهر محفوظ ڪريو.",
});
export const STEP_OF_FIELD = Object.freeze({ personalInfo: 1, education: 2, workExperience: 3, projects: 4, certifications: 5, professionalSummary: 6, skills: 7, activities: 8, volunteering: 9, awards: 10, achievements: 10, languages: 11 });
export const stepsOfRefused = (rec) => [...new Set(Object.keys(rec?.changes || {}).map((k) => STEP_OF_FIELD[k]).filter(Boolean))];

/** the stored refusal as the error the live save would have thrown (so the same notice comes out) */
const asError = (rec) => ({ config: { data: JSON.stringify(rec?.changes || {}) }, response: { status: rec?.status || 0, data: { ...(rec?.data || {}) } } });

export function refusedNotice(rec, fallbackLang = "en") {
  if (!rec || !rec.changes) return null;
  const err = asError(rec);
  if (rec.status === 422 && rec.data?.code === "RESUME_STANDARD") return { ...standardNotice(err, fallbackLang), stored: true };
  // any other refusal: the student's own text from the draft decides the language, the same box, no rule named
  const texts = [];
  const c = rec.changes;
  if (c.professionalSummary?.summary) texts.push(c.professionalSummary.summary);
  for (const f of Object.keys(c)) if (Array.isArray(c[f])) for (const e of c[f]) if (e && typeof e === "object") texts.push(...linesOfEntry(f, e));
  const lang = langOfText(texts.find((t) => langOfText(t, "en") !== "en") || "", fallbackLang); // a line in Roman Urdu / Urdu / Sindhi, else the voice language
  return { lang, title: STANDARD_TITLE[lang], text: REFUSED_LINE[lang], kept: STANDARD_KEPT[lang], line: null, stored: true };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bare = (x) => { if (!x || typeof x !== "object") return x; const { _id, ...rest } = x; return rest; };
/** the first entry of the sent list the server copy doesn't have: no id yet (new), or its id with other content */
export function changedItem(sent, server) {
  const have = Array.isArray(server) ? server : [];
  for (const x of Array.isArray(sent) ? sent : []) {
    if (!x || typeof x !== "object") continue;
    const twin = x._id ? have.find((y) => y && String(y._id) === String(x._id)) : null;
    if (!twin) { if (!have.some((y) => same(bare(y), bare(x)))) return x; continue; }
    const keys = Object.keys(bare(x));
    if (keys.some((k) => !same(x[k], twin[k]))) return x;
  }
  return null;
}
