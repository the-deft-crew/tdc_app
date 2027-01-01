// feat/coach-limits (app side): students have no visible daily limit on the coach, the agent, voice, "improve with AI",
// feedback or the cover letter. The server's hidden abuse guard answers 429 code SLOW_DOWN; every coach screen shows
// one friendly "wait a moment" line in the student's language (en, Roman Urdu, Urdu, Sindhi), never "daily limit".
//   - resume/slowDown.js: the 4 lines (the same words as the server), the language order (the screen's, the server's,
//     English), an admin's old daily cap shows the server's own sentence, anything but a 429 → null
//   - agentError / voiceError / assistError: a 429 → the friendly line, the text kept
//   - no coach, voice or builder file has "X left today", "today's …", "back tomorrow", "daily limit" or "this hour"
//   node tests/app/coach-limits.test.js
const fs = require("fs");
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

const SERVER_LINES = {
  en: "lots of requests right now. wait a moment and try again.",
  roman_ur: "thora ruk ke try karein, abhi bohat requests aa gayi hain.",
  ur: "تھوڑا رک کر دوبارہ کوشش کریں، ابھی بہت زیادہ درخواستیں آ گئی ہیں۔",
  sd: "ٿورو ترسي وري ڪوشش ڪريو، هن وقت گهڻيون درخواستون آيون آهن.",
};
const FORBIDDEN = /daily|limit|tomorrow|today|used up|\bleft\b|this hour/i;
const err = (status, data = {}) => { const e = new Error(String(status)); e.response = { status, data }; return e; };

