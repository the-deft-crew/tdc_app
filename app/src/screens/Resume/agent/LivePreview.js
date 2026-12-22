// app/src/screens/Resume/agent/LivePreview.js — feat/coach-agent: the resume as it is now, beside the chat.
// A small page (the same render as the PDF, studio/TemplateThumb) that changes after every coach turn, with the V4 score;
// tap it for the full page. The page is drawn only once there is something on it.
import React, { useState } from "react";
import { View, Text, Pressable, Modal, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import TemplateThumb from "../studio/TemplateThumb";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

export default function LivePreview({ resume, v4, working }) {
  const [open, setOpen] = useState(false);
  if (!resume) return null;
  const big = 320;
  const score = v4 && typeof v4.score === "number" ? v4.score : null;
  return (
    <View style={s.row} testID="agent-preview">
      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => [s.thumb, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel="see your resume" testID="agent-preview-open">
        <TemplateThumb resume={resume} templateId={resume.template} styles={resume.customStyles || {}} width={54} height={76} />
      </Pressable>
      <View style={s.copy}>
        <Text style={s.score} maxFontSizeMultiplier={MAX_FONT_SCALE} testID="agent-score">{score != null ? `${score}% · ${v4.label || ""}` : "your resume"}</Text>
        <Text style={s.hint} maxFontSizeMultiplier={MAX_FONT_SCALE} numberOfLines={2}>{working && working.title ? `working on: ${working.title}` : "it updates as we talk. tap to see the page."}</Text>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle} maxFontSizeMultiplier={MAX_FONT_SCALE}>your resume now</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={8} accessibilityRole="button" accessibilityLabel="close" style={s.close}>
                <Ionicons name="close" size={22} color={T.ink} />
              </Pressable>
            </View>
            {open ? <TemplateThumb resume={resume} templateId={resume.template} styles={resume.customStyles || {}} width={big} height={big * 1.414} interactive /> : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 16, marginBottom: 6, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: T.line, backgroundColor: T.card },
  thumb: { width: 56, height: 78, borderRadius: 6, overflow: "hidden", borderWidth: 1, borderColor: T.line, backgroundColor: "#fff" },
  copy: { flex: 1 },
  score: { fontFamily: F.bodyBold, fontSize: 14, color: T.ink },
  hint: { fontFamily: F.body, fontSize: 12.5, color: T.textMuted, marginTop: 2 },
  overlay: { flex: 1, backgroundColor: T.overlay, alignItems: "center", justifyContent: "center", padding: 16 },
  sheet: { backgroundColor: T.paper, borderRadius: 18, padding: 12, gap: 8 },
  sheetHead: { flexDirection: "row", alignItems: "center" },
  sheetTitle: { flex: 1, fontFamily: F.heading, fontSize: 17, color: T.ink },
  close: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.7 },
});
