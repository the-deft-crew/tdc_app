// fix/refused-offline-save: a resume save made offline that the server refuses later (422 RESUME_STANDARD or any
// other answer) is kept on the phone as a draft, never dropped (context/ResumeContext.js REFUSED_KEY). The builder puts
// the text back in that section's form and shows the same box (resume/standard.js refusedNotice) when the section is
// opened; a save of the section clears it. (On screen, with the real context: tests/app/resume-builder.test.js
// "an offline save the server refuses later".)
//   1. refusedNotice: the resume-standard lines for a 422 RESUME_STANDARD, the "not saved" line for anything else, in
//      the student's language
//   2. stepsOfRefused / changedItem: which sections, which entry goes back into the form
//   3. ActivitiesStep: a refused activity back in its form (new: added; edited: still that entry)
//   4. the context never drops a refused save (source)
//   node tests/app/refused-offline-save.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

(async () => {
  const S = H.loader({ "../api/api": { __esModule: true, default: {} } })(path.join(H.SRC, "resume/standard.js"));
  const A = H.loader({ "../api/api": { __esModule: true, default: {} } })(path.join(H.SRC, "resume/agent.js"));

  console.log("── 1. refusedNotice");
  const std = { changes: { workExperience: [{ _id: "w0", company: "Old Co", description: "Kept the books" }, { company: "Shop Co", description: "lol did stuff\nMade reports" }] }, status: 422, data: { code: "RESUME_STANDARD", errors: [{ rule: "slang", field: "workExperience", index: 0, entryId: "srv1" }] }, at: 1 };
  let n = S.refusedNotice(std, "en");
  ok(n && n.stored && n.text === A.STANDARD_LINE.en && n.title === S.STANDARD_TITLE.en && n.line?.text === "lol did stuff", "422 RESUME_STANDARD: the same line as a live refusal, with the refused line", JSON.stringify(n));
  n = S.refusedNotice({ ...std, changes: { skills: [] }, data: { code: "RESUME_STANDARD", errors: [{ rule: "too_many_skills", field: "skills" }], suggestion: { action: "replace_weakest" } } }, "sd");
  ok(n.text === S.STANDARD_CAP.sd && n.lang === "sd", "…the 15-skill line, in Sindhi for a Sindhi-voice student");
  n = S.refusedNotice({ changes: { professionalSummary: { summary: "mai ne dukaan pe kaam kiya aur bohat seekha" } }, status: 400, data: { message: "summary too long" }, at: 2 }, "en");
  ok(n.text === S.REFUSED_LINE.roman_ur && n.title === S.STANDARD_TITLE.roman_ur && n.kept === S.STANDARD_KEPT.roman_ur && n.line === null, "a 400: 'this change wasn't saved', in the language of the student's own words (Roman Urdu)", JSON.stringify(n));
  n = S.refusedNotice({ changes: { education: [{ degree: "BS" }] }, status: 409, data: {}, at: 3 }, "ur");
  ok(n.text === S.REFUSED_LINE.ur && n.lang === "ur", "…English words only: the student's voice language (Urdu)");
  ok(n.text !== S.REFUSED_LINE.en && S.refusedNotice({ changes: { education: [] }, status: 500, data: {} }, "en").text === S.REFUSED_LINE.en, "a 5xx: the same 'not saved' box (kept, not dropped, either)");
  ok(S.refusedNotice(null) === null && S.refusedNotice({}) === null, "no draft: no box");
  ok(["en", "roman_ur", "ur", "sd"].every((k) => S.REFUSED_LINE[k]), "the 'not saved' line in all four languages");

  console.log("── 2. sections and entries");
  ok(JSON.stringify(S.stepsOfRefused({ changes: { personalInfo: {}, workExperience: [], skills: [], activities: [], settings: {} } })) === "[1,3,7,8]" && S.stepsOfRefused(null).length === 0, "the builder steps of a draft (settings: no step)");
  const server = [{ _id: "w0", company: "Old Co", description: "Kept the books" }];
  ok(S.changedItem([...server, { company: "Shop Co" }], server)?.company === "Shop Co", "a new entry (no id): that one");
  ok(S.changedItem([{ _id: "w0", company: "Old Co", description: "lol books" }], server)?.description === "lol books", "an edited entry (its id, other text): that one");
  ok(S.changedItem(server, server) === null && S.changedItem([{ company: "Old Co", description: "Kept the books" }], server) === null && S.changedItem(undefined, server) === null, "nothing new: none (also an entry the server has under an id)");
  ok(S.changedItem([{ _id: "gone", company: "Deleted Co" }], server)?.company === "Deleted Co", "an id the server no longer has: that one (the text is not lost)");

  console.log("── 3. ActivitiesStep: a refused activity back in its form");
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN();
  const load = H.loader({
    react: React, "react-native": rn,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    "@react-native-async-storage/async-storage": { __esModule: true, default: { getItem: async () => null, setItem: async () => {} } },
    "../api/api": { __esModule: true, default: { post: async () => ({ data: { data: null } }), get: async () => ({ data: { data: null } }) } },
  });
  const Step = load(path.join(H.SRC, "screens/Resume/steps/ActivitiesStep.js")).default;
  const saved = [];
  const resume = { _id: "r1", activities: [{ _id: "a1", organisation: "Debate Club", role: "Member", bullets: ["Spoke at 3 debates"] }] };
  const io = { ensureResume: async () => resume, updateResume: async (_id, fn) => { const ch = typeof fn === "function" ? fn(resume) : fn; saved.push(ch); return { ...resume, ...ch }; } };
  const inputs = (m) => H.findAll(m.tree, (x) => x.props && typeof x.props.onChangeText === "function" && "value" in x.props).map((x) => x.props.value);
  let m = mount(React.createElement(Step, { kind: "activities", resume, io, restore: { item: { organisation: "Drama Society", role: "Lead", bullets: ["lol acted"] }, editing: false, at: 5 } }));
  await H.tick(10); m.rerender();
  const v = inputs(m);
  ok(v.includes("Drama Society") && v.includes("Lead") && v.includes("lol acted"), "a new activity: organisation, role and its line are back in the form", JSON.stringify(v));
  m.unmount();
  m = mount(React.createElement(Step, { kind: "activities", resume, io, restore: { item: { _id: "a1", organisation: "Debate Club", role: "Captain", bullets: ["lol won"] }, editing: true, at: 6 } }));
  await H.tick(10); m.rerender();
  ok(inputs(m).includes("Captain") && inputs(m).includes("lol won"), "an edited activity: its new text is back, as an edit of that entry");
  m.unmount();
  m = mount(React.createElement(Step, { kind: "activities", resume, io }));
  await H.tick(10); m.rerender();
  ok(!inputs(m).includes("Drama Society") && !inputs(m).includes("Captain"), "no draft: the form starts empty, as before");
  m.unmount();

  console.log("── 4. the context (source)");
  const ctx = H.read("app/src/context/ResumeContext.js");
  ok(!/waiting save dropped/.test(ctx) && /await keepRefused\(id, changes, err\)/.test(ctx), "a refused waiting save is kept as a draft, never dropped");
  ok(/export const REFUSED_KEY = 'resumeRefusedSaves'/.test(ctx) && /AsyncStorage\.setItem\(REFUSED_KEY/.test(ctx), "…on the phone (survives closing the app)");
  ok(/await keepRefused\(resumeId, waiting, err\)/.test(ctx), "a waiting save refused with an online save: a draft too (later saves go through)");
  ok(/clearRefused\(resumeId, Object\.keys\(toSend\)\)/.test(ctx), "a save of that section clears its draft");

  done();
})().catch((e) => { console.error("CRASH", e); process.exit(1); });
