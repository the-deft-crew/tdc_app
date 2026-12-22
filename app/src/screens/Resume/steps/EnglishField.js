// app/src/screens/Resume/steps/EnglishField.js
// fix/coach-input: the resume is always English. A builder field typed in Urdu / Sindhi (or any other) script shows a
// small note under it, "resume is in English, tap to translate", with a translate button: the field then holds the
// English. Script text is never saved as it is (the server's save guard translates it or refuses the save), and the
// PDF never prints it. EnglishField is a TextInput with the note, EnglishInput a ui/Input with it, EnglishNote the note alone.
import React, { forwardRef, useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import LoadingRing from "../../../ui/LoadingRing";
import Input from "../../../ui/Input";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";
import { translateText } from "../../../resume/coach";
import { nonLatin } from "../../../utils/resumeEnglish";

export const NOTE = "resume is in English, tap to translate";
export const FAILED = "please write this part in English or try again";

export function EnglishNote({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);
  const show = typeof value === "string" && nonLatin(value);
  useEffect(() => { if (!show) setErr(""); }, [show]);
  if (!show) return null;
  const go = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const english = await translateText(value);
      if (!live.current) return;
      if (english && !nonLatin(english)) onChange?.(english); else setErr(FAILED);
    } catch (e) {
      if (live.current) setErr(e?.response?.data?.message || FAILED);
    } finally { if (live.current) setBusy(false); }
  };
  return (
    <View style={s.row} testID="english-note">
      <Text style={[s.note, !!err && s.err]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={MAX_FONT_SCALE}>{err || NOTE}</Text>
      <Pressable onPress={go} disabled={busy} hitSlop={8} style={({ pressed }) => [s.btn, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel="translate to English" accessibilityState={{ busy, disabled: busy }} testID="english-translate">
        {busy ? <LoadingRing size="small" color={T.ink} /> : <Text style={s.btnText} maxFontSizeMultiplier={MAX_FONT_SCALE}>translate</Text>}
      </Pressable>
    </View>
  );
}

const EnglishField = forwardRef(function EnglishField(props, ref) {
  return (
    <>
      <TextInput ref={ref} {...props} />
      <EnglishNote value={props.value} onChange={props.onChangeText} />
    </>
  );
});
export default EnglishField;
// the same for the steps that use ui/Input
export const EnglishInput = forwardRef(function EnglishInput(props, ref) {
  return (
    <>
      <Input ref={ref} {...props} />
      <EnglishNote value={props.value} onChange={props.onChangeText} />
    </>
  );
});

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 6, marginBottom: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: T.yellowSoft },
  note: { flexShrink: 1, fontFamily: F.bodyMedium, fontSize: 12.5, color: T.ink },
  err: { color: T.danger },
  btn: { minHeight: 32, paddingHorizontal: 12, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: T.yellow },
  pressed: { opacity: 0.75 },
  btnText: { fontFamily: F.bodyBold, fontSize: 12.5, color: T.ink },
});
