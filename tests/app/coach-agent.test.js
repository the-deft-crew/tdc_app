// feat/coach-agent (flag coachAgent): the agent chat (screens/Resume/AgentChat.js, resume/agent.js, CoachChatScreen.js)
//   the flag picks the screen (on: the agent; off or "use the guided coach": the current coach); the greeting, the live
//   preview with the score; a message → the changes card ("updated tdc (2 more details)"), "working on: tdc", the resume
//   replaced; voice words are sent as spoken; the job / project buttons and the delete confirm (taps, no text); skill
//   chips; the 5 chips; Undo (and "undo anyway?" on 409); Edit; the daily cap and the AI down (text kept, the guided
//   coach after two); never the old chat endpoints.
//   node tests/app/coach-agent.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

const store = new Map();
const AsyncStorage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, String(v)); }, removeItem: async (k) => { store.delete(k); } };
const RESUME = { _id: "c1", template: "classic", settings: { track: "fresher" }, education: [], projects: [], workExperience: [], activities: [], skills: [] };
const JOB = { _id: "w1", company: "tdc", position: "Backend Intern", achievements: ["Handled APIs", "Built the admin dashboard"] };
const S = { posts: [], gets: [], fail: null, reply: null };
const v4 = (score) => ({ score, label: score > 60 ? "almost there" : "getting started", top: [], fixes: [] });
const api = {
  get: async (url) => { S.gets.push(url); return { data: { data: { messages: [{ from: "tdc", agent: true, text: "Hi! Tell me about anything for your resume." }], buttons: [], working: null, resume: RESUME, v4: v4(20) } } }; },
  post: async (url, body) => {
    if (/\/resume\/ai\/transcribe$/.test(url)) return { data: { data: { text: "I made a dashboard at tdc", lang: "en" } } };
    S.posts.push({ url, body: JSON.parse(JSON.stringify(body || {})) });
    if (S.fail) { const f = S.fail; S.fail = f.again ? f : null; const e = new Error("fail"); e.response = { status: f.status, data: { success: false, code: f.code, message: f.message, fallback: f.fallback, lang: f.lang } }; throw e; }
    const r = S.reply ? S.reply(url, body) : null;
    return { data: { data: r } };
  },
};

function mountEnv({ flags = {}, params = { resumeId: "c1" } } = {}) {
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN({ AccessibilityInfo: { isReduceMotionEnabled: async () => true }, LayoutAnimation: { configureNext() {}, Presets: { easeInEaseOut: {} } } });
  const nav = { params: [], navigate() {}, goBack() {}, setParams(p) { nav.params.push(p); } };
  const flag = (n) => (n in flags ? flags[n] : n === "resumeSpeak");
  const mocks = {
    react: React, "react-native": rn,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    "react-native-keyboard-controller": { KeyboardAvoidingView: "KeyboardAvoidingView" },
    "@react-navigation/native": { useNavigation: () => nav, useRoute: () => ({ params }) },
    "expo-av": { Audio: { requestPermissionsAsync: async () => ({ granted: true }), setAudioModeAsync: async () => {}, RecordingOptionsPresets: { HIGH_QUALITY: {} }, Recording: { createAsync: async () => ({ recording: { stopAndUnloadAsync: async () => {}, getURI: () => "file:///x.m4a" } }) } } },
    "expo-file-system/legacy": { deleteAsync: async () => {} },
    "../api/api": { __esModule: true, default: api },
    "../../hooks/useFlag": { __esModule: true, default: flag },
    "../../../hooks/useFlag": { __esModule: true, default: flag },
    "../studio/TemplateThumb": { __esModule: true, default: (p) => React.createElement("TemplateThumb", { ...p, projects: (p.resume.projects || []).length, jobs: (p.resume.workExperience || []).length }) },
    "../../ui/Screen": { __esModule: true, default: ({ children }) => React.createElement("Screen", null, children) },
    "../../ui/ScreenHeader": { __esModule: true, default: () => null },
    "./ResumeCoachChat": { __esModule: true, default: () => React.createElement("ClassicCoach") },
  };
  const RC = { ResumeContext: React.createContext({}) };
  const value = { resumes: [RESUME], replaced: 0, replaceResume: (r) => { value.replaced += 1; value.resumes = [r]; } };
  const load = H.loader({ ...mocks, "../../context/ResumeContext": RC });
  const Screen = load(path.join(H.SRC, "screens/Resume/CoachChatScreen.js"));
  const el = () => React.createElement(RC.ResumeContext.Provider, { value }, React.createElement(Screen.default, { route: { params } }));
  return { mount, el, value, nav };
}
const byId = (t, id) => H.find(t, (n) => n.props?.testID === id);
const allId = (t, id) => H.findAll(t, (n) => n.props?.testID === id);
const box = (m) => H.find(m.tree, (n) => n.type === "TextInput" && n.props.accessibilityLabel === "your answer");
const press = async (m, el, ms = 30) => { el.props.onPress(); await H.tick(ms); m.rerender(); };
const sendText = async (m, t) => { box(m).props.onChangeText(t); await H.tick(2); m.rerender(); await press(m, byId(m.tree, "coach-send")); };
const agentPosts = () => S.posts.filter((p) => /\/resume\/ai\/agent\/c1/.test(p.url));
async function open(o) { const E = mountEnv(o); const m = E.mount(E.el()); await H.tick(40); m.rerender(); return { E, m }; }

