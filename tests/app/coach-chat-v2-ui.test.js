// Batch 4 (flag coachChatV2, on top of coachAgent): the coach chat v2 UI in screens/Resume/AgentChat.js
//   flag off → the agent chat as before (no ✓ chips, no cards, no confirm calls)
//   flag on  → short coach bubbles; yellow ✓ chips (tap to leave out / tap again to keep) + "add" → POST /confirm
//              { accept, reject }; a project as a card with Add / Edit / Skip; after a save a small resume card (name,
//              course, section, "N skills added") with Undo; 422 RESUME_STANDARD → one line in the student's
//              language, nothing lost (the chips and the box); the 15-skill cap → "replace <weakest>" / "keep <weakest>"
//   JS only: the new files use react, react-native and @expo/vector-icons only.
//   node tests/app/coach-chat-v2-ui.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

const store = new Map();
const AsyncStorage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, String(v)); }, removeItem: async (k) => { store.delete(k); } };
const RESUME = { _id: "c1", template: "classic", settings: { track: "fresher" }, personalInfo: { firstName: "Sana", lastName: "Example" }, education: [{ _id: "e1", institution: "Indus University", degree: "BBA", fieldOfStudy: "Marketing" }], projects: [], workExperience: [], activities: [], skills: [{ name: "Canva" }] };
const S = { posts: [], fail: null, reply: null };
const v4 = (score) => ({ score, label: "getting started", top: [], fixes: [] });
const api = {
  get: async () => ({ data: { data: { messages: [{ from: "tdc", agent: true, text: "Hi! Tell me about anything for your resume." }], buttons: [], working: null, resume: RESUME, v4: v4(20), proposal: { items: [] } } } }),
  post: async (url, body) => {
    S.posts.push({ url, body: JSON.parse(JSON.stringify(body || {})) });
    if (S.fail) { const f = S.fail; S.fail = null; const e = new Error("fail"); e.response = { status: f.status, data: { success: false, code: f.code, message: f.message, suggestion: f.suggestion } }; throw e; }
    return { data: { data: S.reply ? S.reply(url, body) : null } };
  },
};

function mountEnv({ flags = {} } = {}) {
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN({ AccessibilityInfo: { isReduceMotionEnabled: async () => true }, LayoutAnimation: { configureNext() {}, Presets: { easeInEaseOut: {} } } });
  const nav = { navigate() {}, goBack() {}, setParams() {} };
  const flag = (n) => (n in flags ? flags[n] : n === "resumeSpeak");
  const mocks = {
    react: React, "react-native": rn,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    "react-native-keyboard-controller": { KeyboardAvoidingView: "KeyboardAvoidingView" },
    "@react-navigation/native": { useNavigation: () => nav, useRoute: () => ({ params: { resumeId: "c1" } }) },
    "expo-av": { Audio: {} },
    "expo-file-system/legacy": { deleteAsync: async () => {} },
    "../api/api": { __esModule: true, default: api },
    "../../hooks/useFlag": { __esModule: true, default: flag },
    "../../../hooks/useFlag": { __esModule: true, default: flag },
    "../studio/TemplateThumb": { __esModule: true, default: (p) => React.createElement("TemplateThumb", { ...p, skills: (p.resume.skills || []).length }) },
    "../../ui/Screen": { __esModule: true, default: ({ children }) => React.createElement("Screen", null, children) },
    "../../ui/ScreenHeader": { __esModule: true, default: () => null },
    "./ResumeCoachChat": { __esModule: true, default: () => React.createElement("ClassicCoach") },
  };
  const RC = { ResumeContext: React.createContext({}) };
  const value = { resumes: [RESUME], replaceResume: (r) => { value.resumes = [r]; } };
  const load = H.loader({ ...mocks, "../../context/ResumeContext": RC });
  const Screen = load(path.join(H.SRC, "screens/Resume/CoachChatScreen.js"));
  const el = () => React.createElement(RC.ResumeContext.Provider, { value }, React.createElement(Screen.default, { route: { params: { resumeId: "c1" } } }));
  return { mount, el, load, value };
}
const byId = (t, id) => H.find(t, (n) => n.props?.testID === id);
const box = (m) => H.find(m.tree, (n) => n.type === "TextInput" && n.props.accessibilityLabel === "your answer");
const press = async (m, el, ms = 30) => { if (!el) throw new Error("no such button"); el.props.onPress(); await H.tick(ms); m.rerender(); };
const typeIn = async (m, t) => { box(m).props.onChangeText(t); await H.tick(2); m.rerender(); };
const sendText = async (m, t) => { await typeIn(m, t); await press(m, byId(m.tree, "coach-send")); };
const last = () => S.posts[S.posts.length - 1];
const confirms = () => S.posts.filter((p) => /\/confirm$/.test(p.url));
const flat = (st) => (Array.isArray(st) ? Object.assign({}, ...st.flat(Infinity).filter(Boolean)) : st || {});
async function open(o) { const E = mountEnv(o); const m = E.mount(E.el()); await H.tick(40); m.rerender(); return { E, m }; }

