// Coach fix (22 Dec): each answer goes to the right section, and nothing in the chat or the preview can break it.
//   coach/EntryCard: renders with no title, no lines, numbers or objects where text was expected; the saved card has
//     edit / move / delete ("undo" once the coach moved it itself); the confirm card has save / edit / move; old cards
//     for a moved or deleted entry show no buttons
//   coach/ChatErrorBoundary: "something went wrong. your data is safe." + try again; Sentry gets the error's name and
//     the screen only (no resume text)
//   coach/MoveEntry: the builder's "move to another section" (not on guest resumes or unsaved entries); the server's
//     copy of the resume replaces the builder's
//   v4 SkillChips: grouped (Technical / Tools / Soft skills), multi-select + "add selected", "more", a "why" per chip,
//     never [object Object], 10+ options from the server
//   the wiring: the header says coach-sort; the chat, the preview and the review step sit inside the boundary; the old
//     summary / skills AI buttons are hidden in the v4 flow (kept when it is off); every builder section has move
//   utils/sectionCheck.js: byte-identical to the server's
//   node tests/app/resume-coach-sort.test.js
const path = require("path");
const fs = require("fs");
const H = require("./harness");
const { SERVER } = require("../paths");
const { ok, done } = H.counter();
global.__DEV__ = false;

