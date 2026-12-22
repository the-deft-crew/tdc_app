// app/src/screens/Resume/coach/EntryCard.js (coach fix): one card in the chat for a saved entry, or the "here's what
// i'll add" card. It renders whatever the card is missing (no title, no lines, a number or an object where text was
// expected): nothing on it can break the chat.
//   saved:   "added to projects ✓", the title, the lines, the note ("saved in projects, not certificates"), and
//            edit / move / delete (delete reads "undo" when the coach moved the answer itself). Only while the entry is
//            still on the resume (an old card for a moved or deleted entry shows no buttons).
//   confirm: save / edit / move to another section (each sends its choice back to the coach)
//   <EntryCard card onEdit onMove={(card, to)} onDelete onConfirm={(choice)} live disabled />
import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

// text from anything: strings and numbers as they are, everything else nothing
export const textOf = (v, max = 400) => (typeof v === "string" ? v.slice(0, max) : typeof v === "number" && Number.isFinite(v) ? String(v) : "");
export const linesOf = (card) => (Array.isArray(card && card.lines) ? card.lines.map((l) => textOf(l)).filter((l) => l.trim()) : []);
export const SECTION_LABEL = { projects: "projects", experience: "experience", workExperience: "experience", activities: "activities", volunteering: "volunteering", certifications: "certificates", awards: "awards", education: "education", languages: "languages", skills: "skills", summary: "summary", target: "target role" };
// where an entry can go (the move picker); the API's names
export const MOVE_TO = [["projects", "a project"], ["experience", "a job or internship"], ["activities", "a society or club"], ["volunteering", "volunteering"], ["certifications", "a course or certificate"], ["awards", "an award"], ["education", "education"]];
const FIELD_SECTION = { workExperience: "experience" };
const sectionOf = (card) => FIELD_SECTION[card.field] || card.field || card.section;
export const movable = (card) => !!(card && card.entryId && MOVE_TO.some(([k]) => k === sectionOf(card)));

function Act({ icon, label, onPress, disabled, testID, a11y }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} accessibilityRole="button" accessibilityLabel={a11y || label} accessibilityState={{ disabled: !!disabled }} style={[s.act, disabled && s.off]} testID={testID}>
      <Ionicons name={icon} size={16} color={T.ink} />
      <Text style={s.actText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{label}</Text>
    </Pressable>
  );
}