(async () => {
  const { rn } = H.makeRN();
  const mocks = {
    "react-native": rn,
    "@expo/vector-icons": { Ionicons: () => null },
    "@react-native-async-storage/async-storage": { __esModule: true, default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } },
  };
  const load = H.loader(mocks, { fallback: (id) => (/^expo-|^react-native-/.test(id) ? new Proxy({ __esModule: true }, { get: (t, k) => (k in t ? t[k] : () => null) }) : undefined) });
  const SD = load(path.join(H.SRC, "resume/slowDown.js"));

  console.log("── the 4 languages");
  ok(JSON.stringify(SD.SLOW_DOWN) === JSON.stringify(SERVER_LINES), "the same 4 lines as the server (en, roman_ur, ur, sd)");
  const serverFile = path.join(process.env.TDC_SERVER_DIR || path.join(H.APP, "..", "..", "server"), "utils", "coachLimits.js");
  if (fs.existsSync(serverFile)) {
    const src = fs.readFileSync(serverFile, "utf8");
    ok(Object.values(SERVER_LINES).every((l) => src.includes(l)), "…word for word in the server's utils/coachLimits.js");
  } else console.log("   (server without feat/coach-limits next to this app: the word-for-word check is skipped)");
  for (const [l, line] of Object.entries(SERVER_LINES)) {
    ok(SD.slowDownText(err(429, { code: "SLOW_DOWN", lang: l })) === line, `the server's lang ${l} → its line`);
    ok(!FORBIDDEN.test(line), `${l}: no "daily / limit / today / tomorrow / left"`);
  }
  ok(/thora ruk ke try karein/.test(SERVER_LINES.roman_ur), "Roman Urdu: \"thora ruk ke try karein\"");

  console.log("── which language");
  ok(SD.slowDownText(err(429, { code: "SLOW_DOWN", lang: "en" }), "sd") === SERVER_LINES.sd, "the screen's language wins (the mic set to Sindhi)");
  ok(SD.slowDownText(err(429, { code: "SLOW_DOWN", lang: "ur" }), null) === SERVER_LINES.ur, "no screen language → the server's");
  ok(SD.slowDownText(err(429, { code: "SLOW_DOWN", lang: "fr" }), "xx") === SERVER_LINES.en, "unknown both → English");
  ok(SD.slowDownText(err(429, {})) === SERVER_LINES.en, "an old server's plain 429 (no code, no lang) → the English line");
  ok(SD.slowDownText(err(429, { code: "RATE_LIMITED", message: "Too many requests. Try again in 60 minute(s)." })) === SERVER_LINES.en, "the hourly RATE_LIMITED → the friendly line, not the minutes");

  console.log("── admins unchanged, everything else untouched");
  ok(SD.slowDownText(err(429, { code: "AGENT_DAILY_LIMIT", message: "server sentence A" })) === "server sentence A", "an admin's old agent cap: the server's own sentence");
  ok(SD.slowDownText(err(429, { code: "VOICE_DAILY_LIMIT", message: "server sentence V" })) === "server sentence V", "…the voice cap");
  ok(SD.slowDownText(err(429, { code: "AI_DAILY_LIMIT", message: "server sentence S" })) === "server sentence S", "…the assist cap");
  ok(SD.slowDownText(err(429, { code: "AGENT_DAILY_LIMIT" })) === SERVER_LINES.en, "…without a sentence → the friendly line");
  ok([400, 413, 422, 500, 503].every((s) => SD.slowDownText(err(s, { code: "SLOW_DOWN" })) === null) && SD.slowDownText(new Error("offline")) === null, "anything but a 429 → null (the screen's own line)");
  ok(SD.isSlowDown(err(429)) && !SD.isSlowDown(err(503)) && !SD.isSlowDown(null), "isSlowDown: a 429 only");

  console.log("── the screens' error helpers");
  const A = load(path.join(H.SRC, "resume/agent.js"));
  const a = A.agentError(err(429, { code: "SLOW_DOWN", lang: "roman_ur" }), null);
  ok(a.text === SERVER_LINES.roman_ur && a.keep === true && a.slowDown === true && !a.limit, "agent: SLOW_DOWN → the Roman Urdu line, the text kept", JSON.stringify(a));
  ok(A.agentError(err(429, { code: "SLOW_DOWN", lang: "en" }), "ur").text === SERVER_LINES.ur, "agent: the coach's reply language (Urdu) wins");
  ok(A.agentError(err(422, { code: "RESUME_STANDARD" }), "en").standard === true && /professional/.test(A.agentError(err(422, { code: "RESUME_STANDARD" }), "en").text), "agent: other errors as before (RESUME_STANDARD)");
  ok(/couldn't answer/.test(A.agentError(err(503, { code: "AI_UNAVAILABLE" }), "en").text), "agent: the AI down as before");
  const V = load(path.join(H.SRC, "screens/Resume/coach/VoiceButton.js"));
  ok(V.voiceError(err(429, { code: "SLOW_DOWN", lang: "en" }), "sd") === SERVER_LINES.sd, "voice: SLOW_DOWN → the line in the mic's language");
  ok(V.voiceError(err(429, { code: "SLOW_DOWN", lang: "ur" })) === SERVER_LINES.ur, "voice (auto, no language): the server's");
  ok(/too long|1 minute|minute/i.test(V.voiceError(err(413))) && /couldn't turn that into text/.test(V.voiceError(err(500))), "voice: 413 and other errors as before");
  const B = load(path.join(H.SRC, "screens/Resume/v4/AssistBullets.js"));
  ok(B.assistError(err(429, { code: "SLOW_DOWN", lang: "sd", error: { message: "x" } })) === SERVER_LINES.sd, "improve with AI: SLOW_DOWN → the Sindhi line");
  ok(B.assistError(err(400, { message: "add a few words first." })) === "add a few words first.", "improve with AI: the server's other sentences as before");
  ok(B.assistError(new Error("offline")) === B.AI_DOWN, "improve with AI: offline → the plain line");

  console.log("── no visible limit text anywhere on the coach, voice and builder screens");
  const files = [];
  (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.js$/.test(f.name)) files.push(p); } })(path.join(H.SRC, "screens", "Resume"));
  for (const f of fs.readdirSync(path.join(H.SRC, "resume"))) if (/\.js$/.test(f)) files.push(path.join(H.SRC, "resume", f));
  const strings = (src) => (src.replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").match(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g) || []);
  const VISIBLE = /\bleft today\b|\d+\s*(?:of\s*\d+\s*)?left\b|\b(?:turns|answers|requests|messages|suggestions) left\b|today's (?:coach|voice|ai|suggestions|turns)|back tomorrow|come back tomorrow|daily limit|daily cap|this hour|used today/i; // ("Resume Limit Reached" in the dashboard is the number of resumes, not AI use)
  const hits = [];
  for (const f of files) for (const s of strings(fs.readFileSync(f, "utf8"))) if (VISIBLE.test(s)) hits.push(`${path.relative(H.SRC, f)}: ${s.slice(0, 80)}`);
  ok(files.length > 20 && hits.length === 0, `no "X left today" / "today's …" / "tomorrow" / "daily limit" / "this hour" text (${files.length} files)`, hits.join(" | "));
  const counters = [];
  for (const f of files) { const t = fs.readFileSync(f, "utf8"); if (/remaining(Today|Turns|Voice|Answers)|(turns|voice|answers|uses)Left\b|dailyLeft|leftToday/i.test(t)) counters.push(path.relative(H.SRC, f)); }
  ok(counters.length === 0, "no daily counter state (remainingToday, turnsLeft, …)", counters.join(", "));

  done();
})().catch((e) => { console.error(e); process.exit(1); });
