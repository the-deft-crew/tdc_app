// fix/coach-input: the resume is always English (server: services/resumeEnglishGuard.js, tests/resume-english).
//   the builder: a field typed in Urdu / Sindhi script shows "resume is in English, tap to translate" with a translate
//   button (the field then holds the English; AI down → the friendly line, the text is not taken as it is); English and
//   names ("Mehran University") show no note; every builder step's fields have it; the coach chat shows the friendly line
//   when the server refuses (NOT_ENGLISH); the shared renderer never prints another script; the score holds it.
//   node tests/app/resume-english.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();
global.__DEV__ = false;

const S = { posts: [], down: false, reply: null };
const api = {
  post: async (url, body) => {
    S.posts.push({ url, body });
    if (S.down) { const e = new Error("503"); e.response = { status: 503, data: { code: "NOT_ENGLISH", message: "please write this part in English or try again" } }; throw e; }
    return { data: { data: { text: S.reply } } };
  },
  get: async () => ({ data: { data: null } }),
};

function env() {
  const { React, mount } = H.makeReact();
  const { rn } = H.makeRN();
  const load = H.loader({
    react: React, "react-native": rn,
    "@expo/vector-icons": { Ionicons: "Icon" },
    "@react-native-async-storage/async-storage": { __esModule: true, default: { getItem: async () => null, setItem: async () => {} } },
    "../api/api": { __esModule: true, default: api },
  });
  return { React, mount, load };
}
const byId = (t, id) => H.find(t, (n) => n.props?.testID === id);

(async () => {
  console.log("── the builder field: Urdu / Sindhi typed → the note and translate");
  const { React, mount, load } = env();
  const EF = load(path.join(H.SRC, "screens/Resume/steps/EnglishField.js"));
  let value = "";
  const Host = () => {
    const [v, setV] = React.useState(value);
    value = v;
    return React.createElement(EF.default, { value: v, onChangeText: setV, accessibilityLabel: "project name" });
  };
  const m = mount(React.createElement(Host));
  const input = () => H.find(m.tree, (n) => n.type === "TextInput");
  ok(!!input() && !byId(m.tree, "english-note"), "an empty field: no note");
  input().props.onChangeText("Mehran University"); await H.tick(2); m.rerender();
  ok(!byId(m.tree, "english-note"), "English and names (Mehran University): no note");
  input().props.onChangeText("میں نے داخلہ دفتر کے لیے ویب سائٹ بنائی"); await H.tick(2); m.rerender();
  ok(/resume is in English, tap to translate/.test(H.textOf(byId(m.tree, "english-note"))) && !!byId(m.tree, "english-translate"), "Urdu typed: \"resume is in English, tap to translate\" + a translate button");
  S.reply = "Built a website for the admission office";
  byId(m.tree, "english-translate").props.onPress(); await H.tick(20); m.rerender();
  ok(S.posts.slice(-1)[0].url === "/resume/ai/translate" && S.posts.slice(-1)[0].body.text === "میں نے داخلہ دفتر کے لیے ویب سائٹ بنائی", "translate: the text goes to /resume/ai/translate");
  ok(value === "Built a website for the admission office" && !byId(m.tree, "english-note"), "…the field now holds the English, the note is gone", value);
  input().props.onChangeText("مون هڪ ويب سائيٽ ٺاهي"); await H.tick(2); m.rerender();
  ok(!!byId(m.tree, "english-note"), "Sindhi typed: the note too");
  S.down = true;
  byId(m.tree, "english-translate").props.onPress(); await H.tick(20); m.rerender();
  S.down = false;
  ok(value === "مون هڪ ويب سائيٽ ٺاهي" && /please write this part in English or try again/.test(H.textOf(byId(m.tree, "english-note"))), "AI down: the friendly line; the text isn't replaced (and the server won't save it as it is)");
  S.reply = "مون هڪ ويب سائيٽ";
  byId(m.tree, "english-translate").props.onPress(); await H.tick(20); m.rerender();
  ok(value === "مون هڪ ويب سائيٽ ٺاهي" && /please write this part in English/.test(H.textOf(byId(m.tree, "english-note"))), "a \"translation\" still in Sindhi is not taken");

  console.log("── every builder step's text fields have the note");
  const STEPS = ["steps/Step1Personal.js", "steps/Step2Education.js", "steps/Step3Experience.js", "steps/Step4Projects.js", "steps/Step5Certificates.js", "steps/Step6Summary.js", "steps/Step7Skills.js", "steps/ActivitiesStep.js", "steps/AwardsStep.js", "steps/CourseworkSection.js", "steps/LanguagesStep.js", "v4/AssistBullets.js", "v4/RoleStep.js"];
  const bare = STEPS.filter((f) => /<TextInput[\s>/]|<Input[\s>/]/.test(H.read(`app/src/screens/Resume/${f}`)));
  ok(bare.length === 0 && STEPS.every((f) => /EnglishField|EnglishInput/.test(H.read(`app/src/screens/Resume/${f}`))), "summary, skills, bullets, titles, company, institute, degree…: every field is an EnglishField / EnglishInput", bare.join(", "));

  console.log("── the coach chat: the server refuses (NOT_ENGLISH)");
  const chat = H.read("app/src/screens/Resume/ResumeCoachChat.js");
  ok(/code === "NOT_ENGLISH" \? "please write this part in English or try again\."/.test(chat), "the chat shows \"please write this part in English or try again.\"");

  console.log("── the shared renderer and the score (the same files as the server)");
  const fs = require("fs");
  const same = (f) => fs.readFileSync(path.join(H.SRC, "utils", f), "utf8").replace(/\r\n/g, "\n") === fs.readFileSync(path.join(require("../paths").SERVER, "utils", f), "utf8").replace(/\r\n/g, "\n");
  ok(["resumeEnglish.js", "resumeRender.js", "resumeScoreV4.js"].every(same), "resumeEnglish / resumeRender / resumeScoreV4 are the server's, byte for byte");
  const R = load(path.join(H.SRC, "utils/resumeRender.js"));
  const V4 = load(path.join(H.SRC, "utils/resumeScoreV4.js"));
  const r = { personalInfo: { firstName: "Hamza", lastName: "Ali", city: "Karachi" }, professionalSummary: { summary: "مان ڪمپيوٽر سائنس جو شاگرد آهيان" }, education: [{ _id: "e1", institution: "Mehran University", degree: "BE Software Engineering" }], projects: [{ _id: "p1", name: "Shopify store", description: "- maine ek shopify store banaya\n- Sold 40 orders in a month", technologies: ["Shopify"] }, { _id: "p2", name: "Portal", description: "- میں نے ویب سائٹ بنائی\n- Tested it with 20 classmates" }], skills: [{ name: "JavaScript" }, { name: "ایکسل" }] };
  const html = R.renderResumeHTML(r, "classic").replace(/<style[\s\S]*?<\/style>/g, "");
  ok(!/[\u0600-\u06FF\u0900-\u097F]/.test(html) && !/maine|banaya/i.test(html), "the preview / PDF never prints Urdu, Sindhi or Roman Urdu");
  ok(/Mehran University/.test(html) && /Karachi/.test(html) && /Sold 40 orders in a month/.test(html) && /Tested it with 20 classmates/.test(html), "…names and the English lines are printed");
  const s = V4.scoreV4(r);
  ok(s.score <= 79 && (s.fixes || []).concat(s.top || [], s.caps || []).some((f) => /this line isn't in English/.test(f.text)), "the score holds it under \"ready to send\" and shows \"this line isn't in English\"", s.score);
  done();
})().catch((e) => { console.error(e); process.exit(1); });