// one v2 turn: the coach's reply with chips and a project card
const CHIPS = [{ id: "i1", kind: "skill", label: "Presentation Skills", section: "skills", evidence: "mai hi deti hoon" }, { id: "i2", kind: "skill", label: "Verbal Communication", section: "skills", evidence: "mai hi deti hoon" }];
const PROJECT = { id: "i3", kind: "entry", label: "Group Assignment", section: "Projects", field: "projects", title: "Group Assignment", lines: ["Combined every member's part into the final assignment", "Fixed the spelling across the group assignment"], isNew: true };
const turn1 = (body) => ({
  messages: [{ from: "me", agent: true, text: body.text, input: "text" }, { from: "tdc", agent: true, v2: true, text: "Sahi 👍 To yehi likho na, add kar doon? 👇", reply_language: "roman_ur", next_goal: "activities", chips: CHIPS, suggestions: [...CHIPS, PROJECT] }],
  reply_language: "roman_ur", chips: CHIPS, proposal: { items: [...CHIPS, PROJECT] }, buttons: [], resume: RESUME, v4: v4(30), saved: false,
});
const savedReply = (saved, turn, left, resume = RESUME) => ({ messages: [{ from: "tdc", agent: true, v2: true, text: "Resume mein save ho gaya ✅", reply_language: "roman_ur", saved, turn }], saved: saved.length, turn, proposal: { items: left }, resume, v4: v4(40) });

