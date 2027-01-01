// fix/coach-input: the coach chat's answer bar (screens/Resume/coach/ChatInputBar.js + VoiceButton.js, resume/voiceLang.js)
//   no lost characters (fast typing, paste, Urdu, voice + typing, a server reply or a resume save arriving while typing),
//   clear on send / restore on a failed send / fill on "edit" from a card (as before), grows to 5 lines, right to left
//   for Urdu / Sindhi, the send button (grey when empty, spinner while sending), tap-to-talk (lang sent, the language
//   chip remembered, the 60 s auto-stop note, mic not allowed → "open settings", the daily voice cap's message, the
//   recording deleted every time, the words put in the box and never sent by themselves).
// Batch 3 (coachChatV2 on): one mic, no picker, no language sent; the heard words in the box to edit, "check this"
//   when the server is not sure; the builder uses the same mic in place of HoldToTalk. Flag off: as before. JS only.
//   node tests/app/resume-coach-input.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

const store = new Map();
const AsyncStorage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, String(v)); }, removeItem: async (k) => { store.delete(k); } };
const clone = (x) => { try { return JSON.parse(JSON.stringify(x)); } catch { return x; } };
const RESUME = { _id: "c1", settings: { track: "fresher" }, education: [], projects: [], workExperience: [], activities: [], skills: [] };
const S = {
  all: [], posts: [], fail: false, hold: null, transcribe: null,
  reset() { Object.assign(this, { all: [], posts: [], fail: false, hold: null, transcribe: null }); },
  push(m) { const x = { from: "tdc", ...m }; this.all.push(x); return x; },
  reply(messages, extra = {}) {
    return { messages, all: this.all, suggestions: null, state: { topic: "projects" }, done: false, gaps: [], resume: { ...RESUME, projects: [{ _id: "p9", title: "saved meanwhile" }] }, quality: { score: 30, label: "weak", recruiterFlags: [] }, progress: { score: 30, label: "getting started", sections: [], question: { n: 1, of: 8 } }, tips: [], chips: ["skip"], ...extra };
  },
};
const chat = (body) => {
  if (body === undefined) return { ...S.reply([S.push({ text: "tell me about your best project?" })]), all: S.all };
  S.all.push({ from: "me", text: body.text });
  if (body.text === "confirm please") return S.reply([S.push({ text: "is this right?", card: { confirm: true, section: "projects", field: "projects", title: "Admission form website", text: "i made the admission form website in html" } })]);
  return S.reply([S.push({ text: "got it." })]);
};
const api = {
  get: async () => ({ data: { data: chat(undefined) } }),
  post: async (url, body) => {
    if (/\/resume\/ai\/transcribe$/.test(url)) {
      const lang = body && typeof body.get === "function" ? body.get("lang") : null;
      S.posts.push({ url, lang, seconds: body && body.get && body.get("seconds") });
      const t = S.transcribe ? await S.transcribe(lang) : { text: "" };
      return { data: { data: t } };
    }
    S.posts.push({ url, body: clone(body) });
    if (S.hold) await S.hold.promise;
    if (S.fail) { const e = new Error("Network Error"); e.response = { status: 0 }; throw e; }
    return { data: { data: /\/resume\/ai\/chat\//.test(url) ? chat(body) : null } };
  },
};

// expo-av: a fake recorder (permission, metering callback, the file it leaves)
const A = { granted: true, recordings: 0, deleted: [], uri: 0, status: null };
const Audio = {
  requestPermissionsAsync: async () => ({ granted: A.granted, canAskAgain: false }),
  setAudioModeAsync: async () => {},
  RecordingOptionsPresets: { HIGH_QUALITY: { android: {}, ios: {} } },
  Recording: {
    createAsync: async (opts, onStatus) => {
      A.recordings++; A.opts = opts; A.status = onStatus;
      const uri = `file:///rec-${++A.uri}.m4a`;
      return { recording: { stopAndUnloadAsync: async () => {}, getURI: () => uri } };
    },
  },
};
const env = { speak: true, v2: false, settings: 0 };
function mountEnv() {
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN({ Linking: { openSettings: async () => { env.settings++; } }, AccessibilityInfo: { isReduceMotionEnabled: async () => true }, LayoutAnimation: { configureNext() {}, Presets: { easeInEaseOut: {} } } });
  const nav = { calls: [], navigate() {}, replace() {}, goBack() {} };
  const flag = (n) => (n === "resumeCoachV3" ? true : n === "resumeSpeak" ? !!env.speak : n === "coachChatV2" ? !!env.v2 : true);
  const mocks = {
    react: React, "react-native": rn,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }) },
    "react-native-keyboard-controller": { KeyboardAvoidingView: "KeyboardAvoidingView", KeyboardStickyView: "KeyboardStickyView", KeyboardAwareScrollView: "KeyboardAwareScrollView" },
    "@react-navigation/native": { useNavigation: () => nav, useRoute: () => ({ params: { resumeId: "c1" } }) },
    "expo-av": { Audio },
    "expo-file-system/legacy": { deleteAsync: async (uri) => { A.deleted.push(uri); } },
    "../api/api": { __esModule: true, default: api },
    "../analytics/funnel": { funnel: () => {} },
    "../../analytics/funnel": { funnel: () => {} },
    "../../../analytics/funnel": { funnel: () => {} },
    "../../hooks/useFlag": { __esModule: true, default: flag },
    "../../../hooks/useFlag": { __esModule: true, default: flag },
  };
  const base = H.loader(mocks);
  const realV4 = base(path.join(H.SRC, "resume/scoreV4.js"));
  env.v4calls = 0;
  const RC = { ResumeContext: React.createContext({}) };
  const value = { resumes: [RESUME], replaceResume: (r) => { env.replaced = (env.replaced || 0) + 1; value.resumes = [r]; }, updateResume: async () => ({}) };
  const load = H.loader({ ...mocks, "../../resume/scoreV4": { ...realV4, v4Of: (...a) => { env.v4calls++; return realV4.v4Of(...a); } }, "../../context/AuthContext": { AuthContext: { _default: { user: {}, token: "t" } } }, "../../context/ResumeContext": RC, "../../ui/Screen": { __esModule: true, default: ({ children }) => React.createElement("Screen", null, children) }, "../../ui/ScreenHeader": { __esModule: true, default: () => null } });
  const Chat = load(path.join(H.SRC, "screens/Resume/ResumeCoachChat.js"));
  const el = () => React.createElement(RC.ResumeContext.Provider, { value }, React.createElement(Chat.default));
  return { React, mount, el, load, value };
}
const byId = (t, id) => H.find(t, (n) => n.props?.testID === id);
const box = (m) => H.find(m.tree, (n) => n.type === "TextInput" && n.props.accessibilityLabel === "your answer");
const flat = (st) => (Array.isArray(st) ? Object.assign({}, ...st.flat(Infinity).filter(Boolean)) : st || {});
const sendBtn = (m) => byId(m.tree, "coach-send");
const press = async (m, id, ms = 30) => { const b = byId(m.tree, id) || H.byLabel(m.tree, id); if (!b) throw new Error(`no button "${id}"`); b.props.onPress(); await H.tick(ms); m.rerender(); };
const type = (m, v) => { box(m).props.onChangeText(v); };
const says = () => S.posts.filter((p) => /\/chat\/c1$/.test(p.url)).map((p) => p.body && p.body.text);
async function open() {
  const E = mountEnv(); const m = E.mount(E.el());
  await H.tick(40); m.rerender();
  return { E, m };
}

