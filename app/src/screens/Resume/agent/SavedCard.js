// app/src/screens/Resume/agent/SavedCard.js — Batch 4 (flag coachChatV2): the small live resume card under the chat after
// a confirmed save: the student's name, the course, the section(s) saved and "N skills added", with Undo.
//   resume: the resume as it is now;  saved: the items just saved ({ kind, section, label });  turn: for undo
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";
import { sectionName } from "./SuggestionCard";

const str = (v) => (typeof v === "string" ? v.trim() : "");
export function cardOf(resume, saved) {
  const p = (resume && resume.personalInfo) || {};
  const name = [str(p.firstName), str(p.lastName)].filter(Boolean).join(" ") || "your resume";
  const ed = ((resume && resume.education) || []).find((e) => str(e && e.degree) || str(e && e.fieldOfStudy)) || null;
  const course = ed ? [str(ed.degree), str(ed.fieldOfStudy)].filter(Boolean).join(", ") : "";
  const items = Array.isArray(saved) ? saved : [];
  const skills = items.filter((x) => x && x.kind === "skill").length;
  const sections = [...new Set(items.filter((x) => x && x.kind !== "skill").map((x) => sectionName(x)))];
  if (skills) sections.push("skills");
  const added = [skills ? `${skills} ${skills === 1 ? "skill" : "skills"} added` : "", ...items.filter((x) => x && x.kind !== "skill").map((x) => `${sectionName(x)} added`)].filter(Boolean);
  return { name, course, sections, added };
}

export default function SavedCard({ resume, saved, turn, undone = false, busy = false, onUndo }) {
  const c = cardOf(resume, saved);
  if (!c.added.length) return null;
  return (
    <View style={[s.card, undone && s.undone]} testID={`v2-saved-${turn}`} accessibilityLabel={`${c.name}'s resume: ${c.added.join(", ")}`}>
      <View style={s.top}>
        <View style={s.icon}><Ionicons name="document-text-outline" size={18} color={T.ink} /></View>
        <View style={s.copy}>
          <Text style={s.name} maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1}>{c.name}</Text>
          {c.course ? <Text style={s.course} maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={1}>{c.course}</Text> : null}
        </View>
      </View>
      <View style={s.tags}>
        {c.sections.map((x) => <Text key={x} style={s.tag} maxFontSizeMultiplier={MAX_FONT_SCALE}>{x}</Text>)}
      </View>
      <View style={s.bottom}>
        <Text style={[s.added, undone && s.addedUndone]} maxFontSizeMultiplier={MAX_FONT_SCALE} testID={`v2-saved-text-${turn}`}>{undone ? "undone" : `✓ ${c.added.join(" · ")}`}</Text>
        {turn != null && !undone ? (
          <Pressable onPress={() => onUndo?.(turn)} disabled={busy} hitSlop={8} style={({ pressed }) => [s.undo, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel="undo this save" testID={`v2-undo-${turn}`}>
            <Ionicons name="arrow-undo-outline" size={14} color={T.ink} />
            <Text style={s.undoText} maxFontSizeMultiplier={MAX_FONT_SCALE}>Undo</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginLeft: 38, marginBottom: 12, padding: 12, borderRadius: 16, backgroundColor: T.paper, borderWidth: 1, borderColor: T.yellow, gap: 8 },
  undone: { borderColor: T.line, opacity: 0.7 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 10, backgroundColor: T.yellowSoft, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, minWidth: 0 },
  name: { fontFamily: F.bodyBold, fontSize: 15, color: T.ink },
  course: { fontFamily: F.body, fontSize: 13, color: T.textMuted },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { fontFamily: F.bodySemi, fontSize: 12, color: T.ink, backgroundColor: T.yellowSoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  bottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  added: { flex: 1, fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  addedUndone: { color: T.textMuted },
  undo: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: T.line, backgroundColor: T.card },
  undoText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  pressed: { opacity: 0.7 },
});