(async () => {
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN();
  const calls = [];
  let moveMode = "ok";
  const sentry = [];
  const api = { __esModule: true, default: {
    get: async () => ({ data: { data: null } }),
    post: async (url, body, cfg) => {
      calls.push({ url, body, headers: (cfg && cfg.headers) || {} });
      if (/\/resume\/ai\/move\//.test(url)) {
        if (moveMode === "down") { const e = new Error("500"); e.response = { status: 500, data: {} }; throw e; }
        return { data: { data: { resume: { _id: "r1", projects: [{ _id: "p1", name: "Shopify store" }], certifications: [] }, moved: { field: "projects", entryId: "p1" }, v4: { score: 40 } } } };
      }
      if (/assist\/skills/.test(url)) return { data: { data: {
        suggestions: ["HTML", "CSS", "JavaScript", "React", "Git", "Responsive Design", "Figma", "GitHub", "Teamwork", "Communication", "Debugging", "REST APIs"],
        items: [
          { name: "HTML", group: "technical", why: "web development roles ask for it" }, { name: "CSS", group: "technical", why: "used in Portfolio site" },
          { name: "JavaScript", group: "technical", why: "web development roles ask for it" }, { name: "React", group: "technical", why: "" },
          { name: "Git", group: "tools", why: "web development roles ask for it" }, { name: "Responsive Design", group: "technical" },
          { name: "Figma", group: "tools" }, { name: "GitHub", group: "tools" }, { name: "Teamwork", group: "soft" },
          { name: "Communication", group: "soft" }, { name: "Debugging", group: "technical" }, { name: { name: "REST APIs" }, group: "technical" },
        ], ai: true, more: true } } };
      return { data: { data: null } };
    },
  } };
  const base = {
    react: React, "react-native": rn, "@expo/vector-icons": { Ionicons: "Icon" }, "../api/api": api, "react-native-webview": { WebView: "WebView" },
    "../../../monitoring/sentry": { reportError: (e, ctx) => sentry.push({ e, ctx }) },
  };
  const load = H.loader(base);
  const byId = (m, id) => H.find(m.tree, (n) => n.props?.testID === id);
  const label = (m, l) => H.byLabel(m.tree, l);

  console.log("── EntryCard: safe with any data");
  const EC = load(path.join(H.SRC, "screens/Resume/coach/EntryCard.js"));
  const EntryCard = EC.default;
  ok(EC.textOf({ a: 1 }) === "" && EC.textOf(null) === "" && EC.textOf(5) === "5" && EC.textOf("x".repeat(500), 10).length === 10, "textOf: objects and null → nothing, numbers → text, long text cut");
  ok(EC.linesOf({ lines: ["a", { b: 1 }, 3, " "] }).join("|") === "a|3" && EC.linesOf({}).length === 0 && EC.linesOf(null).length === 0, "linesOf: only text lines");
  const odd = [
    {}, { field: "projects" }, { field: "projects", title: { x: 1 }, lines: "not a list" }, { field: "projects", title: 42, lines: [null, { a: 1 }, "built it"] },
    { field: "nope", entryId: "e1" }, { confirm: true }, { confirm: true, field: "projects", text: { t: 1 } }, null,
  ];
  let crashed = 0;
  for (const card of odd) {
    try { const m = mount(React.createElement(EntryCard, { card, live: true, onEdit() {}, onMove() {}, onDelete() {}, onConfirm() {} })); const t = H.textOf(m.tree); if (/\[object Object\]|undefined|NaN/.test(t)) crashed++; m.unmount(); } catch (e) { crashed++; console.error(e); }
  }
  ok(crashed === 0, "8 cards with missing or wrong fields: each renders, never [object Object] / undefined");
  const moves = []; const dels = []; const edits = [];
  let m = mount(React.createElement(EntryCard, { card: { field: "projects", entryId: "p1", title: "Shopify store for my cousin", lines: ["Built the store with Shopify"], moved: true, note: "saved in projects, not certificates" }, live: true, onEdit: (c) => edits.push(c), onMove: (c, to) => moves.push(to), onDelete: (c) => dels.push(c) }));
  let t = H.textOf(m.tree);
  ok(/added to projects ✓/.test(t) && /Shopify store for my cousin/.test(t) && /saved in projects, not certificates/.test(t), "saved card: the section, the title, the note", t);
  ok(/undo/.test(t) && /edit/.test(t) && /move/.test(t), "a card the coach moved: edit / move / undo", t);
  m.unmount();
  m = mount(React.createElement(EntryCard, { card: { field: "certifications", entryId: "c1", title: "Google Data Analytics" }, live: true, onEdit() {}, onMove() {}, onDelete() {} }));
  t = H.textOf(m.tree);
  ok(/added to certificates ✓/.test(t) && /delete/.test(t) && !/undo/.test(t), "a plain saved card: edit / move / delete", t);
  m.unmount();
  m = mount(React.createElement(EntryCard, { card: { field: "projects", entryId: "p1", title: "Old card" }, live: false, onEdit() {}, onMove() {}, onDelete() {} }));
  t = H.textOf(m.tree);
  ok(!/delete|undo/.test(t), "a card whose entry is gone (moved / deleted): no buttons", t);
  m.unmount();
  const choices = [];
  m = mount(React.createElement(EntryCard, { card: { confirm: true, section: "projects", title: "Shopify store", text: "maine ek shopify store banaya cousin ke liye" }, live: true, onConfirm: (c) => choices.push(c) }));
  t = H.textOf(m.tree);
  ok(/here's what i'll add to projects/.test(t) && /Shopify store/.test(t) && /save/.test(t) && /edit/.test(t) && /move|not/.test(t), "confirm card: here's what i'll add to projects, the title, save / edit / move", t);
  m.unmount();
  ok(EC.movable({ field: "projects", entryId: "p1" }) && !EC.movable({ field: "projects" }) && !EC.movable({ field: "skills", entryId: "s" }) && !EC.movable(null), "movable: a saved entry in a section that can move");

  console.log("── ChatErrorBoundary");
  const CB = load(path.join(H.SRC, "screens/Resume/coach/ChatErrorBoundary.js"));
  function Boom() { throw new TypeError("Cannot read properties of undefined (reading 'title') — Ayesha Khan, Shopify store"); }
  const eb = new CB.default({ screen: "chat", children: React.createElement(Boom) });
  eb.setState = (p) => { eb.state = { ...eb.state, ...(typeof p === "function" ? p(eb.state) : p) }; };
  const err = new TypeError("Cannot read properties of undefined (reading 'title') — Ayesha Khan");
  const st = CB.default.getDerivedStateFromError ? CB.default.getDerivedStateFromError(err) : { failed: true };
  eb.state = { ...eb.state, ...st };
  eb.componentDidCatch && eb.componentDidCatch(err, { componentStack: "in Boom" });
  m = mount(eb.render());
  t = H.textOf(m.tree);
  ok(/something went wrong\. your data is safe\./.test(t) && byId(m, "coach-error-retry"), "after an error: the friendly line and try again", t);
  m.unmount();
  ok(sentry.length === 1 && JSON.stringify(sentry[0]).indexOf("Ayesha") < 0 && JSON.stringify(sentry[0]).indexOf("title") < 0 && /TypeError/.test(JSON.stringify(sentry[0])) && /chat/.test(JSON.stringify(sentry[0])), "Sentry gets the error's name and the screen, no resume text", JSON.stringify(sentry[0]));
  let retried = 0;
  const eb2 = new CB.default({ screen: "preview", onRetry: () => retried++, children: "ok" });
  eb2.setState = (p) => { eb2.state = { ...eb2.state, ...(typeof p === "function" ? p(eb2.state) : p) }; };
  eb2.state = { ...eb2.state, ...st };
  eb2.retry();
  ok(retried === 1 && !Object.values(eb2.state).some((v) => v === true), "try again: clears the error and asks the screen to retry");
  const reps = [CB.safeReport(new RangeError("x"), "preview"), CB.safeReport(null, "chat"), CB.safeReport("text", undefined), CB.safeReport({ name: "Ayesha Khan <script>" }, "a b")];
  ok(reps[0].error.message === "RangeError on resume:preview" && reps[1].error.message === "Error on resume:chat" && reps[2].error.name === "Error" && reps[3].error.message === "Error on resume:ab", "safeReport never throws, whatever it gets; only a plain error name goes out", reps.map((r) => r.error.message).join(" | "));

  console.log("── MoveEntry (the builder)");
  const ME = load(path.join(H.SRC, "screens/Resume/coach/MoveEntry.js"));
  ok(!ME.canMove("guest_1", { _id: "x" }) && !ME.canMove("r1", {}) && !ME.canMove(null, { _id: "x" }) && ME.canMove("r1", { _id: "x" }), "move only on a saved resume's saved entry");
  ok(ME.targetsFor("workExperience").every(([k]) => k !== "experience") && ME.targetsFor("certifications").some(([k]) => k === "projects") && ME.targetsFor("certifications").length === 6, "the picker offers every other section");
  const movedTo = [];
  m = mount(React.createElement(ME.default, { resumeId: "r1", field: "certifications", item: { _id: "c1", name: "Shopify store" }, onMoved: (r) => movedTo.push(r) }));
  ok(label(m, "move Shopify store to another section"), "the move button, named for the entry");
  label(m, "move Shopify store to another section").props.onPress(); await H.tick(5); m.rerender();
  byId(m, "move-to-projects").props.onPress(); await H.tick(20); m.rerender();
  const mc = calls.find((c) => /\/resume\/ai\/move\/r1/.test(c.url));
  ok(mc && mc.body.field === "certifications" && mc.body.entryId === "c1" && mc.body.to === "projects", "moves through the API", JSON.stringify(mc && mc.body));
  ok(movedTo.length === 1 && movedTo[0].projects[0].name === "Shopify store", "the server's copy of the resume replaces the builder's");
  m.unmount();
  moveMode = "down";
  m = mount(React.createElement(ME.default, { resumeId: "r1", field: "projects", item: { _id: "p1", name: "X" }, onMoved: (r) => movedTo.push(r) }));
  label(m, "move X to another section").props.onPress(); await H.tick(5); m.rerender();
  byId(m, "move-to-experience").props.onPress(); await H.tick(20); m.rerender();
  ok(/not moved\. try again\./.test(H.textOf(m.tree)) && movedTo.length === 1, "server error: says so, nothing changes");
  m.unmount();
  m = mount(React.createElement(ME.default, { resumeId: "guest_9", field: "projects", item: { _id: "p1" } }));
  ok(!H.textOf(m.tree) && !H.find(m.tree, (n) => n.props?.accessibilityRole === "button"), "a guest resume: no move button");
  m.unmount();

  console.log("── SkillChips");
  const AS = load(path.join(H.SRC, "screens/Resume/v4/AssistSummary.js"));
  ok(AS.chipName("SQL") === "SQL" && AS.chipName({ name: "Excel" }) === "Excel" && AS.chipName({ skill: "Git" }) === "Git" && AS.chipName({ a: 1 }) === "" && AS.chipName(null) === "" && AS.chipName(7) === "", "chipName: any shape → text or nothing");
  const many = []; const one = [];
  m = mount(React.createElement(AS.SkillChips, { resumeId: "r1", role: "Web developer", have: [{ name: "CSS" }], onAddMany: (names) => many.push(names), onAdd: (x) => one.push(x) }));
  await H.tick(20); m.rerender();
  t = H.textOf(m.tree);
  ok(!/\[object Object\]/.test(t), "never [object Object]", t);
  const chips = H.findAll(m.tree, (n) => /^skill-chip-/.test(n.props?.testID || ""));
  ok(chips.length >= 10 && new Set(chips.map((c) => c.props.testID.toLowerCase())).size === chips.length, `10+ chips, no duplicates (${chips.length})`);
  ok(!byId(m, "skill-chip-CSS"), "a skill the student has is not offered");
  ok(/technical/i.test(t) && /tools/i.test(t) && /soft skills/i.test(t), "grouped: Technical / Tools / Soft skills", t);
  ok(/web development roles ask for it/.test(t), "a tiny why per chip");
  ok(byId(m, "skill-chip-REST APIs"), "an object from the AI still shows as its name");
  ok(chips.every((c) => c.props.accessibilityRole === "checkbox"), "multi-select chips (checkboxes)");
  byId(m, "skill-chip-HTML").props.onPress(); m.rerender();
  byId(m, "skill-chip-Git").props.onPress(); m.rerender();
  const addBtn = H.find(m.tree, (n) => /add selected/.test(H.textOf(n)) && n.props?.onPress);
  ok(addBtn && /add selected \(2\)/.test(H.textOf(addBtn)), "add selected (2)");
  addBtn.props.onPress(); await H.tick(10); m.rerender();
  ok(many.length === 1 && many[0].join() === "HTML,Git", "add selected adds both at once", JSON.stringify(many));
  const moreBtn = H.find(m.tree, (n) => n.props?.onPress && /^more/.test(H.textOf(n).trim()));
  const nCalls = calls.filter((c) => /assist\/skills/.test(c.url)).length;
  if (moreBtn) { moreBtn.props.onPress(); await H.tick(20); m.rerender(); }
  const last = calls.filter((c) => /assist\/skills/.test(c.url)).pop();
  ok(moreBtn && calls.filter((c) => /assist\/skills/.test(c.url)).length === nCalls + 1 && Array.isArray(last.body.exclude) && last.body.exclude.includes("HTML"), "more: asks again without the ones already shown", JSON.stringify(last && last.body));
  m.unmount();

  console.log("── the wiring");
  const read = (f) => fs.readFileSync(path.join(H.SRC, f), "utf8");
  ok(read("utils/sectionCheck.js") === fs.readFileSync(path.join(SERVER, "utils/sectionCheck.js"), "utf8"), "utils/sectionCheck.js is byte-identical to the server's");
  for (const f of ["resumeScoreV4.js", "roleKits.js", "skillTaxonomy.js"]) ok(read("utils/" + f) === fs.readFileSync(path.join(SERVER, "utils/" + f), "utf8"), `utils/${f} is byte-identical to the server's`);
  ok(/RESUME_CLIENT = "coach-v3, coach-v4, coach-sort, coach-chat-v2"/.test(read("api/resumeClient.js")) && /config\.headers\[RESUME_CLIENT_HEADER\] = RESUME_CLIENT/.test(read("api/api.js")) && /from "\.\.\/api\/resumeClient"/.test(read("resume/strength.js")), "the app says coach-sort (it shows the confirm card)");
  ok(/\/resume\/ai\/chat\/\$\{resumeId\}\/move/.test(read("resume/strength.js")) && /\/resume\/ai\/move\/\$\{resumeId\}/.test(read("resume/strength.js")), "the chat and builder move APIs");
  const chat = read("screens/Resume/ResumeCoachChat.js");
  ok(/<ChatErrorBoundary screen="chat"/.test(chat) && /<EntryCard/.test(chat), "the chat sits inside the boundary and its cards are EntryCards");
  ok(/<ChatErrorBoundary screen="preview">\{viewer\}/.test(read("screens/Resume/ViewResume.js")) && /<ChatErrorBoundary screen="preview"><LivePreview/.test(read("screens/Resume/v4/ReviewStep.js")), "the previews sit inside the boundary");
  const b = read("screens/Resume/ResumeBuilder.js");
  ok(/renderStep6File\(\{ hideOldAi: assistOn,/.test(b) && /renderStep7File\(\{ hideOldAi: assistOn,/.test(b), "v4: the old summary / skills AI buttons are hidden");
  ok(/\{hideOldAi \? null : renderSummaryActions/.test(read("screens/Resume/steps/Step6Summary.js")) && /\{hideOldAi \? null : renderSkillActions/.test(read("screens/Resume/steps/Step7Skills.js")), "…and kept when v4 is off (hideOldAi defaults to false)");
  ok(/const renderMove = v4 \?/.test(b) && ["renderStep2File({ renderMove", "renderStep3File({ renderMove", "renderStep4File({ renderMove", "renderStep5File({ renderMove", 'kind="activities" renderMove={renderMove}', 'kind="volunteering" renderMove={renderMove}', "<AwardsStep renderMove={renderMove}"].every((x) => b.includes(x)), "every builder section has move (education, experience, projects, certificates, activities, volunteering, awards)");
  ok(["Step2Education", "Step3Experience", "Step4Projects", "Step5Certificates"].every((f) => /ctx\.renderMove \? ctx\.renderMove\(/.test(read(`screens/Resume/steps/${f}.js`))), "…next to edit and delete on each entry");

  done();
})().catch((e) => { console.error("CRASH", e); process.exit(1); });