(async () => {
  console.log("── the flag picks the screen");
  let { m } = await open({ flags: { coachAgent: false } });
  ok(!!H.find(m.tree, (n) => n.type === "ClassicCoach") && !byId(m.tree, "agent-transcript"), "coachAgent off → the current coach, unchanged");
  ({ m } = await open({ flags: { coachAgent: true }, params: { resumeId: "c1", guided: true } }));
  ok(!!H.find(m.tree, (n) => n.type === "ClassicCoach"), "\"use the guided coach\" (guided param) → the current coach");
  S.gets.length = 0;
  let E;
  ({ E, m } = await open({ flags: { coachAgent: true } }));
  ok(!!byId(m.tree, "agent-transcript") && S.gets[0] === "/resume/ai/agent/c1", "coachAgent on → the agent chat (GET /resume/ai/agent/:id)");
  ok(/Tell me about anything/.test(H.textOf(byId(m.tree, "agent-tdc"))), "the greeting");
  ok(!!byId(m.tree, "agent-preview") && /20%/.test(H.textOf(byId(m.tree, "agent-score"))) && !!H.find(m.tree, (n) => n.type === "TemplateThumb"), "the live preview: the page and the score");
  ok(["what's missing?", "improve my bullets", "suggest skills", "write my summary", "fit on one page"].every((c) => byId(m.tree, `coach-chip-reply-${c}`)), "the 5 chips");
  ok(box(m).props.placeholder === "tell me anything, type or speak…", "no step: \"tell me anything\"");

  console.log("── a multi-message entry being updated");
  S.reply = (url, body) => (body.text === "I handled APIs and also built the admin dashboard" ? {
    messages: [{ from: "me", agent: true, text: body.text, input: "text" }, { from: "tdc", agent: true, text: "Added both to tdc. When was this?", next: "add the dates", changes: [{ kind: "updated", section: "experience", field: "workExperience", entryId: "w1", title: "tdc", details: 2, label: "updated tdc (2 more details)" }], turn: 3 }],
    changes: [{ kind: "updated" }], buttons: [], turn: 3, working: { field: "workExperience", section: "experience", entryId: "w1", title: "tdc" }, resume: { ...RESUME, workExperience: [JOB] }, v4: v4(45) } : null);
  await sendText(m, "I handled APIs and also built the admin dashboard");
  ok(agentPosts().slice(-1)[0].body.text === "I handled APIs and also built the admin dashboard" && agentPosts().slice(-1)[0].body.input === "text", "sent as typed text, no step or section");
  ok(/updated tdc \(2 more details\)/.test(H.textOf(byId(m.tree, "agent-changes"))), "the card: \"updated tdc (2 more details)\"");
  ok(/working on: tdc/.test(H.textOf(byId(m.tree, "agent-preview"))) && /45%/.test(H.textOf(byId(m.tree, "agent-score"))), "\"working on: tdc\" and the new score");
  ok(E.value.replaced >= 2 && H.find(m.tree, (n) => n.type === "TemplateThumb").props.jobs === 1, "the resume replaced: the preview shows the job");
  ok(/next: add the dates/.test(H.textOf(byId(m.tree, "agent-next"))), "one next step under the reply");
  ok(box(m).props.value === "", "the box is cleared after sending");

  console.log("── edit and undo from the card");
  S.reply = (url) => (/\/edit$/.test(url) ? { resume: { ...RESUME, workExperience: [{ ...JOB, achievements: ["Handled APIs for the app"] }] }, v4: v4(44) } : null);
  await press(m, byId(m.tree, "agent-edit"));
  const sheet = byId(m.tree, "agent-edit-sheet");
  ok(!!sheet && H.find(sheet, (n) => n.type === "TextInput" && n.props.accessibilityLabel === "lines").props.value === "Handled APIs\nBuilt the admin dashboard", "Edit opens the entry's lines");
  H.find(sheet, (n) => n.type === "TextInput" && n.props.accessibilityLabel === "lines").props.onChangeText("Handled APIs for the app");
  await H.tick(2); m.rerender();
  await press(m, byId(m.tree, "agent-edit-save"));
  ok(agentPosts().slice(-1)[0].url === "/resume/ai/agent/c1/edit" && JSON.stringify(agentPosts().slice(-1)[0].body) === JSON.stringify({ field: "workExperience", entryId: "w1", title: "tdc", bullets: ["Handled APIs for the app"] }), "Save → POST /edit with the lines");
  S.fail = { status: 409, code: "CHANGED", message: "this was changed after. undo anyway?" };
  await press(m, byId(m.tree, "agent-undo"));
  ok(!!byId(m.tree, "agent-undo-anyway"), "Undo after an edit → \"this was changed after. undo anyway?\"");
  S.reply = (url) => (/\/undo$/.test(url) ? { messages: [{ from: "tdc", agent: true, text: "Undone." }], undone: 3, resume: RESUME, v4: v4(20) } : null);
  await press(m, H.byLabel(m.tree, "undo anyway"));
  ok(JSON.stringify(agentPosts().slice(-1)[0].body) === JSON.stringify({ turn: 3, force: true }) && /^undone/.test(H.textOf(byId(m.tree, "agent-changes"))) && !byId(m.tree, "agent-undo"), "undo anyway → force; the card shows undone, no second Undo");

  console.log("── the job / project buttons, the delete confirm, skill chips");
  S.reply = () => ({ messages: [{ from: "me", agent: true, text: "I made a dashboard at tdc", input: "voice" }, { from: "tdc", agent: true, text: "Was the dashboard part of a job at tdc, or your own project?" }], changes: [], turn: null,
    buttons: [{ label: "a job", value: "experience", action: "choice", id: "s5" }, { label: "a project", value: "projects", action: "choice", id: "s5" }], working: null, resume: RESUME, v4: v4(20) });
  const postsBefore = agentPosts().length;
  let now = 1000000; const realNow = Date.now; Date.now = () => now;
  await press(m, byId(m.tree, "coach-mic"), 20); now += 2500;
  await press(m, H.byLabel(m.tree, "stop recording"), 60);
  Date.now = realNow;
  ok(box(m).props.value === "I made a dashboard at tdc" && agentPosts().length === postsBefore, "voice words go in the box and are not sent by themselves");
  await press(m, byId(m.tree, "coach-send"));
  ok(agentPosts().slice(-1)[0].body.input === "voice", "sent marked as spoken (input: voice)");
  ok(!!byId(m.tree, "agent-button-experience") && !!byId(m.tree, "agent-button-projects") && /a job/.test(H.textOf(byId(m.tree, "agent-buttons"))), "the job / project question has 2 buttons");
  S.reply = (url, body) => ({ messages: [{ from: "me", agent: true, text: "a job", tap: true }, { from: "tdc", agent: true, text: "Saved as a job.", changes: [{ kind: "added", section: "experience", field: "workExperience", entryId: "w2", title: "tdc", label: "added tdc (job)" }], turn: 6 }], buttons: [], turn: 6, working: { title: "tdc" }, resume: RESUME, v4: v4(30), echo: body });
  await press(m, byId(m.tree, "agent-button-experience"));
  ok(JSON.stringify(agentPosts().slice(-1)[0].body) === JSON.stringify({ choice: { id: "s5", value: "experience" } }) && !byId(m.tree, "agent-buttons"), "tap \"a job\" → { choice } (no text), the buttons go");
  S.reply = () => ({ messages: [{ from: "me", agent: true, text: "suggest skills" }, { from: "tdc", agent: true, text: "Tap the skills you have." }], changes: [], buttons: [{ label: "React", value: "React", action: "skill" }, { label: "Docker", value: "Docker", action: "skill" }], resume: RESUME, v4: v4(30) });
  await press(m, byId(m.tree, "coach-chip-reply-suggest skills"));
  ok(agentPosts().slice(-1)[0].body.text === "suggest skills", "a chip sends its words");
  S.reply = () => ({ messages: [{ from: "me", agent: true, text: "React", tap: true }, { from: "tdc", agent: true, text: "Added React to your skills." }], changes: [], resume: RESUME, v4: v4(31) });
  await press(m, byId(m.tree, "agent-button-React"));
  ok(JSON.stringify(agentPosts().slice(-1)[0].body) === JSON.stringify({ skill: "React" }), "a skill chip → { skill } (no AI on the server)");

  S.reply = () => ({ messages: [{ from: "me", agent: true, text: "delete everything" }, { from: "tdc", agent: true, text: "Are you sure? This clears your whole resume." }], changes: [], buttons: [{ label: "yes, delete", value: "yes", action: "choice", id: "c9", danger: true }, { label: "no, keep", value: "no", action: "choice", id: "c9" }], resume: RESUME, v4: v4(31) });
  await sendText(m, "delete everything");
  ok(/yes, delete/.test(H.textOf(byId(m.tree, "agent-buttons"))) && /no, keep/.test(H.textOf(byId(m.tree, "agent-buttons"))), "delete everything → yes / no buttons (nothing deleted by the message)");
  S.reply = () => ({ messages: [{ from: "me", agent: true, text: "no, keep", tap: true }, { from: "tdc", agent: true, text: "Okay, nothing was deleted." }], changes: [], buttons: [], resume: RESUME, v4: v4(31) });
  await press(m, byId(m.tree, "agent-button-no"));
  ok(JSON.stringify(agentPosts().slice(-1)[0].body) === JSON.stringify({ choice: { id: "c9", value: "no" } }) && /nothing was deleted/.test(H.textOf(m.tree)), "no, keep → { choice: no }");

  console.log("── the cap and the AI down");
  // feat/coach-limits: students have no daily cap; the hidden guard answers 429 SLOW_DOWN → the friendly line
  S.fail = { status: 429, code: "SLOW_DOWN", message: "x", lang: "roman_ur" };
  await sendText(m, "add Docker");
  { const t = H.textOf(byId(m.tree, "agent-error")); ok(/thora ruk ke try karein/.test(t) && !/today|tomorrow|limit|daily/i.test(t) && box(m).props.value === "add Docker", "SLOW_DOWN: the friendly line in the student's language, the text back in the box", t); }
  box(m).props.onChangeText(""); await H.tick(2); m.rerender();
  S.fail = { status: 429, code: "AGENT_DAILY_LIMIT", message: "you've used today's coach turns. you can still edit in the builder, and the coach is back tomorrow." };
  await sendText(m, "add Docker");
  ok(/today's coach turns/.test(H.textOf(byId(m.tree, "agent-error"))) && box(m).props.value === "add Docker", "an admin's old daily cap: the server's own sentence (the app has none), the text back in the box");
  box(m).props.onChangeText(""); await H.tick(2); m.rerender();
  S.fail = { status: 503, code: "AI_UNAVAILABLE", message: "busy", fallback: false };
  await sendText(m, "add Docker");
  ok(/couldn't answer/.test(H.textOf(byId(m.tree, "agent-error"))) && box(m).props.value === "add Docker" && !byId(m.tree, "agent-guided"), "the AI down: friendly line, text kept");
  box(m).props.onChangeText(""); await H.tick(2); m.rerender();
  S.fail = { status: 503, code: "AI_UNAVAILABLE", message: "busy", fallback: true };
  await sendText(m, "add Docker");
  ok(!!byId(m.tree, "agent-guided"), "twice in a row → \"use the guided coach\"");
  await press(m, byId(m.tree, "agent-guided"));
  ok(E.nav.params.some((p) => p.guided === true), "…which opens the current coach (guided)");

  ok(!S.posts.some((p) => /\/resume\/ai\/chat\//.test(p.url)) && !S.gets.some((u) => /\/resume\/ai\/chat\//.test(u)), "never the old chat endpoints (no current step, no quick save)");
  done();
})().catch((e) => { console.error(e); process.exit(1); });
