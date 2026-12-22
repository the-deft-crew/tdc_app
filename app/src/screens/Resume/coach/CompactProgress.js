// app/src/screens/Resume/coach/CompactProgress.js (coach polish, 22 Dec): one small header for the coach, the builder
// and the resume view.
//   "74% complete · strong", a thin bar, and one small dot per section: ✓ done / ! needs fix / ○ missing.
//   "3 fixes ▾": one collapsed row. Open, each fix is one line with a "fix" button (merge, capitals, make it
//   professional, add a start date, ...). A fix that is gone from the next report shows ✓ for a moment, then the list
//   closes. The score just changes: no message about a lower score (the fixes say why).
// report: the V4 score (utils/resumeScoreV4 scoreV4 or the chat's v4): { score, label, parts, fixes }.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

// the sections shown as dots (page and ATS basics are whole-resume checks: they come as fixes, not dots)
const SECTIONS = [["contact", "contact"], ["summary", "summary"], ["education", "education"], ["experience", "experience"], ["projects", "projects"], ["skills", "skills"]];
// a fix's step → its section
const STEP_SECTION = { personal: "contact", contact: "contact", summary: "summary", education: "education", experience: "experience", activities: "experience", volunteering: "experience", projects: "projects", skills: "skills" };
const SAY = { done: "done", fix: "needs fix", missing: "missing" };

export const fixKey = (f) => (f ? `${f.part || f.code || ""}:${f.text || ""}` : "");
// a fix with something to do (a chat question, a step to open, a one-tap action); a plain flag has no "fix" button
export const canFix = (f) => !!(f && (f.key || f.move || f.stepKey || f.merge || f.professional || f.tidy || f.entryId));
export const fixesOf = (report) => (report && Array.isArray(report.fixes) ? report.fixes : report && Array.isArray(report.top) ? report.top : []).filter((f) => f && f.text);

// [{ key, label, state: done | fix | missing }]
export function sectionsOf(report) {
  const parts = report && Array.isArray(report.parts) ? report.parts : [];
  const flagged = new Set(fixesOf(report).map((f) => STEP_SECTION[f.stepKey]).filter(Boolean));
  return SECTIONS.map(([key, label]) => {
    const p = parts.find((x) => x && x.key === key);
    if (!p) return null;
    const state = p.got <= 0 ? "missing" : !p.ok || flagged.has(key) ? "fix" : "done";
    return { key, label, state };
  }).filter(Boolean);
}

