// Coach polish (22 Dec): the app side of the real-resume fixes (server: tests/resume-coach-polish).
//   - the shared files are the server's byte for byte (entryMatch, resumeRender, resumeScoreV4, resumeRules)
//   - CompactProgress: "x% complete", one dot per section (done / needs fix / missing), "n fixes" collapsed; open, one
//     line per fix with "fix" (none for a plain flag); a fix that is gone ticks off, then the list closes
//   - ProfessionalCard: the AI's lines in the chat's editable card (keep / edit / try again); keep saves bullets + the
//     description copy and clears "needs fix"; [X] is pointed out; the AI down: a friendly line, nothing saved
//   - useFixRunner: merge and capitals in one tap (POST /tidy), "make professional" opens the card, the rest go on
//   - the builder: the same entry twice asks update / keep both / cancel; names typed in small letters get capitals;
//     CGPA sits behind a small optional link; the guide no longer asks for it
//   node tests/app/resume-coach-polish.test.js
const fs = require("fs");
const path = require("path");
const H = require("./harness");
const { SERVER } = require("../paths");
const { ok, done } = H.counter();
global.__DEV__ = false;

(async () => {
  console.log("── shared files");
  for (const f of ["entryMatch.js", "resumeRender.js", "resumeScoreV4.js", "resumeRules.js"]) {
    const a = fs.readFileSync(path.join(SERVER, "utils", f));
    const b = fs.readFileSync(path.join(H.SRC, "utils", f));
    ok(a.equals(b), `app/src/utils/${f} is the server's byte for byte`);
  }
  const M = require(path.join(H.SRC, "utils", "entryMatch.js"));
  const items = [{ _id: "a", name: "Legalsahulat", description: "AI legal help for Pakistan" }];
  const twin = M.findMatch("projects", items, { name: "Legal Sahulat", description: "Built the chat in React" });
  ok(twin && twin._id === "a", "the builder's check: \"Legal Sahulat\" is the \"Legalsahulat\" already there");
  const merged = M.mergeInto("projects", items[0], { name: "Legal Sahulat", bullets: ["Built the chat in React", "AI legal help for Pakistan"] });
  ok(merged.name === "Legalsahulat" && merged.bullets.length === 2 && merged.bullets.includes("Built the chat in React"), "update merges: every line kept once (exact repeats removed)", JSON.stringify(merged));

  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN();
  const api = { entry: [], tidy: [], entryAnswer: null, entryFails: false };
  const load = H.loader({
    react: React, "react-native": rn,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "../../../resume/strength": {
      assistEntry: async (...a) => { api.entry.push(a); if (api.entryFails) throw Object.assign(new Error("AI_UNAVAILABLE"), { response: { status: 503 } }); return api.entryAnswer; },
      tidyResume: async (id, body) => { api.tidy.push([id, body]); return { resume: { _id: id, projects: [] }, done: body.action, v4: { score: 80, label: "strong", fixes: [] } }; },
    },
  });

  console.log("── CompactProgress");
  const CP = load(path.join(H.SRC, "screens/Resume/coach/CompactProgress.js"));
  const parts = [
    { key: "contact", got: 8, points: 8, ok: true }, { key: "summary", got: 0, points: 10, ok: false },
    { key: "experience", got: 15, points: 22, ok: true }, { key: "projects", got: 12, points: 15, ok: true },
    { key: "education", got: 12, points: 12, ok: true }, { key: "skills", got: 8, points: 10, ok: true },
    { key: "page", got: 10, points: 13, ok: true }, { key: "ats", got: 10, points: 10, ok: true },
  ];
  const FIXES = [
    { text: "Legalsahulat appears twice → merge", part: "duplicate", stepKey: "projects", merge: { field: "projects", ids: ["a", "b"] } },
    { text: "add start date for tdc Company", part: "start_date", stepKey: "experience", entryId: "w1", field: "workExperience" },
    { text: "a plain flag with nothing to open" },
  ];
  const fixed = [];
  let report = { score: 74, label: "strong", parts, fixes: FIXES };
  const el = () => React.createElement(CP.default, { report, onFix: (f) => fixed.push(f), testID: "cp" });
  const m = mount(el());
  const id = (t) => H.find(m.tree, (n) => n.props?.testID === t);
  const txt = () => H.textOf(m.tree);
  ok(/74% complete/.test(txt()) && /strong/.test(txt()), "'74% complete · strong'", txt());
  const dots = CP.sectionsOf(report);
  ok(dots.find((d) => d.key === "summary").state === "missing" && dots.find((d) => d.key === "projects").state === "fix" && dots.find((d) => d.key === "education").state === "done", "dots: summary missing, projects needs fix (a duplicate), education done", JSON.stringify(dots));
  ok(id("cp-dot-projects").props.accessibilityLabel === "projects: needs fix" && !id("cp-dot-page"), "one small dot per section (page and ATS come as fixes)");
  ok(/3 fixes/.test(H.textOf(id("cp-fixes"))) && !id("cp-list") && !/appears twice/.test(txt()), "'3 fixes' collapsed: no long text");
  id("cp-fixes").props.onPress(); m.rerender();
  ok(id("cp-list") && FIXES.every((f) => H.textOf(id("cp-list")).includes(f.text)), "open: each fix on one line");
  ok(id("cp-fix-0") && id("cp-fix-1") && !id("cp-fix-2"), "'fix' on each fix with something to do; none on a plain flag");
  id("cp-fix-0").props.onPress();
  ok(fixed[0] && fixed[0].merge && fixed[0].merge.ids.join() === "a,b", "'fix' hands the fix (with its merge) to the screen");
  report = { score: 80, label: "strong", parts, fixes: FIXES.slice(1) };
  m.rerender(el());
  await H.tick(5); m.rerender(el());
  ok(id("cp-ticked") && /appears twice/.test(H.textOf(id("cp-ticked"))) && /2 fixes/.test(H.textOf(id("cp-fixes"))) && /80% complete/.test(txt()), "fixed: it ticks off (✓), the count and the score change quietly");
  ok(!/dropped|lower|went down|careful/i.test(txt()), "no message about the score changing");
  await H.tick(1300); m.rerender(el());
  ok(!id("cp-list") && !id("cp-ticked"), "…then the list closes");
  const bare = mount(React.createElement(CP.default, { report, bare: true, testID: "vb" }));
  ok(!/complete/.test(H.textOf(bare.tree)) && /2 fixes/.test(H.textOf(bare.tree)), "bare (the resume view): only the fixes row");
  const none = mount(React.createElement(CP.default, { report: { ...report, fixes: [] }, bare: true, testID: "vn" }));
  ok(!H.textOf(none.tree), "bare with no fixes: nothing");

  console.log("── ProfessionalCard");
  const PC = load(path.join(H.SRC, "screens/Resume/coach/ProfessionalCard.js"));
  const resume = { _id: "r1", targetRole: "MERN Stack Developer", projects: [{ _id: "p1", name: "Raftar", description: "ride app", technologies: ["React Native"], needsFix: true }] };
  const saves = [];
  const updateResume = async (rid, fn) => { const ch = fn(resume); saves.push([rid, ch]); return ch; };
  api.entryAnswer = { lines: ["Built a ride-booking app in React Native", "Cut booking time by [X]%"], placeholders: 1, field: "projects", entryId: "p1" };
  let closed = 0;
  const pc = mount(React.createElement(PC.default, { target: { field: "projects", entryId: "p1" }, resume, resumeId: "r1", updateResume, onClose: () => { closed++; } }));
  await H.tick(20); pc.rerender();
  const pid = (t) => H.find(pc.tree, (n) => n.props?.testID === t);
  ok(api.entry[0] && api.entry[0].join("|") === "r1|projects|p1|MERN Stack Developer", "asks the server for this entry (and the target role)", JSON.stringify(api.entry[0]));
  ok(pid("coach-bullet-preview") && /Built a ride-booking app/.test(H.textOf(pid("coach-bullet-preview"))) && /ride app/.test(H.textOf(pid("coach-bullet-preview"))), "the lines in the chat's editable card, the student's words above");
  ok(pid("coach-bullet-keep") && pid("coach-bullet-edit") && pid("coach-bullet-retry") && !saves.length, "keep / edit / try again; nothing saved yet");
  ok(pid("professional-card-x"), "[X] is pointed out: replace it with the real number");
  pid("coach-bullet-edit").props.onPress(); pc.rerender();
  pid("coach-bullet-edit-input").props.onChangeText("Built a ride-booking app in React Native\nTested it with 20 riders");
  pc.rerender();
  pid("coach-bullet-keep-edited").props.onPress();
  await H.tick(10);
  const saved = saves[0] && saves[0][1].projects[0];
  ok(saved && JSON.stringify(saved.bullets) === JSON.stringify(["Built a ride-booking app in React Native", "Tested it with 20 riders"]) && saved.description === saved.bullets.join("\n") && saved.needsFix === false, "edit then keep: the bullets, the description copy for older apps, 'needs fix' cleared", JSON.stringify(saved));
  ok(closed === 1, "…and the card closes");
  api.entryFails = true;
  const pc2 = mount(React.createElement(PC.default, { target: { field: "projects", entryId: "p1" }, resume, resumeId: "r1", updateResume, onClose: () => {} }));
  await H.tick(20); pc2.rerender();
  ok(/can't rewrite this right now\. your words are saved/.test(H.textOf(pc2.tree)) && !H.find(pc2.tree, (n) => n.props?.testID === "coach-bullet-keep") && saves.length === 1, "the AI down: a friendly line, nothing changed");
  api.entryFails = false;

  console.log("── useFixRunner");
  let runner = null;
  const replaced = [];
  const others = [];
  const W = () => { runner = PC.useFixRunner({ resumeId: "r1", resume, replaceResume: (r) => replaced.push(r), updateResume, onOther: (f) => others.push(f) }); return React.createElement("View", null, runner.card); };
  const w = mount(React.createElement(W));
  await runner.run(FIXES[0]);
  ok(api.tidy[0] && api.tidy[0][0] === "r1" && JSON.stringify(api.tidy[0][1]) === JSON.stringify({ action: "merge", field: "projects", ids: ["a", "b"] }) && replaced.length === 1, "merge: one tap (POST /tidy), the server's resume replaces the app's");
  await runner.run({ text: "write \"tdc company\" with capitals", tidy: "case" });
  ok(JSON.stringify(api.tidy[1][1]) === JSON.stringify({ action: "case" }), "capitals: one tap");
  runner.run({ text: "Raftar has one line: make it professional", professional: { field: "projects", entryId: "p1" } });
  w.rerender(); await H.tick(20); w.rerender();
  ok(H.find(w.tree, (n) => n.props?.testID === "professional-card"), "make it professional: the card opens");
  runner.run(FIXES[1]);
  ok(others[0] === FIXES[1], "a start date: the screen opens that entry");

  console.log("── builder and guide (source)");
  const b = H.read("app/src/screens/Resume/ResumeBuilder.js");
  ok(/const twin = editing \? null : findMatch\(field, current, item\);/.test(b) && /you already added \$\{title\}/.test(b) && /'update it with this new detail\?'/.test(b) && /text: 'keep both'/.test(b) && /text: 'update'/.test(b) && /text: 'cancel'/.test(b), "builder: the same entry twice asks 'you already added X. update it with this new detail?' update / keep both / cancel");
  ok(/else if \(j >= 0\) list\[j\] = mergeInto\(field, list\[j\], item\);/.test(b) && /if \(choice === 'cancel'\) return false;/.test(b), "…update merges into the one already there; cancel adds nothing");
  ok(/out\[k\] = properCase\(out\[k\]\)/.test(b) && /out\.bullets = out\.description\.split/.test(b) && /out\.needsFix = false/.test(b), "…names in small letters get capitals; a project's lines are its bullets; an edit clears 'needs fix'");
  ok(/<CompactProgress report=\{v4Report\}/.test(b) && !/<PageFillBar/.test(b) && /\{!v4 && <ResumeStrength/.test(b), "builder (v4): the compact header instead of the page bar and the strength card");
  const s2 = H.read("app/src/screens/Resume/steps/Step2Education.js");
  ok(/add CGPA \(optional, only if 3\.0\+ or strong\)/.test(s2) && /showGpa \|\| String\(eduGpa \|\| ''\)\.trim\(\)/.test(s2), "education: CGPA behind a small optional link (shown when one is already there)");
  ok(!/CGPA/.test(H.read("app/src/resume/resumeV4.js").match(/education: \{[^\n]*/)[0].replace(/CGPA is optional/, "")), "the education guide doesn't ask for a CGPA");
  const chat = H.read("app/src/screens/Resume/ResumeCoachChat.js");
  ok(/<CompactProgress report=\{compact\}/.test(chat) && /onFix=\{fixer\.run\}/.test(chat) && /"edit with coach" : "build by chatting"/.test(chat), "chat (v4): the compact header with the one-tap fixes; 'edit with coach' once the resume has entries");
  const view = H.read("app/src/screens/Resume/ViewResume.js");
  ok(view.includes('testID="view-recruiter-check"') && view.includes("v4.check.verdict, v4.check.reasons && v4.check.reasons[0]") && view.includes("verdictTone(v4.check.verdictKey)"), "resume view: the recruiter check (verdict + the top reason) as one small line under the score");
  ok(/<RecruiterCheck/.test(H.read("app/src/screens/Resume/v4/ReviewStep.js")), "Review: the full recruiter check is still there");
  done();
})().catch((e) => { console.error("CRASH", e); process.exit(1); });
