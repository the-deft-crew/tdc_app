// tests/shots/scenes.js — the browser side of the screenshots: the real screens, in a fake ResumeContext with the
// scene's resumes and a fake server (api), started by shoot.js with window.__start(sceneId).
import React from "react";
import { AppRegistry } from "react-native";
import { ResumeContext, AuthContext } from "./stubs";
import { resumeStrengthV2 } from "../../app/src/utils/resumeRules";
import { scoreV4 } from "../../app/src/utils/resumeScoreV4";
import ResumeStart from "../../app/src/screens/Resume/ResumeStart";
import ResumeImportReview from "../../app/src/screens/Resume/ResumeImportReview";
import ResumeBuilder from "../../app/src/screens/Resume/ResumeBuilder";
import ResumeCoachChat from "../../app/src/screens/Resume/ResumeCoachChat";
import AgentChat from "../../app/src/screens/Resume/AgentChat"; // feat/coach-agent
import ResumeGapCheck from "../../app/src/screens/Resume/ResumeGapCheck";
import TemplateStudio from "../../app/src/screens/Resume/studio/TemplateStudio";
import ViewResume from "../../app/src/screens/Resume/ViewResume";
import ChatErrorBoundary from "../../app/src/screens/Resume/coach/ChatErrorBoundary";

const D = require("./data");
// coach polish: the chat's tips as the server sends them (services/resumeChat.js v4Tips): the fixes first, each with its action
const polishTips = (r) => (scoreV4(r).fixes || []).map((f) => ({ key: null, text: f.text, why: "", required: true, stepKey: f.stepKey, entryId: f.entryId || (f.professional && f.professional.entryId) || null, ...(f.part ? { code: f.part } : {}), ...(f.merge ? { merge: f.merge } : {}), ...(f.professional ? { professional: f.professional } : {}), ...(f.tidy ? { tidy: f.tidy } : {}) }));
// coach fix: the error screen, shown by a part that throws while it renders (the real boundary, nothing else faked)
function Boom() { throw new TypeError("shot"); }
const BoundaryShot = () => <ChatErrorBoundary screen="chat"><Boom /></ChatErrorBoundary>;
const SCREENS = { BoundaryShot, AgentChat, ResumeStart, ResumeImportReview, ResumeBuilder, ResumeCoachChat, ResumeGapCheck, TemplateStudio, ViewResume };
window.__errors = [];
window.addEventListener("error", (e) => window.__errors.push(String(e.message)));

function Ctx({ resumes, children }) {
  const [list, setList] = React.useState(resumes);
  const value = {
    resumes: list, currentResume: list[0] || null, creationsUsed: 0, loading: false,
    createResume: async (d) => ({ _id: "new", ...d }),
    updateResume: async (id, ch) => { let out = null; setList((l) => l.map((x) => { if (x._id !== id) return x; out = { ...x, ...(typeof ch === "function" ? ch(x) : ch) }; return out; })); return out; },
    fetchResumes: async () => list, uploadResume: async () => null, saveMeasurement: async () => null, loadResume: () => list[0],
    replaceResume: (r) => setList((l) => l.map((x) => (x._id === r._id ? r : x))),
    getResumeById: (id) => list.find((x) => x._id === id),
  };
  return (
    <AuthContext.Provider value={{ user: { name: "Sara Example", email: "sara.example@example.com" }, token: "t", isGuest: false }}>
      <ResumeContext.Provider value={value}>{children}</ResumeContext.Provider>
    </AuthContext.Provider>
  );
}

window.__start = (id) => {
  const sc = D.BROWSER[id];
  window.__scene = {
    params: sc.params,
    resumes: sc.resumes,
    micDenied: !!sc.micDenied,
    page: window.__measured,
    api: async (method, url, body) => {
      // coach v4: the AI writing help answers from the scene (mock options, no AI)
      // coach fix: the builder's "move to another section" answers with the scene's moved resume
      // feat/coach-agent: the agent answers from the scene (start, say by text or "*", choice by value, skill, undo, edit)
      if (/\/resume\/ai\/agent\//.test(url) && sc.agent) {
        const A = sc.agent; const r = (x) => ({ data: { data: x ? { ...x, v4: x.resume ? scoreV4(x.resume) : undefined } : null } });
        if (method === "get") return r(A.start);
        if (/\/undo$/.test(url)) return r(A.undo);
        if (/\/edit$/.test(url)) return r(A.edit);
        if (body && body.choice) return r((A.choice || {})[body.choice.value]);
        if (body && body.skill) return r(A.skill);
        return r((A.say || {})[body && body.text] || (A.say || {})["*"]);
      }
      if (/\/resume\/ai\/transcribe$/.test(url)) return { data: { data: { text: sc.transcribe || "", lang: "ur" } } }; // fix/coach-input
      if (/\/resume\/ai\/move\//.test(url) && sc.moved) return { data: { data: { resume: sc.moved, moved: {}, v4: null } } };
      if (/\/resume\/ai\/assist\//.test(url) && sc.assist) return { data: { data: sc.assist[url.split("/").pop()] || null } };
      if (/\/resume\/ai\/chat\//.test(url) && sc.chat) return { data: { data: { messages: [], all: sc.chat.all, suggestions: sc.chat.suggestions, state: {}, done: false, gaps: resumeStrengthV2(sc.resumes[0], null).gaps.filter((g) => g.section !== "page"), ...(sc.chat.extra || {}), ...(sc.chat.extra && sc.chat.extra.polishTips ? { tips: polishTips(sc.resumes[0]) } : {}) } } }; // feat/coach-v3-ux: progress, tips, chips, finish
      return { data: { data: null } };
    },
  };
  const Screen = SCREENS[sc.screen];
  const ShotApp = () => <Ctx resumes={sc.resumes}><Screen /></Ctx>;
  ShotApp.displayName = "ShotApp";
  AppRegistry.registerComponent("App", () => ShotApp);
  AppRegistry.runApplication("App", { rootTag: document.getElementById("root") });
};