export default function EntryCard({ card, onEdit, onMove, onDelete, onConfirm, live = true, disabled = false }) {
  const [picking, setPicking] = useState(false);
  if (!card || typeof card !== "object") return null;
  const sec = SECTION_LABEL[card.section] || SECTION_LABEL[card.field] || textOf(card.section, 40) || "your resume";
  const title = textOf(card.title, 160);
  const lines = linesOf(card);
  const note = textOf(card.note, 120);
  const here = sectionOf(card);
  const picker = picking ? (
    <View style={s.pick} testID="entry-move-picker">
      <Text style={s.pickHead} maxFontSizeMultiplier={MAX_FONT_SCALE}>move it to:</Text>
      <View style={s.pickRow}>
        {MOVE_TO.filter(([k]) => k !== here).map(([k, label]) => (
          <Pressable key={k} onPress={() => { setPicking(false); card.confirm ? onConfirm?.(`move to ${label}`) : onMove?.(card, k); }} disabled={disabled} accessibilityRole="button" accessibilityLabel={`move to ${label}`} style={s.chip} testID={`entry-move-${k}`}>
            <Text style={s.chipText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  ) : null;

  if (card.confirm) {
    return (
      <View style={[s.card, s.confirm]} testID="chat-card-confirm">
        <View style={s.head}>
          <Ionicons name="help-circle-outline" size={18} color={T.ink} />
          <Text style={[s.headText, { color: T.ink }]} maxFontSizeMultiplier={MAX_FONT_SCALE}>{SECTION_LABEL[card.section] || SECTION_LABEL[card.field] ? `here's what i'll add to ${SECTION_LABEL[card.section] || SECTION_LABEL[card.field]}` : "here's what i'll add"}</Text>
        </View>
        {title ? <Text style={s.title} maxFontSizeMultiplier={MAX_FONT_SCALE}>{title}</Text> : null}
        {lines.map((l, j) => <Text key={j} style={s.line} maxFontSizeMultiplier={MAX_FONT_SCALE}>{l}</Text>)}
        {live ? (
          <View style={s.acts}>
            <Act icon="checkmark" label="save" onPress={() => onConfirm?.("save")} disabled={disabled} testID="confirm-save" />
            <Act icon="create-outline" label="edit" onPress={() => onConfirm?.("edit", card)} disabled={disabled} testID="confirm-edit" />
            <Act icon="swap-horizontal" label="move" onPress={() => setPicking((p) => !p)} disabled={disabled} testID="confirm-move" a11y="move to another section" />
          </View>
        ) : null}
        {live ? picker : null}
      </View>
    );
  }
  const gone = card.movedAway || card.removed;
  return (
    <View style={[s.card, gone && s.gone]} testID={`chat-card-${textOf(card.section, 40) || "entry"}`}>
      <View style={s.head}>
        <Ionicons name={gone ? "arrow-redo-outline" : "checkmark-circle"} size={18} color={gone ? T.textMuted : T.success} />
        <Text style={[s.headText, gone && { color: T.textMuted }]} maxFontSizeMultiplier={MAX_FONT_SCALE}>{card.removed ? "removed" : card.movedAway ? `moved to ${SECTION_LABEL[card.movedAway] || card.movedAway}` : `added to ${sec} ✓`}</Text>
      </View>
      {title ? <Text style={s.title} maxFontSizeMultiplier={MAX_FONT_SCALE}>{title}</Text> : null}
      {lines.map((l, j) => <Text key={j} style={s.line} maxFontSizeMultiplier={MAX_FONT_SCALE}>• {l}</Text>)}
      {note && !gone ? <Text style={s.note} maxFontSizeMultiplier={MAX_FONT_SCALE} testID="entry-note">{note}</Text> : null}
      {live && !gone && movable(card) ? (
        <View style={s.acts}>
          {onEdit ? <Act icon="create-outline" label="edit" onPress={() => onEdit(card)} disabled={disabled} testID="entry-edit" a11y={`edit ${title || sec}`} /> : null}
          <Act icon="swap-horizontal" label="move" onPress={() => setPicking((p) => !p)} disabled={disabled} testID="entry-move" a11y={`move ${title || "this"} to another section`} />
          <Act icon={card.moved ? "arrow-undo-outline" : "trash-outline"} label={card.moved ? "undo" : "delete"} onPress={() => onDelete?.(card)} disabled={disabled} testID="entry-delete" a11y={`${card.moved ? "undo" : "delete"} ${title || "this"}`} />
        </View>
      ) : null}
      {live && !gone ? picker : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: { alignSelf: "stretch", borderRadius: 14, borderWidth: 1, borderColor: T.line, backgroundColor: T.successBg, paddingHorizontal: 13, paddingVertical: 8, marginBottom: 12 },
  confirm: { backgroundColor: T.yellowSoft, borderColor: T.yellow },
  gone: { backgroundColor: T.card, opacity: 0.8 },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  headText: { flex: 1, flexShrink: 1, fontFamily: F.bodySemi, fontSize: 13, color: T.success },
  title: { fontFamily: F.bodyBold, fontSize: 14, color: T.ink, marginTop: 2, flexShrink: 1 },
  line: { fontFamily: F.body, fontSize: 13.5, color: T.ink, marginTop: 2, flexShrink: 1 },
  note: { fontFamily: F.body, fontSize: 12.5, color: T.textMuted, marginTop: 4, fontStyle: "italic" },
  acts: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 },
  act: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, paddingHorizontal: 8 },
  actText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  off: { opacity: 0.5 },
  pick: { marginTop: 4, borderTopWidth: 1, borderTopColor: T.line, paddingTop: 6 },
  pickHead: { fontFamily: F.bodySemi, fontSize: 12.5, color: T.textMuted },
  pickRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: T.ink, backgroundColor: T.card },
  chipText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
});
