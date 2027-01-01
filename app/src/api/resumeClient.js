// app/src/api/resumeClient.js — what this app's resume screens can show, in one header (X-Resume-Client), so the server
// never sends an answer the app can't display:
//   coach-v3 / coach-v4: the v3 / v4 coach (no AI hiring verdicts)   coach-sort: the "here's what i'll add" card
//   coach-chat-v2: the coach chat v2 UI (chips, cards, confirm) and the builder's resume-standard message. The server
//   gives the coach agent and coach chat v2 only to an app that says this (server utils/coachV2Client.js); an older
//   app keeps the pre-agent coach even when those flags are on.
// Sent on every /resume call and on GET /app/flags/me (so the flags the app gets match what it can show).
export const RESUME_CLIENT_HEADER = "X-Resume-Client";
export const RESUME_CLIENT = "coach-v3, coach-v4, coach-sort, coach-chat-v2";
export const sendsResumeClient = (url) => /^\/?(resume|app\/flags\/me)(?=$|[/?])/.test(String(url || ""));
