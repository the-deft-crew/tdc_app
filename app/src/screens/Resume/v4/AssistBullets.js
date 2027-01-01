// app/src/screens/Resume/v4/AssistBullets.js (coach v4, flag resumeCoachV4): "Improve with AI" for experience, projects
// and activities. The student's rough notes go in; 3 bullet options come back (numbers the student didn't give are
// [X], never invented); "use this" adds the line, "edit" puts it in the notes to change, "more options" asks for 3 new
// ones. When the AI is down or busy, a friendly line says so (a 429: "wait a moment"): writing by hand always works.
//   <AssistBullets section="experience|projects|activities|volunteering" title role onUse={(line) => …} initialNotes? />
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { assistBullets } from '../../../resume/strength';
import { color as T, font as F, MAX_FONT_SCALE as M } from '../../../theme/tokens';
import EnglishField from "../steps/EnglishField"; // fix/coach-input: Urdu / Sindhi typed here → "resume is in English, tap to translate"
import { slowDownText } from "../../../resume/slowDown";

export const AI_DOWN = "AI couldn't help right now. You can still write it yourself: start with a verb and say what changed.";
/** a 429 → the friendly "wait a moment" line; else the server's own message (too short, unavailable), else a plain one */
export function assistError(e) {
  const slow = slowDownText(e);
  if (slow) return slow;
  const m = e?.response?.data?.error?.message || e?.response?.data?.message;
  return typeof m === 'string' && m.trim() ? m : AI_DOWN;
}
export const hasPlaceholder = (t) => /\[[^\]\n]{0,24}\]/.test(String(t || ''));

export default function AssistBullets({ section = 'experience', title = '', role = '', onUse, initialNotes = '' }) {
  const [notes, setNotes] = useState(initialNotes);
  const [options, setOptions] = useState([]);
  const [seen, setSeen] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [used, setUsed] = useState({});

  const ask = async (more) => {
    if (busy) return;
    if (String(notes).trim().split(/\s+/).filter(Boolean).length < 2) { setErr('write a few words about what you did first (rough notes are fine).'); return; }
    setBusy(true); setErr('');
    try {
      const exclude = more ? [...seen, ...options] : [];
      const d = await assistBullets({ notes, section, title, role, exclude: exclude.slice(-12) });
      const list = Array.isArray(d?.options) ? d.options.filter((x) => typeof x === 'string' && x.trim()) : [];
      if (!list.length) setErr(AI_DOWN);
      setSeen((s) => [...s, ...options]);
      setOptions(list.slice(0, 3));
      setUsed({});
    } catch (e) {
      setErr(assistError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.box} testID={`assist-bullets-${section}`}>
      <View style={s.head}>
        <Ionicons name="sparkles-outline" size={16} color={T.ink} />
        <Text style={s.title} maxFontSizeMultiplier={M}>Improve with AI</Text>
      </View>
      <Text style={s.hint} maxFontSizeMultiplier={M}>write what you did in your own words. we turn it into 3 strong lines to choose from.</Text>
      <EnglishField
        value={notes}
        onChangeText={setNotes}
        placeholder="e.g. ran the society's instagram, more people came to events"
        placeholderTextColor={T.textFaint}
        multiline
        maxLength={600}
        style={s.input}
        accessibilityLabel="your notes for the AI"
        testID="assist-notes"
      />
      <TouchableOpacity onPress={() => ask(false)} disabled={busy} style={[s.btn, busy && s.off]} accessibilityRole="button" accessibilityLabel="improve with AI" testID="assist-improve">
        {busy ? <ActivityIndicator size="small" color={T.ink} /> : <Text style={s.btnText} maxFontSizeMultiplier={M}>{options.length ? 'try again with my notes' : 'improve with AI'}</Text>}
      </TouchableOpacity>
      {err ? <Text style={s.err} accessibilityRole="alert" maxFontSizeMultiplier={M} testID="assist-error">{err}</Text> : null}
      {options.map((o, i) => (
        <View key={`${i}:${o}`} style={s.opt} testID={`assist-option-${i}`}>
          <Text style={s.optText} maxFontSizeMultiplier={M}>{o}</Text>
          <View style={s.row}>
            <TouchableOpacity onPress={() => { onUse?.(o); setUsed((u) => ({ ...u, [i]: true })); }} disabled={!!used[i]} style={[s.small, used[i] && s.off]} accessibilityRole="button" accessibilityLabel={`use this line: ${o}`} testID={`assist-use-${i}`}>
              <Text style={s.smallText} maxFontSizeMultiplier={M}>{used[i] ? 'added' : 'use this'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setNotes(o)} style={s.small} accessibilityRole="button" accessibilityLabel={`edit this line: ${o}`} testID={`assist-edit-${i}`}>
              <Text style={s.smallText} maxFontSizeMultiplier={M}>edit</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
      {options.some(hasPlaceholder) ? <Text style={s.note} maxFontSizeMultiplier={M} testID="assist-placeholder-note">[X] means a number only you know: replace it with your real number, or remove it.</Text> : null}
      {options.length ? (
        <TouchableOpacity onPress={() => ask(true)} disabled={busy} style={s.more} accessibilityRole="button" accessibilityLabel="more options" testID="assist-more">
          <Text style={s.moreText} maxFontSizeMultiplier={M}>more options</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export const s = StyleSheet.create({
  box: { backgroundColor: T.card, borderRadius: 14, borderWidth: 1, borderColor: T.line, padding: 12, marginTop: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: F.bodyBold, fontSize: 14, color: T.ink },
  hint: { fontFamily: F.body, fontSize: 12, color: T.textMuted, marginTop: 4 },
  input: { minHeight: 64, borderWidth: 1, borderColor: T.line, borderRadius: 10, padding: 10, marginTop: 8, fontFamily: F.body, fontSize: 14, color: T.ink, textAlignVertical: 'top', backgroundColor: T.paper },
  btn: { minHeight: 44, borderRadius: 22, backgroundColor: T.yellow, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  btnText: { fontFamily: F.bodyBold, fontSize: 14, color: T.ink },
  off: { opacity: 0.55 },
  err: { fontFamily: F.body, fontSize: 12.5, color: '#8A5A00', marginTop: 8 },
  opt: { borderTopWidth: 1, borderTopColor: T.line, paddingTop: 10, marginTop: 10 },
  optText: { fontFamily: F.body, fontSize: 14, color: T.ink, lineHeight: 20 },
  row: { flexDirection: 'row', gap: 8, marginTop: 6 },
  small: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: T.ink, alignItems: 'center', justifyContent: 'center' },
  smallText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  note: { fontFamily: F.body, fontSize: 12, color: T.textMuted, marginTop: 8 },
  more: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: F.bodyBold, fontSize: 13, color: T.ink, textDecorationLine: 'underline' },
});
