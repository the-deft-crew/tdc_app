// app/src/screens/Resume/coach/VoiceButton.js
// fix/coach-input: the small mic inside the coach's answer bar (flags resumeV2 + resumeSpeak). Tap to start, tap again to
// stop; a minute at most (it stops by itself at 60 s with a note). While recording the bar shows a red dot, the timer and
// a simple level (expo-av metering). The words go to the server with the chosen language (en / ur / sd) and come back
// as text in the box for the student to check: never sent by themselves. The recording is deleted from the phone after
// it's sent, and the server doesn't keep it. Mic not allowed: one friendly line with "open settings".
// Uses the installed expo-av (like HoldToTalk); nothing native is loaded until the mic is tapped.
import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View, Text, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import LoadingRing from "../../../ui/LoadingRing";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";
import { transcribe, transcribeAuto } from "../../../resume/coach";
import { slowDownText } from "../../../resume/slowDown";

const av = () => require("expo-av").Audio;
const fsLegacy = () => require("expo-file-system/legacy");

export const MAX_MS = 60000;
export const MSG = {
  denied: "allow the microphone to answer by talking.",
  autoStop: "stopped at 1 minute. check the text, then send.",
  short: "tap the mic, talk, then tap again to stop.",
  empty: "we didn't catch that. try again a little closer to the phone.",
  tooLong: "keep it under a minute.",
  failed: "couldn't turn that into text. try again or type it.",
  start: "couldn't start recording. try again in a moment.",
  check: "check this: we may have heard some words wrong.",
};
export const openSettings = () => Linking.openSettings().catch(() => {});
const quietMode = () => av().setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true, shouldDuckAndroid: true, playThroughEarpieceAndroid: false }).catch(() => {});
const levelOf = (db) => (typeof db === "number" ? Math.max(0, Math.min(1, (db + 60) / 60)) : 0);
const deleteFile = (uri) => { if (uri) fsLegacy().deleteAsync(uri, { idempotent: true }).catch(() => {}); };

/** what went wrong, as the line under the bar (feat/coach-limits: a 429 → the friendly "wait a moment" line in lang) */
export function voiceError(e, lang) {
  const status = e?.response?.status;
  const slow = slowDownText(e, lang);
  if (slow) return slow;
  if (status === 413) return MSG.tooLong;
  return MSG.failed;
}

/**
 * onText(text, { confident, language }): the recognised words (appended to the box by the bar)
 * auto (Batch 3, coachChatV2): no language sent, the server detects it; confident false → the caller shows "check this"
 * onStatus({ state, elapsed, level, msg, settings, note }): what the bar shows (recording strip, the line under it)
 */
export default function VoiceButton({ lang, auto = false, onText, onStatus, disabled = false }) {
  const rec = useRef(null);
  const mounted = useRef(true);
  const starting = useRef(false);
  const stopAsked = useRef(false);
  const startedAt = useRef(0);
  const timer = useRef(null);
  const level = useRef(0);
  const cb = useRef({});
  cb.current = { onText, onStatus, lang, auto };
  const [state, setState] = useState("idle"); // idle | starting | recording | working
  const [elapsed, setElapsed] = useState(0);
  const [lvl, setLvl] = useState(0);
  const [msg, setMsg] = useState(null); // { text, settings?, note? }

  useEffect(() => {
    if (state !== "recording") return undefined;
    const tick = setInterval(() => {
      setElapsed(Math.floor(Math.min(MAX_MS, Date.now() - startedAt.current) / 1000));
      setLvl(level.current);
    }, 200);
    return () => clearInterval(tick);
  }, [state]);

  useEffect(() => {
    cb.current.onStatus?.({ state, elapsed, level: lvl, msg: msg ? msg.text : "", settings: !!msg?.settings, note: !!msg?.note });
  }, [state, elapsed, lvl, msg]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
      const r = rec.current;
      rec.current = null;
      if (r) r.stopAndUnloadAsync().catch(() => {}).finally(() => { deleteFile(r.getURI()); quietMode(); });
    };
  }, []);

  const start = async () => {
    if (starting.current || disabled) return;
    starting.current = true;
    stopAsked.current = false;
    setMsg(null);
    setElapsed(0);
    setLvl(0);
    level.current = 0;
    setState("starting");
    try {
      const Audio = av();
      const perm = await Audio.requestPermissionsAsync();
      if (!mounted.current) return;
      if (!perm || !perm.granted) { setMsg({ text: MSG.denied, settings: true }); setState("idle"); return; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true, staysActiveInBackground: false, shouldDuckAndroid: true, playThroughEarpieceAndroid: false });
      const preset = Audio.RecordingOptionsPresets.HIGH_QUALITY;
      const { recording } = await Audio.Recording.createAsync({
        ...preset,
        isMeteringEnabled: true,
        android: { ...preset.android, numberOfChannels: 1, bitRate: 64000 },
        ios: { ...preset.ios, numberOfChannels: 1, bitRate: 64000 },
      }, (st) => { level.current = levelOf(st && st.metering); }, 150);
      rec.current = recording;
      startedAt.current = Date.now();
      if (!mounted.current) { await stop(); return; }
      setState("recording");
      timer.current = setTimeout(() => stop({ auto: true }), MAX_MS);
      if (stopAsked.current) await stop();
    } catch {
      await quietMode();
      if (mounted.current) { setMsg({ text: MSG.start }); setState("idle"); }
    } finally {
      starting.current = false;
    }
  };

  const stop = async ({ auto = false } = {}) => {
    clearTimeout(timer.current);
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    if (mounted.current) setState("working");
    let uri = null;
    try {
      await r.stopAndUnloadAsync();
      uri = r.getURI();
      if (!mounted.current) return;
      const seconds = (Date.now() - startedAt.current) / 1000;
      if (seconds < 1) { setMsg({ text: MSG.short }); return; }
      await quietMode();
      const heard = cb.current.auto ? await transcribeAuto(uri, Math.min(60, seconds)) : { text: await transcribe(uri, Math.min(60, seconds), cb.current.lang), confident: true, language: null };
      const text = heard.text;
      if (!mounted.current) return;
      if (text) {
        cb.current.onText?.(text, { confident: heard.confident !== false, language: heard.language || null });
        if (auto) setMsg({ text: MSG.autoStop, note: true });
      } else setMsg({ text: MSG.empty });
    } catch (e) {
      if (mounted.current) setMsg({ text: voiceError(e, lang) });
    } finally {
      deleteFile(uri || r.getURI());
      await quietMode();
      if (mounted.current) setState("idle");
    }
  };

  const press = () => {
    if (state === "recording") return stop();
    if (state === "starting") { stopAsked.current = true; return undefined; }
    if (state === "idle") return start();
    return undefined;
  };

  const recording = state === "recording";
  const working = state === "working";
  return (
    <Pressable
      onPress={press}
      disabled={working || (disabled && !recording)}
      hitSlop={10}
      style={({ pressed }) => [s.mic, recording && s.micOn, pressed && !recording && s.pressed, disabled && !recording && s.off]}
      accessibilityRole="button"
      accessibilityLabel={recording ? "stop recording" : "answer by talking"}
      accessibilityHint={recording ? "Stops and turns your words into text" : "Tap to record, tap again to stop. your voice is turned into text and not kept."}
      accessibilityState={{ busy: working, disabled: working || disabled }}
      testID="coach-mic"
    >
      {working ? <LoadingRing size="small" color={T.ink} /> : <Ionicons name={recording ? "stop" : "mic-outline"} size={20} color={recording ? T.white : T.ink} />}
    </Pressable>
  );
}

