// app/src/screens/Resume/steps/StandardNotice.js — feat/coach-v2-marker: the builder's "not saved yet" box for a save the
// resume standard refused (resume/standard.js): the line in the student's language, the refused line highlighted, "what
// you typed is still here", and "go to it" when the student has moved to another step. Uses react-native and
// @expo/vector-icons only.
//   <StandardNotice notice={standardNotice(...)} onClose onGoTo? />
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

const GO = { en: "go to it", roman_ur: "wahan chalein", ur: "وہاں جائیں", sd: "اتي هلو" };

export default function StandardNotice({ notice, onClose, onGoTo }) {
  if (!notice) return null;
  const rtl = notice.lang === "ur" || notice.lang === "sd";
  const dir = { textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" };
  const line = notice.line?.text;
  return (
    <View testID="standard-notice" accessibilityRole="alert" accessibilityLiveRegion="polite"
      style={{ backgroundColor: T.yellowSoft, borderColor: T.yellow, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[{ flex: 1, fontFamily: F.bodyBold, fontSize: 15, color: T.ink }, dir]}>{notice.title}</Text>
        {onClose ? (
          <TouchableOpacity testID="standard-close" onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="close">
            <Ionicons name="close" size={18} color={T.ink} />
          </TouchableOpacity>
        ) : null}
      </View>
      <Text testID="standard-text" maxFontSizeMultiplier={MAX_FONT_SCALE} style={[{ fontFamily: F.body, fontSize: 14, color: T.ink, marginTop: 4 }, dir]}>{notice.text}</Text>
      {line ? (
        <Text testID="standard-line" maxFontSizeMultiplier={MAX_FONT_SCALE} accessibilityLabel={`this line: ${line}`}
          style={{ fontFamily: F.bodySemi, fontSize: 14, color: T.ink, backgroundColor: T.yellow, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, marginTop: 8, alignSelf: "flex-start" }}>
          “{line}”
        </Text>
      ) : null}
      <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[{ fontFamily: F.body, fontSize: 13, color: T.textMuted, marginTop: 6 }, dir]}>{notice.kept}</Text>
      {onGoTo ? (
        <TouchableOpacity testID="standard-goto" onPress={onGoTo} accessibilityRole="button" style={{ alignSelf: "flex-start", minHeight: 32, justifyContent: "center", marginTop: 4 }}>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={{ fontFamily: F.bodySemi, fontSize: 13, color: T.ink, textDecorationLine: "underline" }}>{GO[notice.lang] || GO.en}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
