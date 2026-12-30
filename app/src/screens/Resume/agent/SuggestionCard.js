// app/src/screens/Resume/agent/SuggestionCard.js — Batch 4 (flag coachChatV2): a project / experience (or summary,
// target role) the coach suggests, as a card with Add / Edit / Skip. Nothing is on the resume until Add.
//   Add  → confirm { accept: [id] }      Skip → confirm { reject: [id] }
//   Edit → the card's words go in the answer box to change and send again (the suggestion stays until then)
//   item: { id, kind, label, section, field?, title?, lines?, isNew? }
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

const SECTION = { projects: "project", workExperience: "experience", activities: "activity", volunteering: "volunteering", education: "education", "professionalSummary.summary": "summary", "targetJob.jobTitle": "target role" };
export const sectionName = (it) => SECTION[it.field] || SECTION[it.section] || SECTION[it.path] || String(it.section || "").toLowerCase() || "resume";
/** the words Edit puts in the box */
export const editText = (it) => [it.title, ...(it.lines || [])].filter((x) => String(x || "").trim()).join("\n") || String(it.label || "");

export default function SuggestionCard({ item, busy = false, onAdd, onEdit, onSkip }) {
  if (!item) return null;
  const lines = Array.isArray(item.lines) ? item.lines : [];
  const kind = sectionName(item);
  return (
    <View style={s.card} testID={`v2-card-${item.id}`} accessibilityLabel={`suggested ${kind}: ${item.title || item.label}`}>
      <View style={s.head}>
        <Text style={s.kind} maxFontSizeMultiplier={MAX_FONT_SCALE}>{item.isNew === false ? `update ${kind}` : `new ${kind}`}</Text>
      </View>
      <Text style={s.title} maxFontSizeMultiplier={MAX_FONT_SCALE}>{item.title || item.label}</Text>
      {lines.map((l, i) => (
        <View key={`${i}-${l}`} style={s.lineRow}>
          <Text style={s.dot} maxFontSizeMultiplier={MAX_FONT_SCALE}>•</Text>
          <Text style={s.line} maxFontSizeMultiplier={MAX_FONT_SCALE}>{l}</Text>
        </View>
      ))}
      <View style={s.actions}>
        <Pressable onPress={() => onAdd?.(item)} disabled={busy} style={({ pressed }) => [s.btn, s.primary, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel={`add ${item.title || item.label}`} testID={`v2-card-add-${item.id}`}>
          <Ionicons name="add" size={15} color={T.white} />
          <Text style={[s.btnText, s.primaryText]} maxFontSizeMultiplier={MAX_FONT_SCALE}>Add</Text>
        </Pressable>
        <Pressable onPress={() => onEdit?.(item)} disabled={busy} style={({ pressed }) => [s.btn, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel={`edit ${item.title || item.label}`} testID={`v2-card-edit-${item.id}`}>
          <Ionicons name="create-outline" size={15} color={T.ink} />
          <Text style={s.btnText} maxFontSizeMultiplier={MAX_FONT_SCALE}>Edit</Text>
        </Pressable>
        <Pressable onPress={() => onSkip?.(item)} disabled={busy} style={({ pressed }) => [s.btn, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel={`skip ${item.title || item.label}`} testID={`v2-card-skip-${item.id}`}>
          <Text style={s.btnText} maxFontSizeMultiplier={MAX_FONT_SCALE}>Skip</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginLeft: 38, marginBottom: 12, padding: 12, borderRadius: 16, backgroundColor: T.card, borderWidth: 1, borderColor: T.line, gap: 4 },
  head: { flexDirection: "row" },
  kind: { fontFamily: F.bodyBold, fontSize: 11.5, color: T.ink, backgroundColor: T.yellowSoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  title: { fontFamily: F.bodyBold, fontSize: 15, color: T.ink, marginTop: 4 },
  lineRow: { flexDirection: "row", gap: 6 },
  dot: { fontFamily: F.body, fontSize: 14, color: T.textMuted, lineHeight: 20 },
  line: { flex: 1, fontFamily: F.body, fontSize: 14, color: T.ink, lineHeight: 20 },
  actions: { flexDirection: "row", gap: 8, marginTop: 8 },
  btn: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: T.line, backgroundColor: T.card },
  primary: { backgroundColor: T.ink, borderColor: T.ink },
  btnText: { fontFamily: F.bodySemi, fontSize: 13.5, color: T.ink },
  primaryText: { color: T.white },
  pressed: { opacity: 0.7 },
});
