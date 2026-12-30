// app/src/resume/agent.js — feat/coach-agent (flag coachAgent): the coach agent's endpoints (server services/coachAgent).
// The agent decides where things go by meaning; the app never says which step or section the student is on.
//   agentStart(resumeId)                     → { messages, buttons, working, resume, v4 }
//   agentSay(resumeId, text, { voice })      → { messages, changes, buttons, turn, working, resume, v4 }  (one AI turn)
//   agentChoose(resumeId, { id, value })     → the job / project buttons or the delete confirm (no AI, not counted)
//   agentSkill(resumeId, name)               → a skill chip tapped (no AI, not counted)
//   agentUndo(resumeId, turn, force)         → that turn's changes put back (409 CHANGED: "undo anyway?")
//   agentEdit(resumeId, { field, entryId, title, bullets }) → the student's own edit from the changes card
//   agentError(e, lang)                      → { text, fallback, keep } a friendly line for any failure
// coach chat v2 (Batch 4, flag coachChatV2): suggestions wait for the student's tap
//   agentConfirm(resumeId, { accept, reject, replace }) → the tapped items saved, the rest removed; replace = "replace
//                                               weakest" at the 15-skill cap ({ itemId: skill to take off })
const client = () => { const m = require("../api/api"); return m.default || m; };
const data = (r) => r?.data?.data ?? null;
const base = (id) => `/resume/ai/agent/${id}`;

export const AGENT_FLAG = "coachAgent";
export const agentStart = async (resumeId) => data(await client().get(base(resumeId), { timeout: 20000 }));
export const agentSay = async (resumeId, text, { voice } = {}) => data(await client().post(base(resumeId), { text, input: voice ? "voice" : "text" }, { timeout: 60000 }));
export const agentChoose = async (resumeId, choice) => data(await client().post(base(resumeId), { choice }, { timeout: 20000 }));
export const agentSkill = async (resumeId, skill) => data(await client().post(base(resumeId), { skill }, { timeout: 20000 }));
export const agentUndo = async (resumeId, turn, force) => data(await client().post(`${base(resumeId)}/undo`, { turn, ...(force ? { force: true } : {}) }, { timeout: 20000 }));
export const agentEdit = async (resumeId, body) => data(await client().post(`${base(resumeId)}/edit`, body, { timeout: 20000 }));
export const agentConfirm = async (resumeId, { accept = [], reject = [], replace } = {}) => data(await client().post(`${base(resumeId)}/confirm`, { accept, reject, ...(replace && Object.keys(replace).length ? { replace } : {}) }, { timeout: 20000 }));

// a save the resume standard refused (422 RESUME_STANDARD): one friendly line in the student's language
export const STANDARD_LINE = Object.freeze({
  en: "this won't look professional on a CV. change it a little?",
  roman_ur: "ye CV mein professional nahi lagega, thora change karein?",
  ur: "یہ سی وی میں پروفیشنل نہیں لگے گا، تھوڑا بدل دیں؟",
  sd: "هي سي وي ۾ پروفيشنل نه لڳندو، ٿورو بدلايو؟",
});

// the chips under the chat (each is sent as the student's message)
export const AGENT_CHIPS = Object.freeze(["what's missing?", "improve my bullets", "suggest skills", "write my summary", "fit on one page"]);

export function agentError(e, lang) {
  const code = e?.response?.data?.code;
  if (code === "RESUME_STANDARD") return { text: STANDARD_LINE[lang] || STANDARD_LINE.en, keep: true, standard: true, suggestion: e?.response?.data?.suggestion || null };
  if (code === "NOTHING_PENDING") return { text: e?.response?.data?.message || "those suggestions are gone. send a new message.", gone: true };
  const status = e?.response?.status;
  const msg = e?.response?.data?.message;
  if (code === "AGENT_DAILY_LIMIT") return { text: msg || "you've used today's coach turns. you can still edit in the builder.", keep: true, limit: true };
  if (code === "NOT_ENGLISH") return { text: "please write this part in English or try again.", keep: true };
  if (code === "CHANGED") return { text: msg || "this was changed after. undo anyway?", changed: true };
  if (code === "CHOICE_GONE") return { text: "that question has already been answered." };
  if (status === 429) return { text: "too many messages at once. wait a minute and carry on.", keep: true };
  if (code === "AI_UNAVAILABLE" || status === 503) return { text: "the coach couldn't answer right now. your message is still in the box, try again.", keep: true, fallback: e?.response?.data?.fallback === true };
  return { text: "that didn't go through. check your connection and send it again.", keep: true };
}