/**
 * Batch 3 (coachChatV2): the same mic for the builder (in place of HoldToTalk), with its own small line under it:
 * recording / turning into text / the error, and "check this" when the server wasn't sure. The words go to onText
 * (the caller puts them in its box, for the student to edit); never sent by themselves.
 */
export function MicWithStatus({ onText, disabled = false, testID = "builder-mic" }) {
  const [st, setSt] = useState(null);
  const [unsure, setUnsure] = useState(false);
  const got = (text, meta) => { setUnsure(meta && meta.confident === false); onText?.(text, meta); };
  const recording = st && st.state === "recording";
  const working = st && st.state === "working";
  const line = st && st.msg ? st.msg : recording ? `listening… ${Math.floor((st.elapsed || 0) / 60)}:${String((st.elapsed || 0) % 60).padStart(2, "0")} tap to stop` : working ? "turning your words into text..." : unsure ? MSG.check : "tap the mic and talk. your voice is turned into text and not kept.";
  const error = !!(st && st.msg && !st.note);
  return (
    <View style={s.withStatus} testID={testID}>
      <VoiceButton auto disabled={disabled} onText={got} onStatus={(x) => { setSt(x); if (x && x.state === "recording") setUnsure(false); }} />
      {recording ? <RecordingStrip level={st.level} /> : null}
      <Text style={[s.line, error && s.lineError, unsure && !(st && st.msg) && !recording && !working && s.lineCheck]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={MAX_FONT_SCALE} testID={`${testID}-msg`}>{line}</Text>
      {!!(st && st.settings) && <Text onPress={openSettings} style={s.link} accessibilityRole="link" maxFontSizeMultiplier={MAX_FONT_SCALE}>open settings</Text>}
    </View>
  );
}

/** the strip shown in the bar while recording: red dot, timer, a simple level */
export function RecordingStrip({ level = 0 }) {
  const bars = [0.5, 0.8, 1, 0.8, 0.5];
  return (
    <View style={s.levels} accessible={false}>
      {bars.map((k, i) => <View key={i} style={[s.levelBar, { height: 4 + Math.round(14 * Math.max(0.15, level) * k) }]} />)}
    </View>
  );
}

const s = StyleSheet.create({
  mic: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  micOn: { backgroundColor: T.danger },
  pressed: { backgroundColor: T.sand },
  off: { opacity: 0.45 },
  levels: { flexDirection: "row", alignItems: "center", gap: 3, height: 20 },
  levelBar: { width: 3, borderRadius: 2, backgroundColor: T.danger },
  withStatus: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginVertical: 6 },
  line: { flexShrink: 1, fontFamily: F.body, fontSize: 12, color: T.textMuted },
  lineError: { color: T.danger },
  lineCheck: { fontFamily: F.bodyBold, color: T.ink },
  link: { fontFamily: F.bodyBold, fontSize: 12, color: T.ink, textDecorationLine: "underline" },
});