// bare: only the "n fixes" row (the resume view keeps its own score and page rings)
export default function CompactProgress({ report, onFix, onSection, disabled, bare, testID = "compact-progress" }) {
  const [open, setOpen] = useState(false);
  const [ticked, setTicked] = useState(null);
  const tapped = useRef(null);
  const fixes = fixesOf(report);
  const keys = fixes.map(fixKey).join("|");
  useEffect(() => {
    // the fix that was tapped is gone from the new report: tick it off, then close the list
    if (!tapped.current || keys.split("|").includes(fixKey(tapped.current))) return undefined;
    setTicked(tapped.current);
    tapped.current = null;
    const t = setTimeout(() => { setTicked(null); setOpen(false); }, 1200);
    return () => clearTimeout(t);
  }, [keys]);
  if (!report || typeof report.score !== "number") return null;
  const score = Math.max(0, Math.min(100, Math.round(report.score)));
  const sections = bare ? [] : sectionsOf(report);
  if (bare && !fixes.length && !ticked) return null;
  const tap = (f) => { tapped.current = f; onFix && onFix(f); };
  return (
    <View style={[s.wrap, bare && s.bare]} testID={testID}>
      {bare ? null : <>
      <View style={s.top}>
        <Text style={s.pct} maxFontSizeMultiplier={MAX_FONT_SCALE} testID={`${testID}-score`}>{`${score}% complete`}</Text>
        {report.label ? <Text style={s.label} maxFontSizeMultiplier={MAX_FONT_SCALE}>{` · ${report.label}`}</Text> : null}
      </View>
      <View style={s.bar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: score }}>
        <View style={[s.fill, { width: `${score}%` }]} />
      </View>
      </>}
      {sections.length ? (
        <View style={s.dots}>
          {sections.map((c) => (
            <Pressable key={c.key} onPress={() => onSection && onSection(c.key)} disabled={!onSection} style={s.dot} accessibilityRole="button"
              accessibilityLabel={`${c.label}: ${SAY[c.state]}`} testID={`${testID}-dot-${c.key}`}>
              <View style={[s.mark, s[c.state]]}>
                {c.state === "done" ? <Ionicons name="checkmark" size={9} color={T.card} /> : c.state === "fix" ? <Text style={s.bang}>!</Text> : null}
              </View>
              <Text style={s.dotText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{c.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {fixes.length || ticked ? (
        <Pressable onPress={() => setOpen(!open)} style={s.fixesRow} accessibilityRole="button" accessibilityState={{ expanded: open }}
          accessibilityLabel={`${fixes.length} ${fixes.length === 1 ? "fix" : "fixes"}`} testID={`${testID}-fixes`}>
          <Ionicons name="construct-outline" size={14} color={T.ink} />
          <Text style={s.fixesText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{fixes.length ? `${fixes.length} ${fixes.length === 1 ? "fix" : "fixes"}` : "all fixed"}</Text>
          <Ionicons name={open ? "chevron-up" : "chevron-down"} size={14} color={T.ink} />
        </Pressable>
      ) : null}
      {open ? (
        <View style={s.list} testID={`${testID}-list`}>
          {ticked ? (
            <View style={s.row} testID={`${testID}-ticked`}>
              <Ionicons name="checkmark-circle" size={16} color={T.success} />
              <Text style={[s.rowText, s.struck]} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE}>{ticked.text}</Text>
            </View>
          ) : null}
          {fixes.map((f, i) => (
            <View key={`${fixKey(f)}:${i}`} style={s.row}>
              <Text style={s.rowText} numberOfLines={2} maxFontSizeMultiplier={MAX_FONT_SCALE}>{f.text}</Text>
              {canFix(f) ? <Pressable onPress={() => tap(f)} disabled={disabled} style={[s.fixBtn, disabled && s.off]} accessibilityRole="button"
                accessibilityLabel={`fix: ${f.text}`} testID={`${testID}-fix-${i}`}>
                <Text style={s.fixBtnText} maxFontSizeMultiplier={MAX_FONT_SCALE}>fix</Text>
              </Pressable> : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: T.card, borderWidth: 1, borderColor: T.line },
  top: { flexDirection: "row", alignItems: "baseline" },
  pct: { fontFamily: F.bodyBold, fontSize: 13.5, color: T.ink },
  label: { fontFamily: F.bodySemi, fontSize: 12.5, color: T.textMuted },
  bar: { height: 4, borderRadius: 2, backgroundColor: T.line, marginTop: 5, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2, backgroundColor: T.yellow },
  dots: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 7 },
  dot: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 22 },
  mark: { width: 13, height: 13, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  done: { backgroundColor: T.success },
  fix: { backgroundColor: T.yellow },
  missing: { borderWidth: 1.5, borderColor: T.textMuted, backgroundColor: "transparent" },
  bang: { fontFamily: F.bodyBold, fontSize: 9, color: T.ink, lineHeight: 11 },
  dotText: { fontFamily: F.body, fontSize: 11.5, color: T.textMuted },
  fixesRow: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 32, marginTop: 4 },
  fixesText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  list: { gap: 6, marginTop: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowText: { flex: 1, fontFamily: F.body, fontSize: 13, color: T.ink, lineHeight: 17 },
  fixBtn: { minHeight: 32, minWidth: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 10, borderRadius: 12, backgroundColor: T.ink },
  fixBtnText: { fontFamily: F.bodyBold, fontSize: 12.5, color: T.card },
  struck: { color: T.success, textDecorationLine: "line-through" },
  bare: { paddingVertical: 2, marginBottom: 4 },
  off: { opacity: 0.5 },
});
