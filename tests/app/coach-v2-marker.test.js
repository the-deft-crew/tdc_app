// feat/coach-v2-marker: the app says it can show coach chat v2 (X-Resume-Client: … coach-chat-v2), so the server gives
// it the coach agent / v2 and the resume-standard answers (server utils/coachV2Client.js; older apps keep the old coach)
//   1. the header value (api/resumeClient.js): one copy, coach-chat-v2 in it
//   2. api.js sends it on every /resume call AND on GET /app/flags/me (only there), never twice, never overwriting a
//      call's own value
//   3. api/appFlags.js sends it itself on GET /app/flags/me
//   4. resume/standard.js: a 422 RESUME_STANDARD → the refused line (read back from what the save sent), the student's
//      language (roman_ur / ur / sd from the line, else the remembered voice language), the 15-skill line
//   (the builder on screen: tests/app/resume-builder.test.js "422 RESUME_STANDARD")
//   node tests/app/coach-v2-marker.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

(async () => {
  console.log("── 1. the header value");
  const C = H.loader({})(path.join(H.SRC, "api/resumeClient.js"));
  ok(C.RESUME_CLIENT === "coach-v3, coach-v4, coach-sort, coach-chat-v2" && C.RESUME_CLIENT_HEADER === "X-Resume-Client", "X-Resume-Client: coach-v3, coach-v4, coach-sort, coach-chat-v2", C.RESUME_CLIENT);
  ok(["/resume", "resume/r1", "/resume/ai/agent/r1", "/resume/r1?x=1", "/app/flags/me", "app/flags/me", "/app/flags/me?t=1"].every(C.sendsResumeClient), "sent on /resume… and /app/flags/me");
  ok(!["/app/flags", "/app/flags/meta", "/resumes-public", "/engagement/me", "/notification/resume", "", null].some(C.sendsResumeClient), "…and nowhere else (not /app/flags, /resumes-public, other routes)");
  const strength = H.read("app/src/resume/strength.js");
  ok(/import \{ RESUME_CLIENT \} from "\.\.\/api\/resumeClient"/.test(strength) && !/RESUME_CLIENT = "/.test(strength), "resume/strength.js uses the same copy (V3_CLIENT_HEADERS)");

  console.log("── 2. api.js: every /resume call and GET /app/flags/me");
  const store = new Map();
  const AsyncStorage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, v); }, removeItem: async (k) => { store.delete(k); }, multiRemove: async () => {} };
  const { rn } = H.makeRN();
  const load = H.loader({
    "react-native": rn,
    "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
    "expo-constants": { __esModule: true, default: { expoConfig: {} } },
    "../engagement/engagementBus": { engagementBus: { emit() {}, on() {} }, ENGAGEMENT_EVENTS: {} },
  });
  const quiet = console.log; console.log = () => {};
  const mod = load(path.join(H.SRC, "api/api.js"));
  console.log = quiet;
  const api = mod.default;
  store.set("token", "tok");
  const sent = [];
  api.defaults.adapter = async (config) => { sent.push({ url: config.url, method: config.method, h: config.headers["X-Resume-Client"] }); return { status: 200, statusText: "OK", data: { success: true, data: {} }, headers: {}, config }; };
  await api.get("/resume");
  await api.put("/resume/r1", { skills: [] });
  await api.post("/resume/ai/agent/r1", { text: "hi" });
  await api.get("/app/flags/me");
  await api.get("/app/flags");
  await api.get("/engagement/me");
  await api.post("/resume/ai/assist/bullets", {}, { headers: { "X-Resume-Client": "coach-v3" } });
  const hdr = (u, m) => sent.find((s) => s.url === u && (!m || s.method === m))?.h;
  ok(hdr("/resume") === C.RESUME_CLIENT && hdr("/resume/r1", "put") === C.RESUME_CLIENT && hdr("/resume/ai/agent/r1") === C.RESUME_CLIENT, "resume calls (list, builder save, coach agent): coach-chat-v2 sent", JSON.stringify(sent.slice(0, 3)));
  ok(hdr("/app/flags/me") === C.RESUME_CLIENT, "GET /app/flags/me: coach-chat-v2 sent (the server reports coachAgent / coachChatV2 only then)", JSON.stringify(sent[3]));
  ok(!hdr("/app/flags") && !hdr("/engagement/me"), "the public flags and other routes: no X-Resume-Client");
  ok(hdr("/resume/ai/assist/bullets") === "coach-v3", "a call's own value is kept (never overwritten)");

  console.log("── 3. api/appFlags.js sends it itself");
  const gets = [];
  const fakeApi = { get: async (url, opts) => { gets.push({ url, opts }); return { data: { coachAgent: true, coachChatV2: true } }; } };
  const F = H.loader({ "@react-native-async-storage/async-storage": { __esModule: true, default: { getItem: async (k) => (k === "token" ? "tok" : null), setItem: async () => {}, removeItem: async () => {} } }, "./api": { __esModule: true, default: fakeApi } })(path.join(H.SRC, "api/appFlags.js"));
  F._test.reset();
  const v2 = await F.flagOn("coachChatV2");
  const g = gets.find((x) => x.url === "/app/flags/me");
  ok(g && g.opts?.headers?.["X-Resume-Client"] === C.RESUME_CLIENT && g.opts.timeout > 0, "GET /app/flags/me with X-Resume-Client: … coach-chat-v2 (and its timeout)", JSON.stringify(g && g.opts));
  ok(v2 === true, "…and the answer is read as before");

  console.log("── 4. resume/standard.js");
  const S = H.loader({ "../api/api": { __esModule: true, default: {} } })(path.join(H.SRC, "resume/standard.js"));
  const A = H.loader({ "../api/api": { __esModule: true, default: {} } })(path.join(H.SRC, "resume/agent.js"));
  const refusal = (errors, sentBody, extra = {}) => Object.assign(new Error("Request failed with status code 422"), { config: { data: JSON.stringify(sentBody) }, response: { status: 422, data: { success: false, code: "RESUME_STANDARD", message: "part of this change doesn't meet the resume standard", errors, ...extra } } });
  ok(S.isStandardError(refusal([], {})) && !S.isStandardError({ response: { status: 422, data: { code: "NOT_ENGLISH" } } }) && !S.isStandardError({ response: { status: 500 } }) && !S.isStandardError(null), "isStandardError: 422 RESUME_STANDARD only");
  const work = [{ _id: "w1", company: "Old Co", position: "Intern", description: "Kept the books\nMade reports" }, { company: "Hire Co", position: "Intern", description: "lol did stuff\nMade a sales report for 40 shops" }];
  let l = S.refusedLine(refusal([{ rule: "slang", field: "workExperience", index: 0, entryId: "srv9" }], { workExperience: work }));
  ok(l && l.text === "lol did stuff" && l.isNew === true && l.field === "workExperience" && l.index === 0, "a new entry (the server's id is not on the phone yet): its line 1", JSON.stringify(l));
  l = S.refusedLine(refusal([{ rule: "slang", field: "workExperience", index: 1, entryId: "w1" }], { workExperience: work }));
  ok(l && l.text === "Made reports" && l.isNew === false, "an entry already saved (by its id): the line the server names", JSON.stringify(l));
  l = S.refusedLine(refusal([{ rule: "emoji_only", field: "skills", index: 2 }], { skills: [{ name: "Excel" }, { name: "Canva" }, { name: "lol skills" }] }));
  ok(l && l.text === "lol skills", "a skill: by its index", JSON.stringify(l));
  l = S.refusedLine(refusal([{ rule: "first_person", field: "professionalSummary" }], { professionalSummary: { summary: "I am good at sales" } }));
  ok(l && l.text === "I am good at sales" && l.index === null, "the summary", JSON.stringify(l));
  ok(S.refusedLine(refusal([], { skills: [] })) === null && S.refusedLine(refusal([{ rule: "x", field: "skills", index: 0 }], null)).text === "", "nothing named, or nothing sent: no line (the message still shows)");
  ok(S.langOfText("mai ne dukaan pe kaam kiya aur bohat seekha") === "roman_ur" && S.langOfText("میں نے دکان پر کام کیا") === "ur" && S.langOfText("مون ڪم ڪيو") === "sd" && S.langOfText("Made reports") === "en" && S.langOfText("Made reports", "sd") === "sd" && S.langOfText("", "xx") === "en", "language: Roman Urdu / Urdu / Sindhi from the line, else the remembered voice language, else English");
  let n = S.standardNotice(refusal([{ rule: "slang", field: "workExperience", index: 0 }], { workExperience: [{ company: "Hire Co", description: "mai ne dukaan pe kaam kiya aur bohat seekha" }] }), "en");
  ok(n && n.lang === "roman_ur" && n.text === A.STANDARD_LINE.roman_ur && n.title === "abhi save nahi hua" && n.kept === "jo likha tha woh yahin hai." && n.line.text === "mai ne dukaan pe kaam kiya aur bohat seekha", "Roman Urdu line → the coach chat's own Roman Urdu line (same style)", JSON.stringify(n));
  n = S.standardNotice(refusal([{ rule: "slang", field: "projects", index: 0 }], { projects: [{ name: "x", bullets: ["lol"] }] }), "ur");
  ok(n.lang === "ur" && n.text === A.STANDARD_LINE.ur && n.title === S.STANDARD_TITLE.ur, "an English line from a student whose voice language is Urdu: Urdu");
  n = S.standardNotice(refusal([{ rule: "too_many_skills", field: "skills", detail: "16/15" }], { skills: [] }, { suggestion: { action: "replace_weakest", remove: "Empathy" } }), "en");
  ok(n.text === S.STANDARD_CAP.en && /15 skills/.test(n.text), "the 16th skill: the 15-skill line", n.text);
  ok(["en", "roman_ur", "ur", "sd"].every((k) => S.STANDARD_TITLE[k] && S.STANDARD_KEPT[k] && S.STANDARD_CAP[k] && A.STANDARD_LINE[k]), "every line in all four languages");
  ok(S.standardNotice(new Error("Network Error"), "en") === null, "any other failure: no notice (the old messages stay)");

  console.log("── 5. wiring (source)");
  const builder = H.read("app/src/screens/Resume/ResumeBuilder.js");
  const useAction = H.read("app/src/hooks/useAction.js");
  ok(/standardNotice\(err, voiceLangRef\.current\)/.test(builder) && /err\.shown = true/.test(builder) && /<StandardNotice notice=\{refused \|\| \(showStored \? storedNotice : null\)\}/.test(builder), "the builder's one save path turns a refusal into the notice");
  ok(/if \(err\?\.shown\) \{/.test(useAction) && /if \(!err\?\.shown\) Alert\.alert\('Not saved yet'/.test(builder), "…and no second, generic alert (useAction, moving between steps)");
  const files = ["app/src/api/resumeClient.js", "app/src/resume/standard.js", "app/src/screens/Resume/steps/StandardNotice.js"].map((f) => H.read(f)).join("\n");
  const imports = [...files.matchAll(/from "([^"]+)"/g)].map((x) => x[1]).filter((x) => !x.startsWith("."));
  ok(imports.every((x) => ["react", "react-native", "@expo/vector-icons"].includes(x)), "JS only: the new files use react, react-native and @expo/vector-icons only", imports.join(","));

  done();
})().catch((e) => { console.error("CRASH", e); process.exit(1); });
