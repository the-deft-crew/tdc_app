// app/src/resume/scoreV4.js (coach v4, 22 Dec): the one resume score every screen of the new app shows. The V4 score
// (utils/resumeScoreV4.js, byte-identical to the server's) with the measured page when the preview has measured the
// current layout, else the line estimate (so the page part is never 0 and nothing asks to "open the preview first").
// No V1 / V2 / V3 number and no old friendlyLabel is shown anywhere once this is in.
import { scoreV4, recruiterCheck, LABELS } from "../utils/resumeScoreV4";
import { pageOf } from "./strength";
import { color as T } from "../theme/tokens";

/** the V4 report and recruiter check for a resume; page: a fresh measurement ({ fill, pages }) or nothing */
export function v4Of(resume, page) {
  const p = page && typeof page.fill === "number" ? page : pageOf(resume);
  const opts = p ? { page: p } : {};
  const report = scoreV4(resume || {}, opts);
  return { ...report, check: recruiterCheck(resume || {}, opts, report) };
}

/** a label's colour: ready / strong green, getting there amber, needs work red */
export const toneOf = (labelKey) => (labelKey === "ready" || labelKey === "strong" ? T.success : labelKey === "getting_there" ? "#8A5A00" : T.danger);
export const verdictTone = (key) => (key === "shortlisted" ? T.success : key === "maybe" ? "#8A5A00" : T.danger);
export const V4_LABELS = LABELS;
/** "your resume fills 25% of a page; aim for 70%+" */
export function pageLine(page) {
  if (!page) return "";
  if (page.pages > 1) return `your resume runs to ${page.pages} pages; aim for one full page`;
  return `your resume fills ${Math.round((page.fill || 0) * 100)}% of a page; aim for 70%+`;
}