(async () => {
  console.log("── the bar: one rounded box, the placeholder, the send button");
  S.reset(); store.clear(); env.speak = true;
  let { E, m } = await open();
  ok(!!byId(m.tree, "coach-input-bar") && !!box(m), "the answer bar is on screen");
  ok(box(m).props.placeholder === "type or speak your answer…", "placeholder: \"type or speak your answer…\"", box(m).props.placeholder);
  ok(box(m).props.multiline === true && box(m).props.maxLength === 1500, "multiline, 1500 characters at most");
  ok(sendBtn(m).props.disabled === true && H.find(sendBtn(m), (n) => n.type === "Icon").props.color !== "#111111", "send: disabled and grey while the box is empty");
  ok(flat(sendBtn(m).props.style({ pressed: false })).borderRadius === 24 && flat(sendBtn(m).props.style({ pressed: false })).backgroundColor !== "#F9C349", "a round button, grey when empty");
  type(m, "hi"); await H.tick(2); m.rerender();
  const on = flat(sendBtn(m).props.style({ pressed: false }));
  ok(sendBtn(m).props.disabled === false && on.backgroundColor === "#F9C349" && H.find(sendBtn(m), (n) => n.type === "Icon").props.name === "arrow-up" && H.find(sendBtn(m), (n) => n.type === "Icon").props.color === "#111111", "with text: yellow, a black arrow");
  ok(flat(sendBtn(m).props.style({ pressed: true })).opacity < 1, "a pressed state");
  ok(H.find(byId(m.tree, "coach-input-bar"), (n) => n.props?.testID === "coach-mic") && byId(m.tree, "coach-voice-lang"), "the mic and the language chip sit inside the bar");
  ok(flat(byId(m.tree, "coach-input-bar").props.style).paddingBottom === 34, "the bottom safe area is kept when the keyboard is down");
  box(m).props.onFocus(); await H.tick(2); m.rerender();
  ok(flat(byId(m.tree, "coach-input-bar").props.style).paddingBottom === 0, "…and dropped while typing (the keyboard sits there)");

  console.log("── grows to 5 lines, then scrolls");
  box(m).props.onContentSizeChange({ nativeEvent: { contentSize: { height: 77 } } }); await H.tick(2); m.rerender();
  ok(flat(box(m).props.style).height === 77, "3 lines: the box is 3 lines tall (21 px a line + padding)");
  box(m).props.onContentSizeChange({ nativeEvent: { contentSize: { height: 400 } } }); await H.tick(2); m.rerender();
  ok(flat(box(m).props.style).height === 119 && box(m).props.scrollEnabled === true, "past 5 lines: 5 lines tall and it scrolls", flat(box(m).props.style).height);

  console.log("── no lost characters");
  const sentence = "I built a website for the admission office using HTML, CSS and a little JavaScript.";
  let acc = "";
  for (const ch of sentence) { acc += ch; type(m, acc); } // fast typing: no render in between
  await H.tick(2); m.rerender();
  ok(box(m).props.value === sentence, "fast typing (84 keys, no render between them): every character kept", box(m).props.value);
  const calls = env.v4calls;
  for (let i = 0; i < 30; i++) { type(m, sentence + " x".repeat(i)); await H.tick(1); m.rerender(); }
  ok(env.v4calls === calls, "typing doesn't redo the score (v4Of ran 0 times over 30 keys)", env.v4calls - calls);
  const paste = "میں نے داخلہ دفتر کے لیے ایک ویب سائٹ بنائی جس میں طلبہ آن لائن فارم بھر سکتے ہیں۔ ".repeat(6).trim();
  type(m, paste); await H.tick(2); m.rerender();
  ok(box(m).props.value === paste, "a paste (Urdu, 6 sentences) lands whole", box(m).props.value.length);
  const roman = "maine apni class ke liye website banai thi";
  type(m, roman); await H.tick(2); m.rerender();
  ok(box(m).props.value === roman, "Roman Urdu stays as typed (no conversion)");

  console.log("── a server reply or a resume save while typing never touches the box");
  type(m, "my project was a resu"); await H.tick(2); m.rerender();
  const g = H.gate(); S.hold = g;
  await press(m, "coach-chip-reply-skip", 5); // a chip goes out; its reply comes back while the student types
  type(m, "my project was a resume builder"); await H.tick(2); m.rerender();
  g.resolve(); S.hold = null; await H.tick(40); m.rerender();
  ok(says().includes("skip") && (env.replaced || 0) > 0, "the reply arrived and the resume was replaced (a save)");
  ok(box(m).props.value === "my project was a resume builder", "the box still has what the student typed", box(m).props.value);

  console.log("── send clears the box; a failed send puts it back; \"edit\" on a card fills it");
  await press(m, "coach-send", 40);
  ok(says().slice(-1)[0] === "my project was a resume builder" && box(m).props.value === "", "send: the answer goes out and the box is cleared");
  type(m, "it helps students"); await H.tick(2); m.rerender();
  S.fail = true;
  await press(m, "coach-send", 40);
  ok(box(m).props.value === "it helps students", "send failed: the answer is back in the box", box(m).props.value);
  const g2 = H.gate(); S.hold = g2;
  type(m, "first try"); await H.tick(2); m.rerender();
  await press(m, "coach-send", 5);
  ok(box(m).props.value === "", "while sending the box is empty…");
  ok(!!H.find(sendBtn(m), (n) => n.props?.accessibilityLabel === "sending") && sendBtn(m).props.disabled === true, "…and send shows a spinner");
  type(m, "a new draft"); await H.tick(2); m.rerender();
  g2.resolve(); S.hold = null; await H.tick(40); m.rerender();
  ok(box(m).props.value === "a new draft", "a failed send never overwrites a new draft", box(m).props.value);
  S.fail = false;
  type(m, "confirm please"); await H.tick(2); m.rerender();
  await press(m, "coach-send", 40);
  ok(box(m).props.value === "", "sent");
  await press(m, "confirm-edit", 10);
  ok(box(m).props.value === "i made the admission form website in html", "\"edit\" on a card puts its text in the box", box(m).props.value);

  console.log("── right to left for Urdu and Sindhi");
  type(m, "میں نے ایک ویب سائٹ بنائی"); await H.tick(2); m.rerender();
  let st = flat(box(m).props.style);
  ok(st.textAlign === "right" && st.writingDirection === "rtl", "Urdu: aligned right, rtl");
  type(m, "مون هڪ ويب سائيٽ ٺاهي"); await H.tick(2); m.rerender();
  st = flat(box(m).props.style);
  ok(st.textAlign === "right" && st.writingDirection === "rtl", "Sindhi: aligned right, rtl");
  type(m, "I built a website"); await H.tick(2); m.rerender();
  st = flat(box(m).props.style);
  ok(st.textAlign === "left" && st.writingDirection === "ltr", "English: aligned left");
  type(m, "I used React میں نے فرنٹ اینڈ بنایا"); await H.tick(2); m.rerender();
  ok(flat(box(m).props.style).textAlign === "right", "mostly Urdu with an English word: right");
  m.unmount();

  console.log("── voice: the language chip (phone language first, the last choice remembered)");
  S.reset(); store.clear(); A.deleted = []; A.granted = true;
  ({ E, m } = await open());
  ok(/EN/.test(H.textOf(byId(m.tree, "coach-voice-lang"))), "first time: the phone's language (English here)");
  await press(m, "coach-voice-lang", 5);
  const langs = byId(m.tree, "coach-voice-langs");
  ok(langs && H.textOf(langs) === "Englishاردوسنڌي", "three choices only: English / اردو / سنڌي", langs && H.textOf(langs));
  await press(m, "speak in Urdu", 10);
  ok(store.get("tdc.resume.voiceLang") === "ur" && /اردو/.test(H.textOf(byId(m.tree, "coach-voice-lang"))) && !byId(m.tree, "coach-voice-langs"), "Urdu picked: saved, the chip says اردو, the menu closes");
  m.unmount();
  ({ E, m } = await open());
  ok(/اردو/.test(H.textOf(byId(m.tree, "coach-voice-lang"))), "next time: still اردو");

  console.log("── voice: tap to start, tap to stop; the words go in the box (not sent)");
  let now = 1_000_000; const realNow = Date.now; Date.now = () => now;
  type(m, "میرا پروجیکٹ:"); await H.tick(2); m.rerender();
  S.transcribe = async (lang) => ({ text: lang === "ur" ? "میں نے ایک ویب سائٹ بنائی" : "wrong language", lang });
  await press(m, "coach-mic", 20);
  ok(A.recordings === 1 && A.opts.isMeteringEnabled === true, "tap: recording, with the level meter on");
  ok(!!byId(m.tree, "coach-recording") && H.byLabel(m.tree, "stop recording"), "the bar shows recording (red dot, timer), the mic becomes stop");
  A.status({ metering: -10 }); now += 3200; await H.tick(260); m.rerender();
  ok(/0:03/.test(H.textOf(byId(m.tree, "coach-recording"))), "the timer runs", H.textOf(byId(m.tree, "coach-recording")));
  const bars = H.findAll(byId(m.tree, "coach-recording"), (n) => n.type === "View" && flat(n.props.style).width === 3);
  ok(bars.length === 5 && flat(bars[2].props.style).height > 12, "the level moves with the voice");
  const before = says().length;
  await press(m, "stop recording", 40);
  const tp = S.posts.filter((p) => /transcribe$/.test(p.url));
  ok(tp.length === 1 && tp[0].lang === "ur" && tp[0].seconds === "3", "tap again: sent with lang=ur and its length", tp[0]);
  ok(box(m).props.value === "میرا پروجیکٹ: میں نے ایک ویب سائٹ بنائی", "the Urdu words are added to what was typed", box(m).props.value);
  ok(flat(box(m).props.style).textAlign === "right", "…right-aligned");
  ok(says().length === before, "nothing was sent by itself");
  ok(A.deleted.length === 1 && A.deleted[0] === "file:///rec-1.m4a", "the recording was deleted from the phone");

  console.log("── voice and typing at the same time");
  type(m, ""); await H.tick(2); m.rerender();
  const tg = H.gate(); S.transcribe = () => tg.promise;
  await press(m, "coach-mic", 20); now += 2000;
  await press(m, "stop recording", 5);
  type(m, "typed while it worked"); await H.tick(2); m.rerender();
  tg.resolve({ text: "and spoken" }); await H.tick(30); m.rerender();
  ok(box(m).props.value === "typed while it worked and spoken", "typing while the words come back: both kept", box(m).props.value);
  ok(A.deleted.length === 2, "deleted again");

  console.log("── a minute at most: it stops by itself, with a note");
  const realST = global.setTimeout; let minute = null;
  global.setTimeout = (fn, ms, ...a) => (ms === 60000 ? (minute = fn, 1) : realST(fn, ms, ...a));
  S.transcribe = async () => ({ text: "a long answer" });
  type(m, ""); await H.tick(2); m.rerender();
  await press(m, "coach-mic", 20);
  global.setTimeout = realST;
  ok(typeof minute === "function", "a 60 s stop is set");
  now += 60000; minute(); await H.tick(40); m.rerender();
  const lastT = S.posts.filter((p) => /transcribe$/.test(p.url)).slice(-1)[0];
  ok(lastT.seconds === "60" && box(m).props.value === "a long answer", "at 60 s: stopped, sent (60 s), the words in the box");
  ok(/stopped at 1 minute/.test(H.textOf(byId(m.tree, "coach-voice-msg"))), "a small note: stopped at 1 minute", H.textOf(byId(m.tree, "coach-voice-msg")));

  console.log("── the abuse guard and failures (feat/coach-limits: no daily voice cap for students)");
  S.transcribe = async () => { const e = new Error("429"); e.response = { status: 429, data: { code: "SLOW_DOWN", message: "x", lang: "en" } }; throw e; };
  await press(m, "coach-mic", 20); now += 2000; await press(m, "stop recording", 40);
  { const t = H.textOf(byId(m.tree, "coach-voice-msg")); ok(/تھوڑا رک کر دوبارہ کوشش کریں/.test(t) && !/today|tomorrow|limit|daily/i.test(t) && box(m).props.value === "a long answer", "429 SLOW_DOWN: the friendly line in the mic's language (Urdu, over the server's en); the box untouched", t); }
  ok(A.deleted.length === 4, "deleted after a failure too", A.deleted.length);
  S.transcribe = async () => { const e = new Error("503"); e.response = { status: 503, data: {} }; throw e; };
  await press(m, "coach-mic", 20); now += 2000; await press(m, "stop recording", 40);
  ok(/couldn't turn that into text/.test(H.textOf(byId(m.tree, "coach-voice-msg"))), "503: try again or type it");
  Date.now = realNow;
  m.unmount();

  console.log("── mic not allowed: one friendly line and \"open settings\"");
  S.reset(); A.granted = false; env.settings = 0;
  ({ E, m } = await open());
  const recs = A.recordings;
  await press(m, "coach-mic", 20);
  ok(A.recordings === recs && /allow the microphone/.test(H.textOf(byId(m.tree, "coach-voice-msg"))), "denied: no recording, one line");
  await press(m, "coach-open-settings", 5);
  ok(env.settings === 1, "\"open settings\" opens the phone's settings");
  m.unmount();
  A.granted = true;

  console.log("── speak mode off: no mic, no chip, the old placeholder words");
  S.reset(); env.speak = false;
  ({ E, m } = await open());
  ok(!byId(m.tree, "coach-mic") && !byId(m.tree, "coach-voice-lang") && box(m).props.placeholder === "type your answer…", "no mic, no chip");
  m.unmount(); env.speak = true;

  console.log("── coachChatV2 on: one mic, no language picker, no language sent");
  S.reset(); store.clear(); env.speak = true; env.v2 = true;
  ({ E, m } = await open());
  ok(!!byId(m.tree, "coach-mic") && !byId(m.tree, "coach-voice-lang") && !byId(m.tree, "coach-voice-langs"), "the mic is there; no English / اردو / سنڌي chip or menu");
  ok(box(m).props.placeholder === "type or speak your answer…", "the same placeholder");
  let now2 = 2_000_000; const realNow2 = Date.now; Date.now = () => now2;
  S.transcribe = async () => ({ text: "class mein presentation mai hi deti hoon", language: "roman_ur", confident: true });
  const said0 = says().length;
  await press(m, "coach-mic", 20); now2 += 4000; await press(m, "stop recording", 40);
  let tps = S.posts.filter((p) => /transcribe$/.test(p.url));
  ok(tps.length === 1 && (tps[0].lang === null || tps[0].lang === undefined) && tps[0].seconds === "4", "no language sent (the server detects it)", JSON.stringify(tps[0]));
  ok(box(m).props.value === "class mein presentation mai hi deti hoon" && says().length === said0, "the heard words are in the box to edit, not sent");
  ok(!byId(m.tree, "coach-voice-check"), "sure of the words: no \"check this\"");
  type(m, ""); await H.tick(2); m.rerender();
  S.transcribe = async () => ({ text: "میں نے ویب سائٹ بنائی", language: "ur", confident: false });
  await press(m, "coach-mic", 20); now2 += 3000; await press(m, "stop recording", 40);
  ok(box(m).props.value === "میں نے ویب سائٹ بنائی" && flat(box(m).props.style).textAlign === "right", "not sure: the words still go in the box (Urdu, right-aligned)");
  ok(/check this/.test(H.textOf(byId(m.tree, "coach-voice-check") || {})), "…with a small \"check this\" line", H.textOf(byId(m.tree, "coach-voice-check") || {}));
  type(m, "میں نے ویب سائٹ بنائی تھی"); await H.tick(2); m.rerender();
  ok(!byId(m.tree, "coach-voice-check"), "the student edits the text: \"check this\" goes away");
  S.transcribe = async () => ({ text: "maybe", language: "en", confident: false });
  type(m, ""); await H.tick(2); m.rerender();
  await press(m, "coach-mic", 20); now2 += 2000; await press(m, "stop recording", 40);
  ok(!!byId(m.tree, "coach-voice-check"), "…shown again for the next unsure answer");
  await press(m, "coach-send", 40);
  ok(says().slice(-1)[0] === "maybe" && !byId(m.tree, "coach-voice-check") && box(m).props.value === "", "sent by the student: the box clears and \"check this\" with it");
  S.transcribe = async () => ({ text: "", language: null, confident: false });
  await press(m, "coach-mic", 20); now2 += 2000; await press(m, "stop recording", 40);
  ok(/didn't catch that/.test(H.textOf(byId(m.tree, "coach-voice-msg"))) && box(m).props.value === "" && !byId(m.tree, "coach-voice-check"), "nothing heard (silence / noise): \"we didn't catch that\", the box untouched");
  ok(A.deleted.length >= 4, "the recordings are deleted every time");
  m.unmount();

  console.log("── coachChatV2 on: the builder uses the same mic (no HoldToTalk)");
  const SP = E.load(path.join(H.SRC, "screens/Resume/coach/StoryPrompt.js")).default;
  const proud = (mm) => H.find(mm.tree, (n) => n.props?.accessibilityLabel === "one thing you're proud of" && typeof n.props.onChangeText === "function");
  let sp = E.mount(E.React.createElement(SP, { section: "activities", role: "events lead", organisation: "Marketing Society", speak: true }));
  await H.tick(10); sp.rerender();
  ok(!H.byLabel(sp.tree, "hold to talk: answer by speaking") && !!byId(sp.tree, "builder-mic") && !!H.find(byId(sp.tree, "builder-mic"), (n) => n.props?.testID === "coach-mic"), "the tap-to-talk mic (the coach chat's), not hold to talk");
  ok(!H.find(sp.tree, (n) => n.props?.testID === "coach-voice-lang"), "no language picker");
  S.transcribe = async () => ({ text: "سڀني کي مان ئي سمجهائيندو آهيان", language: "sd", confident: false });
  const nT = S.posts.filter((p) => /transcribe$/.test(p.url)).length;
  await press(sp, "coach-mic", 20); now2 += 3000; await press(sp, "stop recording", 40);
  tps = S.posts.filter((p) => /transcribe$/.test(p.url));
  ok(tps.length === nT + 1 && (tps[tps.length - 1].lang == null), "no language sent");
  ok(proud(sp) && proud(sp).props.value === "سڀني کي مان ئي سمجهائيندو آهيان", "the heard words go in \"one thing you're proud of\" to edit", proud(sp) && proud(sp).props.value);
  ok(/check this/.test(H.textOf(byId(sp.tree, "builder-mic-msg"))), "not sure: \"check this\" under the mic", H.textOf(byId(sp.tree, "builder-mic-msg")));
  S.transcribe = async () => ({ text: "and 200 people came", language: "en", confident: true });
  await press(sp, "coach-mic", 20); now2 += 3000; await press(sp, "stop recording", 40);
  ok(proud(sp).props.value === "سڀني کي مان ئي سمجهائيندو آهيان and 200 people came" && !/check this/.test(H.textOf(byId(sp.tree, "builder-mic-msg"))), "added to what was there; sure → no \"check this\"");
  sp.unmount();
  Date.now = realNow2;

  console.log("── coachChatV2 off: the builder keeps HoldToTalk, the chat keeps the picker");
  env.v2 = false;
  sp = E.mount(E.React.createElement(SP, { section: "activities", role: "events lead", organisation: "Marketing Society", speak: true }));
  await H.tick(10); sp.rerender();
  ok(!!H.byLabel(sp.tree, "hold to talk: answer by speaking") && !byId(sp.tree, "builder-mic"), "flag off: hold to talk, as before");
  sp.unmount();
  ({ E, m } = await open());
  ok(!!byId(m.tree, "coach-voice-lang"), "flag off: the language chip is back");
  m.unmount();

  console.log("── JS only (eas update)");
  const pkgNow = JSON.parse(H.read("package.json"));
  const vbSrc = H.read("app/src/screens/Resume/coach/VoiceButton.js");
  const natives = (src) => (src.match(/require\("([^"]+)"\)|from "([^"]+)"/g) || []).map((x) => x.replace(/^(require\(|from )"|"\)?$/g, "")).filter((x) => !x.startsWith("."));
  ok(natives(vbSrc).every((x) => ["react", "react-native", "@expo/vector-icons", "expo-av", "expo-file-system/legacy"].includes(x)), "the mic uses only what was already installed (expo-av, expo-file-system)", natives(vbSrc).join());
  ok(!!pkgNow.dependencies["expo-av"] && !!pkgNow.dependencies["expo-file-system"], "…both already in package.json");

  console.log("── voiceLang helpers and the client");
  const VL = E.load(path.join(H.SRC, "resume/voiceLang.js"));
  ok(VL.langOfLocale("ur-PK") === "ur" && VL.langOfLocale("sd_PK") === "sd" && VL.langOfLocale("hi-IN") === "en" && VL.langOfLocale("en-GB") === "en" && VL.langOfLocale("") === "en", "phone language: ur → اردو, sd → سنڌي, anything else (Hindi too) → English");
  ok(VL.VOICE_LANGS.map((l) => l.code).join() === "en,ur,sd", "only en / ur / sd");
  const coachSrc = H.read("app/src/resume/coach.js");
  ok(/form\.append\("lang", lang\)/.test(coachSrc), "transcribe sends lang");
  const chatSrc = H.read("app/src/screens/Resume/ResumeCoachChat.js");
  ok(!/useState\(""\);\s*\n?\s*const \[voiceStatus/.test(chatSrc) && !/setAnswer/.test(chatSrc) && /<ChatInputBar/.test(chatSrc), "the screen holds no answer text (a key re-renders only the bar)");
  done();
})().catch((e) => { console.error(e); process.exit(1); });
