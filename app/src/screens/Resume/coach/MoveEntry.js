// app/src/screens/Resume/coach/MoveEntry.js (coach fix): "move to another section" on a saved entry in the builder,
// next to edit and delete, so a student can fix an old entry saved in the wrong place (a project saved as a
// certificate). Nothing moves by itself: the student picks the section. The server moves it (keeping the title, the
// place, the lines and the dates) and sends back the resume and the new score, which replace the builder's copy.
//   <MoveEntry resumeId field="certifications" item={entry} onMoved={(resume) => …} />
// It shows nothing for an entry the server can't know (a guest resume, an entry not saved yet).
import React, { useState } from "react";
import { View, Text, Pressable, Modal, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { moveEntry } from "../../../resume/strength";
import { MOVE_TO } from "./EntryCard";
import { color as T, font as F, MAX_FONT_SCALE as M } from "../../../theme/tokens";

const SECTION_OF_FIELD = { workExperience: "experience" };
export const targetsFor = (field) => MOVE_TO.filter(([k]) => k !== (SECTION_OF_FIELD[field] || field));
export const canMove = (resumeId, item) => !!(resumeId && item && item._id && !String(resumeId).startsWith("guest_"));

export default function MoveEntry({ resumeId, field, item, onMoved, label }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!canMove(resumeId, item)) return null;
  const name = label || item.name || item.title || item.position || item.role || item.degree || "this entry";
  const pick = async (to) => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const d = await moveEntry(resumeId, { field, entryId: String(item._id), to });
      if (d && d.resume) onMoved?.(d.resume, d);
      setOpen(false);
    } catch {
      setErr("not moved. try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Pressable onPress={() => { setErr(""); setOpen(true); }} hitSlop={8} style={{ marginRight: 12 }} accessibilityRole="button" accessibilityLabel={`move ${name} to another section`} testID={`move-${field}-${item._id}`}>
        <Ionicons name="swap-horizontal-outline" size={20} color={T.ink} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.back} onPress={() => !busy && setOpen(false)} accessibilityLabel="close">
          <Pressable style={s.sheet} onPress={() => {}}>
            <Text style={s.title} maxFontSizeMultiplier={M} numberOfLines={3}>move “{String(name).slice(0, 80)}” to</Text>
            {targetsFor(field).map(([k, l]) => (
              <Pressable key={k} onPress={() => pick(k)} disabled={busy} style={[s.row, busy && s.off]} accessibilityRole="button" accessibilityLabel={`move to ${l}`} testID={`move-to-${k}`}>
                <Text style={s.rowText} maxFontSizeMultiplier={M}>{l}</Text>
              </Pressable>
            ))}
            {err ? <Text style={s.err} maxFontSizeMultiplier={M}>{err}</Text> : null}
            <Pressable onPress={() => setOpen(false)} disabled={busy} style={s.cancel} accessibilityRole="button" accessibilityLabel="cancel">
              <Text style={s.cancelText} maxFontSizeMultiplier={M}>cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: T.overlay, justifyContent: "flex-end" },
  sheet: { backgroundColor: T.card, padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  title: { fontFamily: F.bodyBold, fontSize: 16, color: T.ink, marginBottom: 8, flexShrink: 1 },
  row: { minHeight: 44, justifyContent: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderColor: T.line },
  rowText: { fontFamily: F.body, fontSize: 15, color: T.ink },
  off: { opacity: 0.5 },
  err: { color: T.danger, marginTop: 8 },
  cancel: { minHeight: 44, justifyContent: "center", alignItems: "center", marginTop: 8 },
  cancelText: { fontFamily: F.bodyMedium, fontSize: 15, color: T.textMuted },
});
