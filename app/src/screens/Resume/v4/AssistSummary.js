// app/src/screens/Resume/v4/AssistSummary.js (coach v4, flag resumeCoachV4): two summary options written from what is
// already on the resume (no contact details are sent; an option with a number the student never gave is dropped by the
// server), and the skill chips: the role kit first, then the AI's suggestions; a tap adds one.
//   <AssistSummary resumeId role onUse={(text) => …} ensureResume? />   <SkillChips resumeId role have={[...]} onAdd={(name) => …} />
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { assistSummary, assistSkills } from '../../../resume/strength';
import { assistError, s } from './AssistBullets';
import { color as T, MAX_FONT_SCALE as M } from '../../../theme/tokens';

export default function AssistSummary({ resumeId, role = '', onUse, ensureResume }) {
  const [options, setOptions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ask = async () => {
    if (busy) return;
    setBusy(true); setErr('');
    try {
      const id = resumeId || (ensureResume ? (await ensureResume())?._id : null);
      if (!id) { setErr('add a few details first (education, a project or an activity), then try again.'); return; }
      const d = await assistSummary(id, role);
      const list = Array.isArray(d?.options) ? d.options.filter((x) => typeof x === 'string' && x.trim()).slice(0, 2) : [];
      if (!list.length) setErr("AI couldn't write a summary right now. You can still write two lines yourself.");
      setOptions(list);
    } catch (e) {
      setErr(assistError(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={s.box} testID="assist-summary">
      <View style={s.head}>
        <Ionicons name="sparkles-outline" size={16} color={T.ink} />
        <Text style={s.title} maxFontSizeMultiplier={M}>Write it with AI</Text>
      </View>
      <Text style={s.hint} maxFontSizeMultiplier={M}>{role ? `2 options aimed at ${role}, from what is already on your resume.` : '2 options from what is already on your resume.'}</Text>
      <TouchableOpacity onPress={ask} disabled={busy} style={[s.btn, busy && s.off]} accessibilityRole="button" accessibilityLabel="write my summary with AI" testID="assist-summary-go">
        {busy ? <ActivityIndicator size="small" color={T.ink} /> : <Text style={s.btnText} maxFontSizeMultiplier={M}>{options.length ? 'two new options' : 'write 2 options'}</Text>}
      </TouchableOpacity>
      {err ? <Text style={s.err} accessibilityRole="alert" maxFontSizeMultiplier={M} testID="assist-error">{err}</Text> : null}
      {options.map((o, i) => (
        <View key={`${i}:${o}`} style={s.opt} testID={`summary-option-${i}`}>
          <Text style={s.optText} maxFontSizeMultiplier={M}>{o}</Text>
          <View style={s.row}>
            <TouchableOpacity onPress={() => onUse?.(o)} style={s.small} accessibilityRole="button" accessibilityLabel={`use this summary: ${o}`} testID={`summary-use-${i}`}>
              <Text style={s.smallText} maxFontSizeMultiplier={M}>use this</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

const norm = (x) => String(x || '').trim().toLowerCase();
export function SkillChips({ resumeId, role = '', have = [], onAdd }) {
  const [chips, setChips] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    if (!resumeId) return undefined;
    setBusy(true);
    assistSkills(resumeId, role)
      .then((d) => { if (!live) return; setChips(Array.isArray(d?.suggestions) ? d.suggestions : []); setNote(d && d.ai === false && d.message ? d.message : ''); })
      .catch((e) => { if (live) { setChips([]); setNote(assistError(e)); } })
      .finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [resumeId, role]);
  const mine = new Set(have.map((h) => norm(h?.name || h)));
  const left = chips.map((c) => (typeof c === 'string' ? c : c?.name)).filter((c) => c && !mine.has(norm(c)));
  if (!resumeId) return null;
  return (
    <View style={s.box} testID="skill-chips">
      <View style={s.head}>
        <Ionicons name="pricetags-outline" size={16} color={T.ink} />
        <Text style={s.title} maxFontSizeMultiplier={M}>{role ? `Skills for ${role}` : 'Suggested skills'}</Text>
      </View>
      {busy ? <ActivityIndicator size="small" color={T.ink} style={{ marginTop: 8 }} /> : null}
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        {left.slice(0, 12).map((c) => (
          <TouchableOpacity key={c} onPress={() => onAdd?.(c)} style={s.small} accessibilityRole="button" accessibilityLabel={`add skill ${c}`} testID={`skill-chip-${c}`}>
            <Text style={s.smallText} maxFontSizeMultiplier={M}>+ {c}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {!busy && !left.length && !note ? <Text style={s.hint} maxFontSizeMultiplier={M}>you already have the usual skills for this role.</Text> : null}
      {note ? <Text style={s.note} maxFontSizeMultiplier={M}>{note}</Text> : null}
      <Text style={s.note} maxFontSizeMultiplier={M}>only add skills you can back up with a project or a job.</Text>
    </View>
  );
}
