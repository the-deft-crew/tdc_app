// app/src/screens/Resume/coach/ChatInputBar.js
// fix/coach-input: the coach chat's answer bar. One rounded bar that grows to 5 lines and then scrolls; the mic (~20 px)
// and the voice language chip inside it on the right; a round yellow send button with a black arrow (grey when empty,
// a pressed state, a spinner while sending).
// Why its own text: the box used to be the chat screen's state, so every key re-rendered the whole screen (the score,
// the spelling text, every bubble). On a slow phone the box then got an older value back and characters were lost
// (fast typing, the Urdu keyboard, autocorrect). The text now lives here: a key re-renders only this bar, and nothing
// else ever writes it except, through the ref, exactly what the screen did before: clear() on send, restore() after a
// failed send (only into an empty box), set() for "edit" on a card. A server reply or an autosave can't touch it.
// Urdu / Sindhi text (mostly Arabic-script letters) aligns right, right to left; English stays left.
// Batch 3 (coachChatV2 on): no language chip or menu; the mic sends no language (the server detects it). The heard
// words go in the box to edit; when the server wasn't sure, a small "check this" line shows until the box is edited
// or sent. Flag off: the chip, the menu and the language sent, as before.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import LoadingRing from "../../../ui/LoadingRing";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";
import { VOICE_LANGS, loadVoiceLang, saveVoiceLang, isRtlText } from "../../../resume/voiceLang";
import VoiceButton, { RecordingStrip, openSettings, MSG as VOICE_MSG } from "./VoiceButton";
import useFlag from "../../../hooks/useFlag";
import { COACH_V2_FLAG } from "../../../resume/coach";

export const MAX_LEN = 1500;
const LINE = 21;
const MAX_LINES = 5;
const PAD = 7; // the box's top and bottom padding (part of its height)
const MIN_H = LINE + PAD * 2;
const MAX_H = LINE * MAX_LINES + PAD * 2; // 5 lines, then it scrolls
export const joinVoice = (draft, text) => [String(draft || "").trim(), String(text || "").trim()].filter(Boolean).join(" ").slice(0, MAX_LEN);
const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

// the hook is picked once (a test may mock safe-area without it), then called on every render: no conditional hook
const useInsets = typeof useSafeAreaInsets === "function" ? useSafeAreaInsets : () => ({ bottom: 0 });

