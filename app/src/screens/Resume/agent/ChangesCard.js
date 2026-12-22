// app/src/screens/Resume/agent/ChangesCard.js — feat/coach-agent: what one coach turn changed on the resume.
// One line per entry ("added Raftar (project)", "updated tdc (2 more details)", "deleted Legalsahulat"), an Edit button on
// each entry still on the resume, and one Undo for the whole turn. The server builds the labels (services/coachAgent).
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

const ICON = { added: "add-circle", updated: "create", rewritten: "sparkles", deleted: "trash", moved: "swap-horizontal", merged: "git-merge", removed: "remove-circle", skills: "pricetags", summary: "document-text", contact: "person", target: "flag", undone: "arrow-undo" };
const EDITABLE = new Set(["added", "updated", "rewritten", "moved", "merged", "removed"]);

export default function ChangesCard({ changes = [], turn = null, undone = false, busy = false, onUndo, onEdit }) {
  if (!changes.length) return null;
  return (
    <View style={s.card} testID="agent-changes" accessible={false}>
      <View style={s.head}>
        <Ionicons name="checkmark-circle" size={16} color={T.success} />
        <Text style={s.title} maxFontSizeMultiplier={MAX_FONT_SCALE}>{undone ? "undone" : "changed on your resume"}</Text>
        {turn != null && !undone && onUndo ? (
          <Pressable onPress={onUndo} disabled={busy} hitSlop={6} style={({ pressed }) => [s.undo, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel="undo these changes" testID="agent-undo">
            <Ionicons name="arrow-undo" size={14} color={T.ink} />
            <Text style={s.undoText} maxFontSizeMultiplier={MAX_FONT_SCALE}>undo</Text>
          </Pressable>
        ) : null}
      </View>
      {changes.map((c, i) => (
        <View key={`${c.entryId || c.section}-${i}`} style={s.row} testID="agent-change">
          <Ionicons name={ICON[c.kind] || "ellipse"} size={15} color={c.kind === "deleted" ? T.danger : T.ink} />
          <Text style={[s.label, undone && s.struck]} maxFontSizeMultiplier={MAX_FONT_SCALE}>{c.label}</Text>
          {!undone && c.entryId && EDITABLE.has(c.kind) && onEdit ? (
            <Pressable onPress={() => onEdit(c)} hitSlop={6} style={({ pressed }) => [s.edit, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel={`edit ${c.title || "this entry"}`} testID="agent-edit">
              <Text style={s.editText} maxFontSizeMultiplier={MAX_FONT_SCALE}>edit</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { alignSelf: "stretch", marginBottom: 12, marginLeft: 38, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: T.line, backgroundColor: T.successBg, gap: 4 },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { flex: 1, fontFamily: F.bodySemi, fontSize: 12.5, color: T.success },
  undo: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: 10, borderRadius: 12, backgroundColor: T.card, borderWidth: 1, borderColor: T.line },
  undoText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 32 },
  label: { flex: 1, fontFamily: F.body, fontSize: 14, color: T.ink, lineHeight: 19 },
  struck: { textDecorationLine: "line-through", color: T.textMuted },
  edit: { minHeight: 32, minWidth: 44, paddingHorizontal: 8, alignItems: "center", justifyContent: "center" },
  editText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink, textDecorationLine: "underline" },
  pressed: { opacity: 0.6 },
});
