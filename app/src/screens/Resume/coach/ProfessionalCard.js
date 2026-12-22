// app/src/screens/Resume/coach/ProfessionalCard.js (coach polish, 22 Dec): "make this professional" for one entry.
// The AI rewrites the entry's own words into 2–4 lines (POST /resume/ai/assist/entry: no new facts, [X] where a result is
// missing). The lines come in the chat's editable card (keep / edit / try again): nothing is saved before "keep". Saved
// lines replace the entry's lines (projects: bullets + the description copy for older apps) and clear "needs fix".
// useFixRunner: what a fix's "fix" button does, the same in the coach, the builder and the resume view:
//   merge (a duplicate) / capitals → POST /resume/ai/tidy, one tap; professional → this card; anything else → onOther.
import React, { useEffect, useState } from "react";
import { View, Text, Modal, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";
import BulletPreview from "./BulletPreview";
import { assistEntry, tidyResume } from "../../../resume/strength";
import { withLines, linesOfEntry } from "../../../utils/entryMatch";

const entryOf = (resume, field, entryId) => (resume && Array.isArray(resume[field]) ? resume[field].find((e) => e && String(e._id) === String(entryId)) : null);
export const savedLines = (field, entry, lines) => ({ ...withLines(field, entry, lines), needsFix: false });

export default function ProfessionalCard({ target, resume, resumeId, updateResume, onClose, onSaved }) {
  const [state, setState] = useState({ busy: true, lines: [], error: "" });
  const [round, setRound] = useState(0);
  const field = target && target.field;
  const entryId = target && target.entryId;
  useEffect(() => {
    if (!target) return undefined;
    let live = true;
    setState({ busy: true, lines: [], error: "" });
    assistEntry(resumeId, field, entryId, resume && resume.targetRole)
      .then((d) => { if (live) setState({ busy: false, lines: d && Array.isArray(d.lines) ? d.lines : [], error: d && d.lines && d.lines.length ? "" : "nothing to rewrite yet: add a line on what you did first." }); })
      .catch(() => { if (live) setState({ busy: false, lines: [], error: "the AI can't rewrite this right now. your words are saved: try again in a minute, or edit it in the form." }); });
    return () => { live = false; };
  }, [target && target.entryId, round]);
  if (!target) return null;
  const entry = entryOf(resume, field, entryId);
  const before = entry ? linesOfEntry(field, entry) : [];
  const keep = async (lines) => {
    if (!lines || !lines.length) return;
    setState((x) => ({ ...x, busy: true }));
    try {
      await updateResume(resumeId, (latest) => ({ [field]: (latest[field] || []).map((e) => (e && String(e._id) === String(entryId) ? { ...e, ...savedLines(field, e, lines) } : e)) }));
      onSaved && onSaved();
      onClose && onClose();
    } catch {
      setState((x) => ({ ...x, busy: false, error: "not saved: check your connection and try again." }));
    }
  };
  const sug = { items: state.lines, cards: state.lines.map((l, i) => ({ before: before[i] || "" })) };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose} accessibilityLabel="close" />
      <View style={s.sheet} testID="professional-card">
        <View style={s.grab} />
        <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={MAX_FONT_SCALE}>make this professional</Text>
        {state.busy && !state.lines.length ? <ActivityIndicator color={T.ink} style={s.spin} /> : null}
        {state.lines.length ? (
          <>
            <BulletPreview key={state.lines.join("|")} sug={sug} onKeep={keep} onRetry={() => setRound((n) => n + 1)} disabled={state.busy} />
            {state.lines.some((l) => /\[X\]/.test(l)) ? <Text style={s.note} maxFontSizeMultiplier={MAX_FONT_SCALE} testID="professional-card-x">replace [X] with your real number, or remove it</Text> : null}
          </>
        ) : null}
        {state.error ? <Text style={s.error} maxFontSizeMultiplier={MAX_FONT_SCALE} testID="professional-card-error">{state.error}</Text> : null}
        <Pressable onPress={onClose} style={s.cancel} accessibilityRole="button" accessibilityLabel="cancel" testID="professional-card-cancel">
          <Text style={s.cancelText} maxFontSizeMultiplier={MAX_FONT_SCALE}>cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

// run(fix): one-tap fixes; returns the server's answer (or null). card: render it once on the screen.
export function useFixRunner({ resumeId, resume, replaceResume, updateResume, onOther, onDone }) {
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const tidy = async (body) => {
    setBusy(true);
    try {
      const d = await tidyResume(resumeId, body);
      if (d && d.resume && replaceResume) replaceResume(d.resume);
      onDone && onDone(d);
      return d;
    } catch { return null; } finally { setBusy(false); }
  };
  const run = (f) => {
    if (!f) return null;
    if (f.merge && f.merge.ids) return tidy({ action: "merge", field: f.merge.field, ids: f.merge.ids });
    if (f.tidy === "case") return tidy({ action: "case" });
    if (f.professional && f.professional.entryId) { setTarget(f.professional); return null; }
    return onOther ? onOther(f) : null;
  };
  const card = target ? (
    <ProfessionalCard target={target} resume={resume} resumeId={resumeId} updateResume={updateResume}
      onClose={() => setTarget(null)} onSaved={() => onDone && onDone(null)} />
  ) : null;
  return { run, card, busy };
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(17,17,17,0.25)" },
  sheet: { maxHeight: "80%", backgroundColor: T.paper, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingBottom: 24 },
  grab: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: T.line, marginVertical: 10 },
  title: { fontFamily: F.bodyBold, fontSize: 16, color: T.ink, marginBottom: 8 },
  spin: { marginVertical: 18 },
  note: { fontFamily: F.body, fontSize: 12.5, color: T.textMuted, marginBottom: 6 },
  error: { fontFamily: F.body, fontSize: 13.5, color: T.ink, lineHeight: 19, marginVertical: 8 },
  cancel: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 16 },
  cancelText: { fontFamily: F.bodySemi, fontSize: 13.5, color: T.ink, textDecorationLine: "underline" },
});
