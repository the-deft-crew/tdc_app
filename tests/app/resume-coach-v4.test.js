// Coach v4 (22 Dec): the builder's new flow, the V4 score on every screen, the AI writing help in the app.
//   resume/resumeV4.js: Role → Personal → Education → Experience → Projects → Skills → Summary → Review (fresher: activities
//     and volunteering after experience), every step's guide, extra steps go back to Review, "resume where you left off"
//   resume/scoreV4.js + utils/resumeScoreV4.js: the same file as the server's; the measured page or the estimate
//   the builder (resumeV2 + resumeCoach + resumeCoachV4): starts at the role, saves targetJob.jobTitle, every step can
//     be skipped, the page bar ("aim for 70%+"), Review with the recruiter check, the breakdown and download PDF,
//     settings.lastStep saved and used
//   AssistBullets / AssistSummary / SkillChips: 3 options, [X] note, use / edit / more options, the friendly failure line
//   no V1 / V2 / V3 number or old friendly label on any screen; every resume call says coach-v4
//   node tests/app/resume-coach-v4.test.js
const path = require("path");
const fs = require("fs");
const H = require("./harness");
const { SERVER } = require("../paths");
const { ok, done } = H.counter();
global.__DEV__ = false;

(async () => {
  console.log("── resumeV4.js");
  const V = H.loader({})(path.join(H.SRC, "resume", "resumeV4.js"));
  const fresher = { settings: { track: "fresher" } };
  ok(V.orderV4({}).join() === "12,1,2,3,4,7,6,13", "experienced: role, personal, education, experience, projects, skills, summary, review");
  ok(V.orderV4(fresher).join() === "12,1,2,3,8,9,4,7,6,13", "fresher: the same, with activities and volunteering after experience");
  ok(V.nextV4(V.ORDER_V4.fresher, 12) === 1 && V.nextV4(V.ORDER_V4.fresher, 6) === 13 && V.nextV4(V.ORDER_V4.fresher, 13) === 13, "continue follows the order and stops at Review");
  ok(V.nextV4(V.ORDER_V4.experienced, 10) === 13 && V.prevV4(V.ORDER_V4.experienced, 11) === 13, "an extra step (awards, languages) opened from Review goes back to Review");
  ok(V.extraSteps(fresher).join() === "10,5,11" && V.extraSteps({}).join() === "8,9,10,5,11", "Review offers the sections not in the order");
  ok(V.stepForKey("experience", fresher) === 8 && V.stepForKey("experience", {}) === 3 && V.stepForKey("role", {}) === 12 && V.stepForKey("page", {}) === 13 && V.stepForKey("contact", {}) === 1, "a fix opens its step (a fresher's experience is activities)");
  ok(V.resumeStepOf({ settings: { lastStep: "skills" } }) === 7 && V.resumeStepOf({ settings: { lastStep: "nope" } }) === null && V.resumeStepOf({}) === null, "settings.lastStep → the step to open");
  ok(V.keyOfStep(1) === "personal" && V.keyOfStep(12) === "role" && V.keyOfStep(13) === "review", "step → key");
  ok(V.roleOf({ targetJob: { jobTitle: "Data analyst" }, personalInfo: { title: "x" } }) === "Data analyst" && V.roleOf({ targetJobs: [{ jobTitle: "HR intern" }] }) === "HR intern" && V.roleOf({ personalInfo: { title: "Designer" } }) === "Designer", "the role: targetJob.jobTitle, then the older fields");
  const keys = ["role", "personal", "education", "experience", "activities", "volunteering", "projects", "skills", "summary", "awards", "certifications", "languages"];
  ok(keys.every((k) => ["why", "tip", "example", "mistake"].every((f) => typeof V.GUIDE[k]?.[f] === "string" && V.GUIDE[k][f].length > 10)), "every step (the extra ones too) has why it matters, a tip, an example and a common mistake");

  console.log("── the V4 score in the app");
  const appCopy = fs.readFileSync(path.join(H.SRC, "utils/resumeScoreV4.js"), "utf8");
  ok(appCopy === fs.readFileSync(path.join(SERVER, "utils/resumeScoreV4.js"), "utf8"), "utils/resumeScoreV4.js is byte-identical to the server's");
  const S = H.loader({})(path.join(H.SRC, "utils/resumeScoreV4.js"));
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN();
  const quarter = { settings: { track: "fresher" }, targetJob: { jobTitle: "Marketing intern" }, personalInfo: { firstName: "Ayesha", lastName: "Khan", email: "a@example.org", phone: "+92 300 0000000", city: "Lahore" }, education: [{ institution: "Example University", degree: "BBA", startDate: "2022-09-01", endDate: "2026-06-01" }], skills: [{ name: "Canva" }, { name: "Excel" }], projects: [{ name: "Cafe plan", description: "a marketing plan for a cafe" }] };
  const q = S.scoreV4(quarter);
  const qc = S.recruiterCheck(quarter);
  ok(q.score <= 35 && q.page.fill > 0 && q.page.fill < 0.3 && qc.verdictKey !== "shortlisted", `the ¼-page resume: ${q.score} (≤35), page ${q.page.percent}% (never 0), "${qc.verdict}"`);

  console.log("── ResumeStrength, CoachProgress, the labels");
  const apiCalls = [];
  let assistMode = "ok";
  const api = { __esModule: true, default: {
    get: async () => ({ data: { data: null } }),
    post: async (url, body, cfg) => {
      apiCalls.push({ url, body, headers: (cfg && cfg.headers) || {} });
      if (/assist/.test(url) && assistMode === "down") { const e = new Error("503"); e.response = { status: 503, data: { code: "AI_DOWN", message: "AI writing help is busy right now. You can keep writing yourself." } }; throw e; }
      if (/assist\/bullets/.test(url)) return { data: { data: { options: ["Ran the society's Instagram and grew event turnout by [X]%", "Planned 4 events with a team of 6", "Wrote the posts for every event"], placeholders: 1 } } };
      if (/assist\/summary/.test(url)) return { data: { data: { options: ["BBA student aiming for a marketing intern role.", "Marketing student with event experience."] } } };
      if (/assist\/skills/.test(url)) return { data: { data: { suggestions: ["SEO", "Canva", "Copywriting"], ai: true } } };
      if (url === "/resume/ai/check") return { data: { data: { issues: [] } } };
      return { data: { data: null } };
    },
  } };
  const base = { react: React, "react-native": rn, "@expo/vector-icons": { Ionicons: "Icon" }, "../api/api": api, "react-native-webview": { WebView: "WebView" } };
  const load = H.loader(base);
  const { default: Strength } = load(path.join(H.SRC, "components/ResumeStrength.js"));
  const st = mount(React.createElement(Strength, { resume: quarter }));
  await H.tick(5);
  const card = H.find(st.tree, (n) => n.props?.testID === "resume-strength");
  ok(card.props.accessibilityLabel.startsWith(`resume score ${q.score} out of 100, needs work`), "the card: the V4 score and label", card.props.accessibilityLabel);
  st.unmount();
  const CP = load(path.join(H.SRC, "screens/Resume/coach/CoachProgress.js"));
  ok(CP.friendlyLabel(20) === "needs work" && CP.friendlyLabel(50) === "getting there" && CP.friendlyLabel(75) === "strong" && CP.friendlyLabel(90) === "ready to send", "the chat header uses the V4 labels (no 'getting started' / 'good')");
  const cp = mount(React.createElement(CP.default, { progress: { score: 30, sections: [] }, check: qc }));
  await H.tick(5);
  ok(/your resume: 30\/100 · needs work/.test(H.textOf(cp.tree)) && /recruiter check: likely rejected for Marketing intern/.test(H.textOf(cp.tree)), "the chat shows the V4 score, label and the recruiter check", H.textOf(cp.tree));
  cp.unmount();
  const src = ["screens/Resume/ResumeDashboard.js", "screens/Resume/ResumeShare.js", "screens/Resume/ResumeAnalytics.js", "screens/Resume/ResumeGapCheck.js", "screens/Resume/ResumeCoachChat.js", "screens/Resume/coach/CoachProgress.js", "screens/Resume/coach/CoachFinish.js", "screens/Resume/ViewResume.js", "components/ResumeStrength.js", "screens/Resume/ResumeBuilder.js"].map((f) => fs.readFileSync(path.join(H.SRC, f), "utf8")).join("\n");
  ok(!/resume strength|resume quality|% strength|strength \{|resumeStrength\(|ats compatibility score|analytics\.strength \|\||analytics\.completeness \|\||getting started|friendlyLabel\(q/.test(src), "no screen shows the V1 / V2 / V3 number, the AI 'ats' number or the old labels");
  ok(/score \{v4Of\(resume\)\.score\}/.test(src) && /value=\{selV4\.score\}/.test(src), "the dashboard's ring and chips show the V4 score (the AI 'ats' number is gone)");
  ok(/config\.headers\[RESUME_CLIENT_HEADER\] = RESUME_CLIENT/.test(fs.readFileSync(path.join(H.SRC, "api/api.js"), "utf8")) && /RESUME_CLIENT = "coach-v3, coach-v4, /.test(fs.readFileSync(path.join(H.SRC, "api/resumeClient.js"), "utf8")), "every /resume call says coach-v4 (no AI hiring verdicts for this app)");

  console.log("── AssistBullets");
  const { default: AssistBullets } = load(path.join(H.SRC, "screens/Resume/v4/AssistBullets.js"));
  const usedLines = [];
  let m = mount(React.createElement(AssistBullets, { section: "activities", title: "events lead at Marketing Society", role: "Marketing intern", onUse: (l) => usedLines.push(l) }));
  const notes = () => H.find(m.tree, (n) => n.props?.testID === "assist-notes");
  const press = async (id, ms = 10) => { const b = H.find(m.tree, (n) => n.props?.testID === id); if (!b) throw new Error(`no ${id}`); b.props.onPress(); await H.tick(ms); m.rerender(); };
  await press("assist-improve");
  ok(/write a few words/.test(H.textOf(m.tree)) && apiCalls.length === 0, "no notes: asks for a few words first (no AI call)");
  notes().props.onChangeText("ran the instagram, more people came"); await H.tick(2); m.rerender();
  await press("assist-improve", 20);
  const call = apiCalls.find((c) => /assist\/bullets/.test(c.url));
  ok(call && call.body.section === "activities" && call.body.role === "Marketing intern" && /instagram/.test(call.body.notes) && call.headers["X-Resume-Client"] === "coach-v3, coach-v4, coach-sort, coach-chat-v2", "the notes, section and role go to /assist/bullets", JSON.stringify(call));
  ok([0, 1, 2].every((i) => H.find(m.tree, (n) => n.props?.testID === `assist-option-${i}`)) && H.find(m.tree, (n) => n.props?.testID === "assist-placeholder-note"), "3 options, and the [X] note (a number only the student knows)");
  await press("assist-use-1");
  ok(usedLines.join() === "Planned 4 events with a team of 6" && /added/.test(H.textOf(H.find(m.tree, (n) => n.props?.testID === "assist-use-1"))), "use this: the line is added once");
  await press("assist-edit-0");
  ok(/\[X\]%/.test(notes().props.value), "edit: the option goes into the notes to change");
  await press("assist-more", 20);
  const more = apiCalls.filter((c) => /assist\/bullets/.test(c.url)).pop();
  ok(Array.isArray(more.body.exclude) && more.body.exclude.length === 3, "more options: asks again without the ones already shown");
  assistMode = "down";
  await press("assist-improve", 20);
  ok(/busy right now/.test(H.textOf(H.find(m.tree, (n) => n.props?.testID === "assist-error"))) && notes().props.editable !== false, "AI down: the server's friendly line, the notes stay editable");
  m.unmount();
  assistMode = "ok";

  console.log("── AssistSummary and SkillChips");
  const AS = load(path.join(H.SRC, "screens/Resume/v4/AssistSummary.js"));
  const picked = [];
  m = mount(React.createElement(AS.default, { resumeId: "r1", role: "Marketing intern", onUse: (t) => picked.push(t) }));
  await press("assist-summary-go", 20);
  ok([0, 1].every((i) => H.find(m.tree, (n) => n.props?.testID === `summary-option-${i}`)) && !H.find(m.tree, (n) => n.props?.testID === "summary-option-2"), "2 summary options");
  await press("summary-use-0");
  ok(picked[0] === "BBA student aiming for a marketing intern role.", "use this: the summary is kept");
  m.unmount();
  const added = [];
  m = mount(React.createElement(AS.SkillChips, { resumeId: "r1", role: "Marketing intern", have: [{ name: "Canva" }], onAdd: (x) => added.push(x) }));
  await H.tick(20); m.rerender();
  ok(H.find(m.tree, (n) => n.props?.testID === "skill-chip-SEO") && !H.find(m.tree, (n) => n.props?.testID === "skill-chip-Canva"), "skill chips: the ones the student doesn't have yet");
  await press("skill-chip-SEO");
  ok(added.length === 0, "a tap selects the skill (coach fix: multi-select)");
  { const add = H.find(m.tree, (n) => n.props?.onPress && /add selected/.test(H.textOf(n))); add.props.onPress(); await H.tick(10); m.rerender(); }
  ok(added.join() === "SEO", "add selected adds it (an older screen without onAddMany gets onAdd per skill)", added.join());
  m.unmount();

  console.log("── the builder, coach v4 on");
  const alerts = [];
  const RN2 = H.makeRN({ Alert: { alert: (title, text, buttons) => alerts.push({ title, text, buttons }) } }).rn;
  const server = { list: [], puts: [] };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  let nextId = 1;
  const resumeApi = {
    getResumes: async () => ({ success: true, data: clone(server.list), creationsUsed: server.list.length }),
    createResume: async (data) => { const r = { _id: `new${nextId++}`, education: [], workExperience: [], projects: [], certifications: [], skills: [], professionalSummary: {}, ...clone(data) }; server.list.push(r); return { success: true, data: clone(r) }; },
    updateResume: async (id, changes) => {
      server.puts.push({ id, changes: clone(changes) });
      const r = server.list.find((x) => x._id === id);
      for (const [k, v] of Object.entries(clone(changes))) {
        if (["personalInfo", "professionalSummary", "customStyles", "settings", "targetJob"].includes(k)) r[k] = { ...(r[k] || {}), ...v };
        else r[k] = Array.isArray(v) ? v.map((it) => (it && typeof it === "object" && !it._id ? { ...it, _id: `s${nextId++}` } : it)) : v;
      }
      return { success: true, data: clone(r) };
    },
    enhanceText: async () => ({ enhanced: "x" }), suggestSkills: async () => ({ suggestions: [] }), deleteResume: async () => ({ success: true }),
  };
  const nav = { calls: [], canGoBack: () => true, dispatch: () => {} };
  nav.navigate = (...a) => nav.calls.push(["navigate", ...a]);
  nav.goBack = () => nav.calls.push(["goBack"]);
  let route = { params: {} };
  const store = new Map();
  const storage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, String(v)); }, removeItem: async (k) => { store.delete(k); } };
  const bload = H.loader({
    react: React, "react-native": RN2,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "react-native-keyboard-controller": { KeyboardAwareScrollView: "KeyboardAwareScrollView", KeyboardStickyView: "KeyboardStickyView" },
    "../api/api": api,
    "../../analytics/funnel": { funnel: () => {} },
    "../../../analytics/funnel": { funnel: () => {} },
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }) },
    "/app/src/context/AuthContext": { AuthContext: { _default: { user: { name: "Sana Khan", email: "sana@example.org" }, token: "tok", isGuest: false } } },
    "../../guest/GuestGate": { useGuestGate: () => ({ requireAccount: () => true, isGuest: false }) },
    "@react-navigation/native": { useNavigation: () => nav, useRoute: () => route, usePreventRemove: () => {} },
    "expo-document-picker": { getDocumentAsync: async () => ({ canceled: true }) },
    "react-native-webview": { WebView: "WebView" },
    "../../services/templateService": { renderResumeHTML: () => "<html><head></head><body></body></html>" },
    "../../../services/templateService": { renderResumeHTML: () => "<html><head></head><body></body></html>" },
    "/app/src/api/resumeApi": { __esModule: true, default: resumeApi },
    "@react-native-async-storage/async-storage": { __esModule: true, default: storage },
    "../analytics/metaEvents": { metaEvents: { aiResumeCreated() {} } },
    "../../hooks/useFlag": { __esModule: true, default: (name) => ["resumeV2", "resumeCoach", "resumeCoachV4"].includes(name) },
  });
  const { default: ResumeProvider } = bload(path.join(H.SRC, "context/ResumeContext.js"));
  const { default: Builder } = bload(path.join(H.SRC, "screens/Resume/ResumeBuilder.js"));
  const open = async (params) => { route = { params }; nav.calls.length = 0; server.puts.length = 0; const mm = mount(React.createElement(ResumeProvider, null, React.createElement(Builder))); await H.tick(40); mm.rerender(); return mm; };
  const btn = (mm, text) => H.find(mm.tree, (n) => (n.type === "TouchableOpacity" || n.type === "Pressable") && (n.props.accessibilityLabel === text || H.textOf(n) === text || H.textOf(n).includes(text)));
  const tap = async (mm, text, ms = 40) => { const b = btn(mm, text); if (!b) throw new Error(`no button "${text}"`); b.props.onPress(); await H.tick(ms); mm.rerender(); };
  const heading = (mm) => H.findAll(mm.tree, (n) => n.type === "Text" && n.props?.accessibilityRole === "header").map(H.textOf).find((t) => !/resume builder/.test(t)) || "";
  const txt = (mm) => H.textOf(mm.tree);

  server.list = [{ _id: "r1", settings: { track: "fresher" }, personalInfo: { firstName: "Sana", lastName: "Khan", email: "s@example.org" }, professionalSummary: {}, education: [], workExperience: [], projects: [], certifications: [], skills: [], targetJobs: [{ jobTitle: "Marketing intern" }] }];
  let b = await open({ resumeId: "r1" });
  ok(heading(b) === "The job you want" && /step 1 of 10/.test(txt(b)), "a resume with no saved step opens at the role (step 1 of 10 on the fresher track)", heading(b));
  ok(H.find(b.tree, (n) => n.props?.testID === "role-input").props.value === "Marketing intern", "the role is prefilled from the older targetJobs");
  ok(H.find(b.tree, (n) => n.props?.testID === "step-guide-role") && /why it matters/.test(txt(b)), "every step says why it matters");
  // coach polish: the page bar is now one of the compact header's fixes (collapsed until tapped)
  ok(H.find(b.tree, (n) => n.props?.testID === "builder-compact") && !/your resume fills/.test(txt(b)), "the compact header: x% complete, section dots, the fixes collapsed");
  H.find(b.tree, (n) => n.props?.testID === "builder-compact-fixes").props.onPress();
  ok(/your resume fills \d+% of a page: aim for 70%\+/.test(txt(b)) && !/measuring/.test(txt(b)), "the page fill is a fix: 'your resume fills N% of a page: aim for 70%+' (the estimate until measured)", txt(b));
  ok(btn(b, "skip for now"), "the role can be skipped too");
  H.find(b.tree, (n) => n.props?.testID === "role-input").props.onChangeText("Data analyst"); await H.tick(2); b.rerender();
  await tap(b, "Continue", 60);
  ok(server.list[0].targetJob?.jobTitle === "Data analyst" && server.list[0].targetJobs[0].jobTitle === "Marketing intern", "continue saves the role to targetJob.jobTitle (the older field is left as it was)");
  ok(heading(b) === "Personal Info", "→ personal", heading(b));
  await H.tick(900); b.rerender();
  ok(server.list[0].settings?.lastStep === "personal" && server.list[0].settings.track === "fresher", "the step is saved (settings.lastStep), the other settings kept");
  const seen = [heading(b)];
  for (let i = 0; i < 9 && heading(b) !== "Review"; i++) {
    ok(btn(b, "skip for now"), `"${heading(b)}" can be skipped`);
    await tap(b, "skip for now", 50);
    seen.push(heading(b));
  }
  ok(seen.join(" > ") === "Personal Info > Education > Experience > Leadership & activities > Volunteering > Projects > Skills > Summary & goal > Review", "the fresher path ends at Review", seen.join(" > "));
  ok(!btn(b, "skip for now"), "Review is the end (no skip)");
  const verdict = H.textOf(H.find(b.tree, (n) => n.props?.testID === "recruiter-verdict"));
  ok(/^likely rejected for Data analyst$/.test(verdict) && H.findAll(b.tree, (n) => /^recruiter-reason-\d$/.test(n.props?.testID || "")).length === 3, "Review: the recruiter check for the role with 3 reasons", verdict);
  ok(["contact", "summary", "experience", "projects", "education", "skills", "page", "ats"].every((k) => H.find(b.tree, (n) => n.props?.testID === `part-${k}`)) && H.find(b.tree, (n) => n.props?.testID === "top-fix-0"), "Review: the breakdown with the top fixes first");
  ok(H.find(b.tree, (n) => n.props?.testID === "live-preview"), "Review: the live A4 preview");
  await tap(b, "add Awards", 50);
  ok(/Awards/.test(heading(b)) && /extra section/.test(txt(b)), "an extra section opens from Review", heading(b));
  await tap(b, "Continue", 50);
  ok(heading(b) === "Review", "…and continue goes back to Review");
  await tap(b, "download PDF", 50);
  ok(nav.calls.some((c) => c[1] === "ResumeView" && c[2]?.resumeId === "r1" && c[2]?.autoDownload === true), "download PDF opens the preview and downloads");
  b.unmount();

  server.list[0].settings = { track: "fresher", lastStep: "skills" };
  b = await open({ resumeId: "r1" });
  ok(heading(b) === "Skills", "a saved resume opens where the student left off", heading(b));
  ok(H.find(b.tree, (n) => n.props?.testID === "skill-chips"), "the skills step has the skill chips");
  b.unmount();
  server.list[0].settings = { track: "fresher", lastStep: "projects" };
  b = await open({ resumeId: "r1" });
  ok(heading(b) === "Projects" && H.find(b.tree, (n) => n.props?.testID === "assist-bullets-projects"), "projects: 'Improve with AI'", heading(b));
  ok(!H.find(b.tree, (n) => /^ai enhance/.test(n.props?.accessibilityLabel || "") || (n.type === "Text" && H.textOf(n) === "ai enhance")), "the old 'ai enhance' is hidden in the new flow");
  ok(/\{!hideOldAi && \(/.test(H.read("app/src/screens/Resume/steps/Step3Experience.js")) && /hideOldAi: v4, addHandlers, aiWork/.test(H.read("app/src/screens/Resume/ResumeBuilder.js")), "…experience too; with resumeCoachV4 off it stays");
  b.unmount();
  b = await open({ resumeId: "r1", stepKey: "summary" });
  ok(heading(b) === "Summary & goal" && H.find(b.tree, (n) => n.props?.testID === "assist-summary"), "a fix link (stepKey) still opens its step; the summary has 'Write it with AI'", heading(b));
  b.unmount();

  done();
})().catch((e) => { console.error("CRASH", e); process.exit(1); });