(async () => {
  console.log("── flag off: the agent chat as before");
  S.reply = (url, body) => (/\/confirm$/.test(url) ? null : turn1(body));
  let { m, E } = await open({ flags: { coachAgent: true, coachChatV2: false } });
  await sendText(m, "class mein presentation mai hi deti hoon");
  ok(/Sahi/.test(H.textOf(m.tree)) && !byId(m.tree, "v2-chips") && !byId(m.tree, "v2-card-i3") && !byId(m.tree, "v2-add"), "no ✓ chips, no Add / Edit / Skip card");
  const offBubble = H.findAll(m.tree, (n) => n.props?.testID === "agent-tdc").pop();
  ok(flat(offBubble.props.style).maxWidth === "85%", "the coach bubble as before (85%)");
  ok(!confirms().length, "no confirm call");
  ok(["what's missing?", "improve my bullets", "suggest skills", "write my summary", "fit on one page"].every((c) => byId(m.tree, `coach-chip-reply-${c}`)), "the 5 old quick chips are there");
  m.unmount();

  console.log("── flag on: short bubbles, ✓ chips, add");
  S.posts.length = 0;
  ({ m, E } = await open({ flags: { coachAgent: true, coachChatV2: true } }));
  await sendText(m, "class mein presentation mai hi deti hoon");
  const bubble = H.findAll(m.tree, (n) => n.props?.testID === "agent-tdc").pop();
  ok(!["what's missing?", "improve my bullets", "suggest skills", "write my summary", "fit on one page"].some((c) => byId(m.tree, `coach-chip-reply-${c}`)), "the old quick chips (\"what's missing?\" …) are hidden");
  ok(flat(bubble.props.style).maxWidth === "78%" && /To yehi likho na/.test(H.textOf(bubble)), "the coach's message as a short bubble");
  const c1 = byId(m.tree, "v2-chip-i1"); const c2 = byId(m.tree, "v2-chip-i2");
  ok(c1 && c2 && c1.props.accessibilityState.checked === true && c2.props.accessibilityState.checked === true && !!H.find(c1, (n) => n.type === "Icon" && n.props.name === "checkmark"), "two yellow chips, each with ✓ (kept)");
  ok(flat(c1.props.style({ pressed: false })).backgroundColor === "#F9C349", "…yellow");
  ok(!confirms().length && /add/.test(H.textOf(byId(m.tree, "v2-add"))), "nothing saved yet; an \"add\" action");
  await press(m, byId(m.tree, "v2-chip-i2"), 5);
  ok(byId(m.tree, "v2-chip-i2").props.accessibilityState.checked === false && !H.find(byId(m.tree, "v2-chip-i2"), (n) => n.type === "Icon"), "tap: the ✓ comes off");
  await press(m, byId(m.tree, "v2-chip-i2"), 5);
  ok(byId(m.tree, "v2-chip-i2").props.accessibilityState.checked === true, "tap again: kept again");
  await press(m, byId(m.tree, "v2-chip-i2"), 5);
  S.reply = (url) => (/\/confirm$/.test(url) ? savedReply([CHIPS[0]], 4, [PROJECT], { ...RESUME, skills: [{ name: "Canva" }, { name: "Presentation Skills" }] }) : null);
  await press(m, byId(m.tree, "v2-add"));
  ok(last().url === "/resume/ai/agent/c1/confirm" && JSON.stringify(last().body) === JSON.stringify({ accept: ["i1"], reject: ["i2"] }), "add → POST /confirm { accept: [kept], reject: [left out] }", JSON.stringify(last()));

  console.log("── after the save: the live resume card");
  ok(!byId(m.tree, "v2-chip-i1") && !byId(m.tree, "v2-chip-i2"), "the chips are done (gone)");
  const card = byId(m.tree, "v2-saved-4");
  ok(card && /Sana Example/.test(H.textOf(card)) && /BBA, Marketing/.test(H.textOf(card)) && /skills/.test(H.textOf(card)) && /1 skill added/.test(H.textOf(card)), "the card: name, course, section, \"1 skill added\"", card && H.textOf(card));
  ok(/save ho gaya/.test(H.textOf(m.tree)) && E.value.resumes[0].skills.length === 2, "the saved message; the resume replaced");

  console.log("── the project card: Add / Edit / Skip");
  const pc = byId(m.tree, "v2-card-i3");
  ok(pc && /new project/.test(H.textOf(pc)) && /Group Assignment/.test(H.textOf(pc)) && /Combined every member/.test(H.textOf(pc)) && byId(pc, "v2-card-add-i3") && byId(pc, "v2-card-edit-i3") && byId(pc, "v2-card-skip-i3"), "a card with the project, its lines and Add / Edit / Skip");
  const n0 = S.posts.length;
  await press(m, byId(m.tree, "v2-card-edit-i3"), 5);
  ok(box(m).props.value === "Group Assignment\nCombined every member's part into the final assignment\nFixed the spelling across the group assignment" && S.posts.length === n0 && !!byId(m.tree, "v2-card-i3"), "Edit: the words go in the box to change; nothing sent; the card stays");
  S.reply = (url) => (/\/confirm$/.test(url) ? savedReply([PROJECT], 5, [], { ...RESUME, projects: [{ _id: "p1", name: "Group Assignment" }] }) : null);
  await press(m, byId(m.tree, "v2-card-add-i3"));
  ok(JSON.stringify(last().body) === JSON.stringify({ accept: ["i3"], reject: [] }) && !byId(m.tree, "v2-card-i3") && /project added/.test(H.textOf(byId(m.tree, "v2-saved-5"))), "Add → confirm { accept: [i3] }; the card goes; \"project added\"", JSON.stringify(last().body));
  ok(box(m).props.value.startsWith("Group Assignment"), "the box keeps what Edit put there");

  console.log("── undo after a confirmed save");
  S.reply = (url) => (/\/undo$/.test(url) ? { messages: [{ from: "tdc", agent: true, text: "Undone. Your resume is back the way it was before that change." }], undone: 4, resume: RESUME, v4: v4(30) } : null);
  await press(m, byId(m.tree, "v2-undo-4"));
  ok(last().url === "/resume/ai/agent/c1/undo" && JSON.stringify(last().body) === JSON.stringify({ turn: 4 }), "Undo → POST /undo { turn: 4 }");
  ok(/undone/.test(H.textOf(byId(m.tree, "v2-saved-text-4"))) && !byId(m.tree, "v2-undo-4") && !!byId(m.tree, "v2-undo-5"), "that card says undone (no second Undo); the other save keeps its Undo");
  S.fail = { status: 409, code: "CHANGED", message: "this was changed after. undo anyway?" };
  await press(m, byId(m.tree, "v2-undo-5"));
  ok(!!byId(m.tree, "agent-undo-anyway"), "edited since: \"undo anyway?\"");
  S.reply = (url) => (/\/undo$/.test(url) ? { messages: [{ from: "tdc", agent: true, text: "Undone." }], undone: 5, resume: RESUME, v4: v4(30) } : null);
  await press(m, H.byLabel(m.tree, "undo anyway"));
  ok(JSON.stringify(last().body) === JSON.stringify({ turn: 5, force: true }) && /undone/.test(H.textOf(byId(m.tree, "v2-saved-text-5"))), "undo anyway → force");

  console.log("── skip");
  const SOC = { id: "i7", kind: "entry", label: "Society Event", section: "Activities", field: "activities", title: "Marketing Society", lines: ["Welcomed 200 guests at the annual event"], isNew: false };
  S.reply = (url, body) => (/\/confirm$/.test(url) ? { messages: [{ from: "tdc", agent: true, v2: true, text: "Theek hai, nahi daala.", reply_language: "roman_ur", saved: [], turn: null }], saved: 0, rejected: 1, proposal: { items: [] }, resume: RESUME, v4: v4(30) }
    : { messages: [{ from: "me", agent: true, text: body.text }, { from: "tdc", agent: true, v2: true, text: "Ye add karein?", reply_language: "roman_ur", chips: [], suggestions: [SOC] }], proposal: { items: [SOC] }, resume: RESUME, v4: v4(30) });
  await sendText(m, "guests ko bithaya");
  ok(/update activity/.test(H.textOf(byId(m.tree, "v2-card-i7"))), "an edit to an entry already there: \"update activity\"");
  await press(m, byId(m.tree, "v2-card-skip-i7"));
  ok(JSON.stringify(last().body) === JSON.stringify({ accept: [], reject: ["i7"] }) && !byId(m.tree, "v2-card-i7") && /nahi daala/.test(H.textOf(m.tree)) && !byId(m.tree, "v2-saved-null"), "Skip → confirm { reject: [i7] }; the card goes; no resume card (nothing saved)");

  console.log("── 422 RESUME_STANDARD: one line in the student's language, nothing lost");
  const BAD = [{ id: "i8", kind: "skill", label: "Jugaad", section: "skills", evidence: "jugaad se kiya" }];
  S.reply = (url, body) => ({ messages: [{ from: "me", agent: true, text: body.text }, { from: "tdc", agent: true, v2: true, text: "Ye add kar doon? 👇", reply_language: "roman_ur", chips: BAD, suggestions: BAD }], proposal: { items: BAD }, resume: RESUME, v4: v4(30) });
  await sendText(m, "jugaad se kiya");
  await typeIn(m, "aur ek baat");
  S.fail = { status: 422, code: "RESUME_STANDARD", message: "part of this doesn't meet the resume standard" };
  await press(m, byId(m.tree, "v2-add"));
  ok(/ye CV mein professional nahi lagega, thora change karein\?/.test(H.textOf(byId(m.tree, "agent-error"))), "Roman Urdu student: \"ye CV mein professional nahi lagega, thora change karein?\"", H.textOf(byId(m.tree, "agent-error")));
  ok(!!byId(m.tree, "v2-chip-i8") && byId(m.tree, "v2-chip-i8").props.accessibilityState.checked === true && box(m).props.value === "aur ek baat", "nothing lost: the chip still there (still ✓), the box untouched");
  S.reply = (url, body) => ({ messages: [{ from: "me", agent: true, text: body.text }, { from: "tdc", agent: true, v2: true, text: "ok", reply_language: "roman_ur", chips: [], suggestions: [] }], proposal: { items: BAD }, resume: RESUME, v4: v4(30) });
  await typeIn(m, "maine 11:58 pe submit kiya");
  S.fail = { status: 422, code: "RESUME_STANDARD", message: "x" };
  await press(m, byId(m.tree, "coach-send"));
  ok(box(m).props.value === "maine 11:58 pe submit kiya" && /professional nahi lagega/.test(H.textOf(byId(m.tree, "agent-error"))), "a refused send: the message is back in the box");
  const A = E.load(path.join(H.SRC, "resume/agent.js"));
  const e422 = { response: { status: 422, data: { code: "RESUME_STANDARD" } } };
  ok(/won't look professional on a CV/.test(A.agentError(e422, "en").text) && /پروفیشنل نہیں لگے گا/.test(A.agentError(e422, "ur").text) && /پروفيشنل نه لڳندو/.test(A.agentError(e422, "sd").text) && A.agentError(e422).keep === true, "the line in English, Urdu and Sindhi too (English when unknown)");

  console.log("── the 15-skill cap: replace weakest is a choice, never dropped");
  const CAP = { id: "i9", kind: "skill", label: "Delegation", section: "skills", evidence: "sbko kaam baant ke diya", suggestion: { action: "replace_weakest", remove: "Empathy", add: "Delegation", max: 15, message: "A resume lists at most 15 skills. Replace \"Empathy\" with \"Delegation\"?" } };
  const capTurn = (body) => ({ messages: [{ from: "me", agent: true, text: body.text }, { from: "tdc", agent: true, v2: true, text: "Ye add karein?", reply_language: "roman_ur", chips: [CAP], suggestions: [CAP] }], proposal: { items: [CAP] }, resume: RESUME, v4: v4(30) });
  S.reply = (url, body) => (/\/confirm$/.test(url) ? savedReply([CAP], 9, []) : capTurn(body));
  await typeIn(m, "");
  await sendText(m, "sbko kaam baant ke diya");
  const cap = byId(m.tree, "v2-cap-i9");
  ok(cap && /CV mein 15 skills hi achi lagti hain\. Delegation ke liye Empathy hata dein\?/.test(H.textOf(cap)) && /Empathy hatao/.test(H.textOf(byId(cap, "v2-replace-i9"))) && /Empathy rehne do/.test(H.textOf(byId(cap, "v2-keep-i9"))), "in the student's Roman Urdu: \"CV mein 15 skills hi achi lagti hain. Delegation ke liye Empathy hata dein?\", \"Empathy hatao\" / \"Empathy rehne do\"", H.textOf(cap));
  const lastChips = H.findAll(m.tree, (n) => n.props?.testID === "v2-chips").pop();
  ok(!byId(m.tree, "v2-chip-i9") && !byId(lastChips, "v2-add"), "the capped chip is not a ✓ chip and there is no \"add\" for it (it can't be saved without the choice)");
  await press(m, byId(m.tree, "v2-replace-i9"));
  ok(JSON.stringify(last().body) === JSON.stringify({ accept: ["i9"], reject: [], replace: { i9: "Empathy" } }), "replace → confirm { accept: [i9], replace: { i9: \"Empathy\" } }", JSON.stringify(last().body));
  S.reply = (url, body) => (/\/confirm$/.test(url) ? { messages: [{ from: "tdc", agent: true, v2: true, text: "Theek hai, nahi daala.", saved: [] }], proposal: { items: [] }, resume: RESUME, v4: v4(30) } : capTurn(body));
  await sendText(m, "sbko kaam baant ke diya");
  await press(m, byId(m.tree, "v2-keep-i9"));
  ok(JSON.stringify(last().body) === JSON.stringify({ accept: [], reject: ["i9"] }) && !byId(m.tree, "v2-cap-i9"), "keep the old one → confirm { reject: [i9] }; the choice goes");
  m.unmount();

  console.log("── helpers and JS only");
  const VC = E.load(path.join(H.SRC, "screens/Resume/agent/V2Chips.js"));
  ok(JSON.stringify(VC.addPlan([CHIPS[0], CHIPS[1], CAP], new Set(["i2"]))) === JSON.stringify({ accept: ["i1"], reject: ["i2"] }), "addPlan: kept → accept, left out → reject, the capped one in neither");
  const T4 = ["en", "roman_ur", "ur", "sd"].map((l) => VC.capText(l, 15, "Delegation", "Empathy"));
  ok(T4[0].text === "A CV looks best with 15 skills. Swap Empathy for Delegation?" && T4[0].swap === "swap Empathy" && T4[0].keep === "keep Empathy", "English: \"A CV looks best with 15 skills. Swap Empathy for Delegation?\"", JSON.stringify(T4[0]));
  ok(/اسکلز ہی اچھی لگتی ہیں/.test(T4[2].text) && /ہٹا دو/.test(T4[2].swap) && /ڪ|ڻ|ٿ/.test(T4[3].text) && /هٽايو/.test(T4[3].swap), "Urdu and Sindhi (Sindhi letters) too, buttons included");
  ok(T4.every((t) => [t.text, t.swap, t.keep].every((x) => x.includes("Empathy")) && t.text.includes("Delegation") && !/\baap\b|آپ|توهان/.test(t.text + t.swap + t.keep)), "each names both skills; casual (no aap / آپ / توهان)");
  ok(VC.capText("xx", 15, "A", "B").text === VC.capText("en", 15, "A", "B").text, "an unknown language → English");
  const SC = E.load(path.join(H.SRC, "screens/Resume/agent/SavedCard.js"));
  const cc = SC.cardOf({ personalInfo: {}, education: [] }, [CHIPS[0], CHIPS[1]]);
  ok(cc.name === "your resume" && cc.course === "" && cc.added[0] === "2 skills added", "the card with no name or course: \"your resume\", \"2 skills added\"");
  const fs = require("fs");
  const imports = ["screens/Resume/agent/V2Chips.js", "screens/Resume/agent/SuggestionCard.js", "screens/Resume/agent/SavedCard.js"].flatMap((f) => (fs.readFileSync(path.join(H.SRC, f), "utf8").match(/from "([^"]+)"/g) || []).map((x) => x.slice(6, -1))).filter((x) => !x.startsWith("."));
  ok(imports.every((x) => ["react", "react-native", "@expo/vector-icons"].includes(x)), "the new files need nothing native (react, react-native, @expo/vector-icons)", imports.join());
  done();
})().catch((e) => { console.error(e); process.exit(1); });
