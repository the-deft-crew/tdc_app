// app/src/resume/resumeV4.js (coach v4, 22 Dec): the builder's step flow when resumeV2 + resumeCoachV4 are on.
// Role → Personal → Education → Experience → Projects → Skills → Summary → Review. A fresher's experience step is
// "activities & internships" (societies and volunteering next to it); every step can be skipped and says why it matters.
// Awards, certificates, languages (and activities / volunteering for the experienced) open from Review.
// Pure data and functions (tested in tests/app/resume-coach-v4.test.js).
import { trackOf } from "../utils/resumeRules";

export const ROLE_STEP = 12;
export const REVIEW_STEP = 13;
export const V4_STEPS = Object.freeze({
  12: { id: 12, key: "role", name: "Role", icon: "flag-outline", title: "The job you want", desc: "Every tip and suggestion is aimed at it" },
  13: { id: 13, key: "review", name: "Review", icon: "checkmark-done-outline", title: "Review", desc: "Your score, what a recruiter would think, and the PDF" },
});
export const ORDER_V4 = Object.freeze({
  fresher: Object.freeze([12, 1, 2, 3, 8, 9, 4, 7, 6, 13]),
  experienced: Object.freeze([12, 1, 2, 3, 4, 7, 6, 13]),
});
export const KEY_TO_ID_V4 = Object.freeze({ role: 12, review: 13, personal: 1, contact: 1, education: 2, experience: 3, projects: 4, certifications: 5, summary: 6, skills: 7, activities: 8, volunteering: 9, awards: 10, languages: 11 });
/** a fresher's "experience" in the score is activities & internships: the fix opens the activities step */
export function stepForKey(stepKey, resume) {
  if (stepKey === "experience" && trackOf(resume || {}) === "fresher") return 8;
  if (stepKey === "page" || stepKey === "ats") return REVIEW_STEP;
  return KEY_TO_ID_V4[stepKey] || null;
}
/** the extra sections Review offers (not in the track's order) */
export function extraSteps(resume) {
  return trackOf(resume || {}) === "fresher" ? [10, 5, 11] : [8, 9, 10, 5, 11];
}
export function orderV4(resume) {
  return trackOf(resume || {}) === "fresher" ? ORDER_V4.fresher : ORDER_V4.experienced;
}
/** continue: the next step in the order; from an extra step (opened from Review) back to Review */
export function nextV4(order, id) {
  const i = order.indexOf(id);
  if (i < 0) return REVIEW_STEP;
  return order[Math.min(order.length - 1, i + 1)];
}
export function prevV4(order, id) {
  const i = order.indexOf(id);
  if (i < 0) return REVIEW_STEP;
  return order[Math.max(0, i - 1)];
}
/** where a saved resume opens: settings.lastStep (a step key) when it is a real step */
export function resumeStepOf(resume) {
  const k = resume?.settings?.lastStep;
  return (k && KEY_TO_ID_V4[k]) || null;
}
export function keyOfStep(id) {
  const k = Object.keys(KEY_TO_ID_V4).find((x) => KEY_TO_ID_V4[x] === id && x !== "contact");
  return k || null;
}
/** the role the student wants: targetJob.jobTitle first, then the older fields (read only) */
export function roleOf(resume) {
  const r = resume || {};
  return String((r.targetJob && r.targetJob.jobTitle) || ((r.targetJobs || [])[0] || {}).jobTitle || (r.personalInfo || {}).title || "").trim();
}

// why it matters, a tip, an example and the common mistake, per step (Review has none)
export const GUIDE = Object.freeze({
  role: { why: "recruiters spend about 7 seconds on a resume: one clear target makes every line count.", tip: "pick the exact job title you are applying for, as it appears in the job ad.", example: "Marketing intern · Junior data analyst · Software engineer", mistake: "writing \"any job\" or three different roles: the resume then fits none of them." },
  personal: { why: "if they can't reach you in one tap, nothing else on the page matters.", tip: "a professional email, a phone number with country code and your city are enough.", example: "ayesha.khan@example.org · +92 300 0000000 · Lahore", mistake: "a nickname email, or adding your CNIC, religion or a photo nobody asked for." },
  education: { why: "for students and freshers, education is often the first thing checked.", tip: "degree, university and the years (start–end, or expected). CGPA is optional.", example: "BS Computer Science, Example University, 2021–2025", mistake: "missing dates, or listing matric and inter before the degree." },
  experience: { why: "this is where recruiters look for proof you can do the job.", tip: "start each line with a verb and say what changed because of you.", example: "Answered 40+ customer queries a day and cut the wait time from 2 days to 1", mistake: "listing duties (\"responsible for…\") instead of what you did and achieved." },
  activities: { why: "for a fresher, societies and internships are your experience: they show you can lead and deliver.", tip: "name your role and one thing you organised or improved.", example: "General Secretary, Debating Society: ran 6 inter-university events with 300+ students", mistake: "only writing \"member\" with nothing about what you did." },
  volunteering: { why: "it shows initiative and the soft skills employers ask about.", tip: "say what the drive or NGO was, your part in it and a number if you have one.", example: "Volunteer, flood relief drive: packed and sent 500 ration bags in 3 days", mistake: "a list of NGO names with no role and no result." },
  projects: { why: "projects prove skills a list of skills only claims.", tip: "what you built, the tools you used and the result, in two or three lines.", example: "Built a budgeting app in React Native; 120 classmates used it in the first month", mistake: "a title and nothing else, or a course name with no detail." },
  skills: { why: "screening software matches your skills to the job ad before a person ever reads it.", tip: "8–12 skills that match your target role, backed by your projects or experience.", example: "Excel · SQL · Canva · Google Analytics · Public speaking", mistake: "listing \"MS Word\" and \"hard working\", or 30 skills with no proof." },
  summary: { why: "the first lines a recruiter reads: they decide whether to keep reading.", tip: "two or three lines: who you are, what you're good at and the job you want.", example: "Final-year BBA student with two marketing internships, looking for a marketing intern role.", mistake: "\"I am a hard-working person seeking a challenging position\": it says nothing about you." },
  awards: { why: "awards are proof from someone else that you are good at something.", tip: "the award, who gave it and the year.", example: "Dean's List, Example University, 2024", mistake: "adding participation certificates as awards." },
  certifications: { why: "a relevant certificate shows you learn on your own, beyond class.", tip: "the course name, the platform or body, and the year.", example: "Google Data Analytics Certificate, Coursera, 2024", mistake: "listing every short course, including ones unrelated to the job." },
  languages: { why: "many jobs in Pakistan need English and Urdu at work, some a third language too.", tip: "the language and how well you speak it.", example: "English (fluent) · Urdu (native) · Punjabi (conversational)", mistake: "rating yourself \"native\" in a language you can't use at work." },
});