function ChatInputBar({ busy = false, speakOn = false, placeholder, onSend, onFocus, onBlur, onTyping }, ref) {
  const [text, setText] = useState("");
  const [height, setHeight] = useState(MIN_H);
  const [focused, setFocused] = useState(false);
  const [lang, setLang] = useState("en");
  const [menu, setMenu] = useState(false);
  const [voice, setVoice] = useState(null); // VoiceButton's status
  const auto = useFlag(COACH_V2_FLAG) === true; // one mic, no picker
  const [unsure, setUnsure] = useState(false); // the server wasn't sure of the words: "check this"
  const textRef = useRef("");
  textRef.current = text;
  const voicedRef = useRef(false); // feat/coach-agent: the box holds words from the mic (sent marked as spoken)
  const cbs = useRef({});
  cbs.current = { onSend, onTyping };
  const insets = useInsets();

  useEffect(() => { if (auto) return undefined; let live = true; loadVoiceLang().then((l) => { if (live) setLang(l); }); return () => { live = false; }; }, [auto]);

  const change = useCallback((t) => {
    if (t && !textRef.current) cbs.current.onTyping?.();
    textRef.current = t;
    setText(t);
    setUnsure(false);
  }, []);
  useImperativeHandle(ref, () => ({
    get: () => textRef.current,
    clear: () => { textRef.current = ""; voicedRef.current = false; setText(""); setUnsure(false); },
    restore: (submitted) => setText((draft) => { const v = draft || String(submitted || "").slice(0, MAX_LEN); textRef.current = v; return v; }),
    set: (v) => { const t = String(v || "").slice(0, MAX_LEN); textRef.current = t; voicedRef.current = false; setText(t); },
    voiced: () => voicedRef.current,
  }), []);
  const addVoice = useCallback((words, meta) => {
    voicedRef.current = true;
    setUnsure(!!(meta && meta.confident === false));
    setText((draft) => { const v = joinVoice(draft, words); textRef.current = v; return v; });
    cbs.current.onTyping?.();
  }, []);
  const pick = (code) => { setLang(code); setMenu(false); saveVoiceLang(code); };

  const empty = !text.trim();
  const recording = voice && voice.state === "recording";
  const working = voice && voice.state === "working";
  const rtl = isRtlText(text);
  const chip = VOICE_LANGS.find((l) => l.code === lang) || VOICE_LANGS[0];
  const near = text.length >= MAX_LEN - 200;
  return (
    <View style={{ paddingBottom: focused ? 0 : insets.bottom || 0 }} testID="coach-input-bar">
      {speakOn && !auto && menu && (
        <View style={s.menu} accessibilityRole="radiogroup" accessibilityLabel="voice language" testID="coach-voice-langs">
          {VOICE_LANGS.map((l) => (
            <Pressable key={l.code} onPress={() => pick(l.code)} style={[s.langOption, l.code === lang && s.langOn]}
              accessibilityRole="radio" accessibilityState={{ selected: l.code === lang }} accessibilityLabel={`speak in ${l.code === "en" ? "English" : l.code === "ur" ? "Urdu" : "Sindhi"}`}>
              <Text style={s.langText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{l.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={s.row}>
        <View style={[s.bar, focused && s.barFocused, recording && s.barRecording]}>
          {(recording || working) && (
            <View style={s.strip} accessibilityLiveRegion="polite" testID="coach-recording">
              {recording ? <View style={s.dot} /> : null}
              <Text style={s.stripText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{recording ? clock(voice.elapsed || 0) : "turning your words into text..."}</Text>
              {recording && <RecordingStrip level={voice.level} />}
              {recording && <Text style={s.stripHint} maxFontSizeMultiplier={MAX_FONT_SCALE}>tap to stop</Text>}
            </View>
          )}
          <View style={s.inner}>
            <TextInput
              value={text}
              onChangeText={change}
              onFocus={() => { setFocused(true); setMenu(false); onFocus?.(); }}
              onBlur={() => { setFocused(false); onBlur?.(); }}
              onContentSizeChange={(e) => setHeight(Math.max(MIN_H, Math.min(MAX_H, Math.ceil(e?.nativeEvent?.contentSize?.height || 0))))}
              multiline
              scrollEnabled
              placeholder={placeholder || (speakOn ? "type or speak your answer…" : "type your answer…")}
              placeholderTextColor={T.textFaint}
              maxLength={MAX_LEN}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              autoCorrect
              style={[s.input, { height, textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }]}
              accessibilityLabel="your answer"
              testID="coach-answer-input"
            />
            {speakOn && !auto && (
              <Pressable onPress={() => setMenu((m) => !m)} disabled={recording || working} hitSlop={8} style={({ pressed }) => [s.chip, pressed && s.pressedChip]}
                accessibilityRole="button" accessibilityLabel={`voice language: ${chip.code === "en" ? "English" : chip.code === "ur" ? "Urdu" : "Sindhi"}. tap to change`} testID="coach-voice-lang">
                <Text style={s.chipText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{chip.code === "en" ? "EN" : chip.label}</Text>
              </Pressable>
            )}
            {speakOn && (auto ? <VoiceButton auto disabled={busy} onText={addVoice} onStatus={setVoice} /> : <VoiceButton lang={lang} disabled={busy} onText={addVoice} onStatus={setVoice} />)}
          </View>
        </View>
        <Pressable
          onPress={() => cbs.current.onSend?.()}
          disabled={busy || empty}
          style={({ pressed }) => [s.send, (busy || empty) && s.sendOff, pressed && s.sendPressed]}
          accessibilityRole="button"
          accessibilityLabel="send"
          accessibilityHint="Sends your answer to the resume coach"
          accessibilityState={{ disabled: busy || empty, busy }}
          testID="coach-send"
        >
          {busy ? <LoadingRing size="small" color={T.ink} accessibilityLabel="sending" /> : <Ionicons name="arrow-up" size={22} color={empty ? T.textFaint : T.ink} />}
        </Pressable>
      </View>
      {!!(voice && voice.msg) && (
        <View style={s.msgRow}>
          <Text style={[s.msg, !voice.note && s.msgError]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={MAX_FONT_SCALE} testID="coach-voice-msg">{voice.msg}</Text>
          {voice.settings && (
            <Pressable onPress={openSettings} hitSlop={10} accessibilityRole="link" accessibilityLabel="open settings" testID="coach-open-settings">
              <Text style={s.link} maxFontSizeMultiplier={MAX_FONT_SCALE}>open settings</Text>
            </Pressable>
          )}
        </View>
      )}
      {auto && unsure && !empty && !(voice && voice.msg) && !recording && !working && (
        <Text style={[s.msg, s.check]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={MAX_FONT_SCALE} testID="coach-voice-check">{VOICE_MSG.check}</Text>
      )}
      {near && <Text style={s.count} maxFontSizeMultiplier={MAX_FONT_SCALE}>{text.length}/{MAX_LEN}</Text>}
    </View>
  );
}

export default forwardRef(ChatInputBar);

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  bar: { flex: 1, minWidth: 0, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: T.line, backgroundColor: T.card, paddingStart: 16, paddingEnd: 6, paddingVertical: 6 },
  barFocused: { borderColor: T.ink },
  barRecording: { borderColor: T.danger },
  inner: { flexDirection: "row", alignItems: "flex-end", gap: 2 },
  input: { flex: 1, minWidth: 0, fontFamily: F.body, fontSize: 15, lineHeight: LINE, color: T.ink, paddingTop: PAD, paddingBottom: PAD, paddingHorizontal: 0, textAlignVertical: "top" },
  chip: { height: 36, minWidth: 36, paddingHorizontal: 8, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  pressedChip: { backgroundColor: T.sand },
  chipText: { fontFamily: F.bodyBold, fontSize: 12, color: T.textMuted },
  strip: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 4, paddingBottom: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: T.danger },
  stripText: { fontFamily: F.bodyBold, fontSize: 13, color: T.ink, fontVariant: ["tabular-nums"] },
  stripHint: { fontFamily: F.body, fontSize: 12, color: T.textMuted },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: T.yellow },
  sendOff: { backgroundColor: T.sand },
  sendPressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
  menu: { flexDirection: "row", gap: 6, alignSelf: "flex-end", marginBottom: 6, padding: 4, borderRadius: 18, backgroundColor: T.card, borderWidth: 1, borderColor: T.line },
  langOption: { minHeight: 36, paddingHorizontal: 12, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  langOn: { backgroundColor: T.yellowSoft },
  langText: { fontFamily: F.bodySemi, fontSize: 14, color: T.ink },
  msgRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6, paddingHorizontal: 6 },
  msg: { flexShrink: 1, fontFamily: F.bodyMedium, fontSize: 12.5, color: T.textMuted },
  msgError: { color: T.danger },
  check: { fontFamily: F.bodyBold, color: T.ink, marginTop: 6, paddingHorizontal: 6 },
  link: { fontFamily: F.bodyBold, fontSize: 12.5, color: T.ink, textDecorationLine: "underline" },
  count: { alignSelf: "flex-end", fontFamily: F.body, fontSize: 11.5, color: T.textMuted, marginTop: 4, marginEnd: 60 },
});
