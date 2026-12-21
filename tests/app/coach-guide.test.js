// feat/coach-guide: the coach as a guide in the app (server: services/coachGuide.js + resumeChat.js; tests in the
// server's tests/coach-guide):
//   an answer to the student's question (the example marked "not about you"), the "how to write this" guide card (weak
//   and strong example), an inline tip, "what i improved" on the preview, the finish screen's "worth adding" (with
//   "add") and the real "what was added" (lines too), the header back after send, "see all tips" kept, and the old
//   look (no header) unchanged.
//   node tests/app/coach-guide.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

const store = new Map();
const AsyncStorage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, String(v)); }, removeItem: async (k) => { store.delete(k); } };
const clone = (x) => JSON.parse(JSON.stringify(x));
const TIPS = [{ key: "projects", entryId: null, text: "add your best project", why: "freshers get shortlisted on projects", required: true }, { key: "summary", entryId: null, text: "add a short summary", why: "" }];
const GUIDE = { topic: "projects", title: "how to write: projects", good: "start with an action word, say what YOU did, name the tool.", weak: "we made a website for a class project", strong: "Built the menu page of a cafe website in HTML and CSS" };
const S = {
  all: [], n: 1, done: false, posts: [], gets: [],
  reset() { Object.assign(this, { all: [], n: 1, done: false, posts: [], gets: [] }); },
  push(m) { const x = { from: "tdc", ...m }; this.all.push(x); return x; },
  reply(messages, extra = {}) {
    return {
      messages, all: this.all, suggestions: null, state: { topic: "x" }, done: this.done, gaps: [], resume: { _id: "c1", settings: { track: "fresher" }, education: [], projects: [], workExperience: [], activities: [], skills: [] },
      quality: { score: 30, label: "weak", recruiterFlags: [] },
      progress: { score: 30, label: "getting started", sections: [], question: { n: this.n, of: 8, extended: false } },
      tips: TIPS, chips: ["skip", "how to write this"], ...extra,
    };
  },
};
const chat = (url, body) => {
  if (body === undefined) { if (S.all.length) return { ...S.reply([]), all: S.all }; return { ...S.reply([S.push({ text: "why it matters: for freshers, projects are your experience." }), S.push({ text: "tell me about your best project? e.g. a class assignment" })]), all: S.all }; }
  S.all.push({ from: "me", text: body.text });
  const t = body.text;
  if (t === "how to write this") return S.reply([S.push({ text: "how to write: projects. …", guide: GUIDE }), S.push({ text: "tell me about your best project? e.g. a class assignment" })]);
  if (/\?$/.test(t)) return S.reply([S.push({ text: "Write projects from your classes. example: \"Built a library app in Java\"", answer: { text: "Write projects from your classes: what you built, the tool, and what came out of it.", example: "Built a library app in Java", source: "ai" } }), S.push({ text: "back to your resume: tell me about your best project?" })]);
  if (/library/i.test(t)) { S.n = 2; return S.reply([S.push({ text: "added to projects ✓", card: { section: "projects", entryId: "p1", title: "Library app", lines: [] } }), S.push({ text: "tip: add 1–2 lines on what you did (an empty entry looks unfinished)", tip: { key: "project_empty", entryId: "p1", text: "add 1–2 lines on what you did", why: "an empty entry looks unfinished" } }), S.push({ text: "what did you do yourself in Library app?" })]); }
  if (/built/i.test(t)) return S.reply([S.push({ text: "here's your entry, rewritten. what i improved: started with an action word · removed \"I\"." })], { suggestions: { kind: "bullets", field: "projects", entryId: "p1", items: ["Built the library app's search in Java"], cards: [{ before: "i built the search", after: "Built the library app's search in Java", improved: ["started with an action word", "removed \"I\""] }], improved: ["started with an action word", "removed \"I\"", "added the tool you used (Java)"] } });
  if (t === "finish") { S.done = true; return S.reply([S.push({ text: "done for now." })], { finish: { before: 15, after: 60, afterLabel: "good", added: [{ section: "education", n: 1 }, { section: "projects", n: 2 }, { section: "lines", n: 1 }], next: [], worthAdding: [{ key: "languages", label: "languages", why: "many jobs here ask for English and Urdu." }, { key: "certifications", label: "certificates", why: "a short online course shows you keep learning." }, { key: "awards", label: "awards", why: "a dean's list or a competition win stands out." }] } }); }
  return S.reply([S.push({ text: "got it." })]);
};
const api = {
  get: async (url, config) => { S.gets.push({ url, params: config?.params || {} }); return { data: { data: chat(url, undefined) } }; },
  post: async (url, body) => { S.posts.push({ url, body: clone(body) }); return { data: { data: /\/resume\/ai\/chat\//.test(url) ? chat(url, body) : null } }; },
};

const env = { v3: true };
function mountEnv() {
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN({ AccessibilityInfo: { isReduceMotionEnabled: async () => true }, LayoutAnimation: { configureNext: () => { env.animated = (env.animated || 0) + 1; }, Presets: { easeInEaseOut: {} } } });
  const nav = { calls: [] };
  nav.navigate = (...a) => nav.calls.push(["navigate", ...a]); nav.replace = (...a) => nav.calls.push(["replace", ...a]); nav.goBack = () => nav.calls.push(["goBack"]);
  const flag = (n) => (n === "resumeCoachV3" ? !!env.v3 : n === "resumeSpeak" ? false : true);
  const mocks = {
    react: React, "react-native": rn,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    "react-native-keyboard-controller": { KeyboardAvoidingView: "KeyboardAvoidingView", KeyboardStickyView: "KeyboardStickyView", KeyboardAwareScrollView: "KeyboardAwareScrollView" },
    "@react-navigation/native": { useNavigation: () => nav, useRoute: () => env.route },
    "../api/api": { __esModule: true, default: api },
    "../analytics/funnel": { funnel: () => {} },
    "../../analytics/funnel": { funnel: () => {} },
    "../../../analytics/funnel": { funnel: () => {} },
    "../../hooks/useFlag": { __esModule: true, default: flag },
    "../../../hooks/useFlag": { __esModule: true, default: flag },
  };
  const RC = { ResumeContext: React.createContext({}) };
  const value = { resumes: [{ _id: "c1", settings: { track: "fresher" }, education: [], projects: [], workExperience: [], activities: [], skills: [] }], replaceResume: () => {}, updateResume: async () => ({}) };
  const load = H.loader({ ...mocks, "../../context/AuthContext": { AuthContext: { _default: { user: {}, token: "t" } } }, "../../context/ResumeContext": RC, "../../ui/Screen": { __esModule: true, default: ({ children }) => React.createElement("Screen", null, children) }, "../../ui/ScreenHeader": { __esModule: true, default: () => null } });
  const Chat = load(path.join(H.SRC, "screens/Resume/ResumeCoachChat.js"));
  const el = () => React.createElement(RC.ResumeContext.Provider, { value }, React.createElement(Chat.default));
  return { React, mount, nav, Chat, el, load };
}
const byId = (t, id) => H.find(t, (n) => n.props?.testID === id);
const press = async (m, pred, ms = 30) => {
  const b = H.find(m.tree, (n) => (n.type === "Pressable" || n.type === "TouchableOpacity") && (typeof pred === "string" ? n.props.accessibilityLabel === pred || n.props.testID === pred || H.textOf(n) === pred : pred(n)));
  if (!b) throw new Error(`no button "${pred}"`);
  b.props.onPress(); await H.tick(ms); m.rerender();
};
const typeInto = async (m, label, v) => { const i = H.find(m.tree, (n) => n.type === "TextInput" && (n.props.accessibilityLabel === label || n.props.testID === label)); if (!i) throw new Error(`no input "${label}"`); i.props.onChangeText(v); await H.tick(2); m.rerender(); };
const answer = async (m, t) => { await typeInto(m, "your answer", t); await press(m, "send", 40); };
const lastSay = () => [...S.posts].reverse().find((p) => /\/chat\/c1$/.test(p.url))?.body?.text;

(async () => {
  console.log("── question → answer (the example marked) → the same question");
  S.reset(); store.clear(); env.v3 = true; env.route = { params: { resumeId: "c1" } };
  let E = mountEnv(); let m = E.mount(E.el());
  await H.tick(40); m.rerender();
  ok(/why it matters: for freshers/.test(H.textOf(m.tree)), "the why line shows before the section's first question");
  ok(!!byId(m.tree, "coach-chip-reply-how to write this"), "a \"how to write this\" chip");
  await answer(m, "what should i write if i have no experience?");
  const ans = byId(m.tree, "coach-answer");
  ok(ans && /Write projects from your classes/.test(H.textOf(ans)) && /example \(not about you\)/.test(H.textOf(ans)) && /Built a library app in Java/.test(H.textOf(ans)), "the answer, with its example clearly marked", ans && H.textOf(ans));
  ok(/back to your resume: tell me about your best project\?/.test(H.textOf(m.tree)), "…then back to the same question");

  console.log("── \"how to write this\": the guide card");
  await press(m, "coach-chip-reply-how to write this", 50);
  const gc = byId(m.tree, "coach-guide-card");
  ok(gc && /how to write: projects/.test(H.textOf(gc)) && /we made a website/.test(H.textOf(byId(gc, "coach-guide-weak"))) && /Built the menu page/.test(H.textOf(byId(gc, "coach-guide-strong"))), "a guide card: what good looks like, a weak and a strong example", gc && H.textOf(gc));
  ok(!/how to write: projects\. …/.test(H.textOf(m.tree)), "…shown as a card, not the long text");

  console.log("── inline tip; the header hides while typing and comes back after send");
  const box = () => H.find(m.tree, (n) => n.type === "TextInput" && n.props.accessibilityLabel === "your answer");
  box().props.onFocus?.({}); await H.tick(5); m.rerender();
  ok(!byId(m.tree, "coach-next-fix"), "typing: the tip card steps aside");
  await answer(m, "Library app");
  ok(!!byId(m.tree, "coach-next-fix"), "…and comes back after send (the box is still focused)");
  const tip = byId(m.tree, "coach-inline-tip");
  ok(tip && /tip: add 1–2 lines on what you did/.test(H.textOf(tip)) && /an empty entry looks unfinished/.test(H.textOf(tip)), "one inline tip after the answer", tip && H.textOf(tip));
  ok(/see all tips/.test(H.textOf(m.tree)), "\"see all tips\" stays");
  await typeInto(m, "your answer", "i");
  ok(!byId(m.tree, "coach-next-fix"), "typing again hides it again");

  console.log("── \"what i improved\" on the preview");
  await press(m, "send", 40);
  await answer(m, "i built the search");
  const imp = byId(m.tree, "coach-bullet-improved");
  ok(imp && H.textOf(imp) === "what i improved: started with an action word · removed \"I\" · added the tool you used (Java)", "max 3 reasons, under the new line", imp && H.textOf(imp));

  console.log("── finish: the real diff and \"worth adding\"");
  m.unmount();
  const CF = E.load(path.join(H.SRC, "screens/Resume/coach/CoachFinish.js"));
  ok(CF.addedText({ section: "lines", n: 1 }) === "1 line" && CF.addedText({ section: "lines", n: 3 }) === "3 lines" && CF.addedText({ section: "projects", n: 2 }) === "2 projects", "what was added: 1 line / 3 lines / 2 projects");
  const fin = { before: 15, after: 60, afterLabel: "good", added: [{ section: "education", n: 1 }, { section: "projects", n: 2 }], next: [], worthAdding: [{ key: "languages", label: "languages", why: "many jobs here ask for English and Urdu." }, { key: "awards", label: "awards", why: "" }] };
  const picked = [];
  const fm = E.mount(E.React.createElement(CF.default, { finish: fin, onDoNow: (t) => picked.push(t), onPreview: () => {}, onDownload: () => {}, onLater: () => {} }));
  const worth = byId(fm.tree, "coach-finish-worth");
  ok(worth && /worth adding/.test(H.textOf(worth)) && /languages/.test(H.textOf(worth)) && /English and Urdu/.test(H.textOf(worth)) && /awards/.test(H.textOf(worth)), "\"worth adding\": each with its reason");
  ok(/1 education entry · 2 projects/.test(H.textOf(byId(fm.tree, "coach-finish-added"))), "\"what you added\": the server's real counts");
  await press(fm, "coach-finish-worth-languages");
  ok(picked.length === 1 && picked[0].key === "languages", "\"add\" opens that question (its key)", JSON.stringify(picked));
  fm.unmount();
  const fm2 = E.mount(E.React.createElement(CF.default, { finish: { ...fin, worthAdding: undefined }, onDoNow: () => {} }));
  ok(!byId(fm2.tree, "coach-finish-worth"), "an older server (no worthAdding): nothing extra");
  fm2.unmount();

  console.log("── the old look (flag off, no header sent): unchanged");
  S.reset(); env.v3 = false;
  E = mountEnv(); m = E.mount(E.el()); await H.tick(40); m.rerender();
  ok(!byId(m.tree, "coach-progress") && /Show an example/.test(H.textOf(m.tree)), "V2: the old look");
  m.unmount(); env.v3 = true;

  console.log("── the shared render file: byte-identical to the server's (drafts left off the PDF)");
  const { SERVER } = require("../paths");
  const fs = require("fs");
  const sv = path.join(SERVER, "utils/resumeRender.js");
  if (fs.existsSync(sv)) ok(fs.readFileSync(sv, "utf8").replace(/\r\n/g, "\n") === H.read("app/src/utils/resumeRender.js").replace(/\r\n/g, "\n"), "app/src/utils/resumeRender.js == the server's");
  else ok(true, "(server repo not found: not compared)");
  const R = require(path.join(H.SRC, "utils/resumeRender.js"));
  const out = R.withoutDrafts({ projects: [{ name: "Draft one", draft: true }, { name: "Kept", draft: true, description: "Built it" }, { name: "Real" }] });
  ok(out.projects.map((p) => p.name).join() === "Kept,Real", "a draft with only a name is left off; one with lines is shown", JSON.stringify(out.projects));
  done();
})().catch((e) => { console.error(e); process.exit(1); });
