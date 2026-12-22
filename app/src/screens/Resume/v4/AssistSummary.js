// app/src/screens/Resume/v4/AssistSummary.js (coach v4, flag resumeCoachV4): two summary options written from what is
// already on the resume (no contact details are sent; an option with a number the student never gave is dropped by the
// server), and the skill chips (coach fix): 10–15, grouped technical / tools / soft, ranked by the profile, each with a
// short why; several are picked and added together, "more" asks for new ones.
//   <AssistSummary resumeId role onUse={(text) => …} ensureResume? />   <SkillChips resumeId role have={[...]} onAddMany={(names) => …} />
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
// any shape a server sends → a skill name ('' when it isn't one): never "[object Object]" on a chip
export const chipName = (c, depth = 0) => { let n = typeof c === 'string' ? c : c && typeof c === 'object' ? (c.name || c.skill || c.label || '') : ''; if (n && typeof n === 'object' && depth < 2) n = chipName(n, depth + 1); return typeof n === 'string' && !/object Object/.test(n) ? n.trim().slice(0, 40) : ''; };
// the server's { items: [{ name, group, why }] } (or an older server's plain suggestions) → chips with a group
export function chipsOf(d) {
  const items = Array.isArray(d?.items) && d.items.length ? d.items : (Array.isArray(d?.suggestions) ? d.suggestions : []).map((n) => ({ name: n }));
  const seen = {};
  return items.map((x) => ({ name: chipName(x), group: ['technical', 'tools', 'soft'].includes(x?.group) ? x.group : 'technical', why: typeof x?.why === 'string' ? x.why.slice(0, 60) : '' }))
    .filter((x) => x.name && !seen[norm(x.name)] && (seen[norm(x.name)] = true));
}
const GROUPS = [['technical', 'Technical'], ['tools', 'Tools'], ['soft', 'Soft skills']];

// coach fix: 10–15 chips, grouped, each with a tiny why; pick several, then "add selected"; "more" asks for new ones
//   <SkillChips resumeId role have={[...]} onAddMany={(names) => …} onAdd?={(name) => …} />
export function SkillChips({ resumeId, role = '', have = [], onAdd, onAddMany }) {
  const [chips, setChips] = useState([]);
  const [picked, setPicked] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [canMore, setCanMore] = useState(false);
  const [added, setAdded] = useState(0);
  const load = (exclude) => {
    setBusy(true);
    return assistSkills(resumeId, role, exclude)
      .then((d) => { const next = chipsOf(d); setChips((c) => (exclude ? [...c, ...next] : next)); setCanMore(!!d?.more || next.length >= 10); setNote(d && d.ai === false && d.message ? d.message : ''); })
      .catch((e) => { if (!exclude) setChips([]); setNote(assistError(e)); })
      .finally(() => setBusy(false));
  };
  useEffect(() => {
    let live = true;
    if (!resumeId) return undefined;
    setPicked({}); setAdded(0); setBusy(true);
    assistSkills(resumeId, role)
      .then((d) => { if (!live) return; const next = chipsOf(d); setChips(next); setCanMore(!!d?.more || next.length >= 10); setNote(d && d.ai === false && d.message ? d.message : ''); })
      .catch((e) => { if (live) { setChips([]); setNote(assistError(e)); } })
      .finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [resumeId, role]);
  const mine = new Set((Array.isArray(have) ? have : []).map((h) => norm(chipName(h))));
  const left = chips.filter((c) => !mine.has(norm(c.name)));
  const chosen = left.filter((c) => picked[norm(c.name)]).map((c) => c.name);
  const addSelected = () => {
    if (!chosen.length) return;
    if (onAddMany) onAddMany(chosen); else chosen.forEach((n) => onAdd?.(n));
    setAdded(chosen.length);
    setPicked({});
  };
  if (!resumeId) return null;
  return (
    <View style={s.box} testID="skill-chips">
      <View style={s.head}>
        <Ionicons name="pricetags-outline" size={16} color={T.ink} />
        <Text style={[s.title, { flex: 1 }]} maxFontSizeMultiplier={M}>{role ? `Skills for ${role}` : 'Suggested skills'}</Text>
      </View>
      <Text style={s.hint} maxFontSizeMultiplier={M}>tap the ones you have, then add them together.</Text>
      {busy && !left.length ? <ActivityIndicator size="small" color={T.ink} style={{ marginTop: 8 }} /> : null}
      {GROUPS.map(([g, label]) => {
        const xs = left.filter((c) => c.group === g);
        if (!xs.length) return null;
        return (
          <View key={g} testID={`skill-group-${g}`}>
            <Text style={[s.note, { fontWeight: '700', color: T.ink }]} maxFontSizeMultiplier={M}>{label}</Text>
            <View style={[s.row, { flexWrap: 'wrap' }]}>
              {xs.map((c) => {
                const on = !!picked[norm(c.name)];
                return (
                  <TouchableOpacity key={c.name} onPress={() => setPicked((p) => ({ ...p, [norm(c.name)]: !on }))} style={[s.small, { minHeight: 44, maxWidth: '100%', paddingVertical: 4 }, on && { backgroundColor: T.yellow }]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${c.name}${c.why ? `, ${c.why}` : ''}`} testID={`skill-chip-${c.name}`}>
                    <Text style={s.smallText} numberOfLines={1} maxFontSizeMultiplier={M}>{on ? '✓ ' : '+ '}{c.name}</Text>
                    {c.why ? <Text style={{ fontSize: 10.5, color: T.textMuted }} numberOfLines={1} maxFontSizeMultiplier={M}>{c.why}</Text> : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      })}
      {left.length ? (
        <View style={[s.row, { flexWrap: 'wrap', alignItems: 'center' }]}>
          <TouchableOpacity onPress={addSelected} disabled={!chosen.length} style={[s.btn, { flex: 1, paddingHorizontal: 16 }, !chosen.length && s.off]} accessibilityRole="button" accessibilityState={{ disabled: !chosen.length }} accessibilityLabel={`add ${chosen.length} selected skills`} testID="skill-add-selected">
            <Text style={s.btnText} maxFontSizeMultiplier={M}>{chosen.length ? `add selected (${chosen.length})` : 'add selected'}</Text>
          </TouchableOpacity>
          {canMore ? (
            <TouchableOpacity onPress={() => load(chips.map((c) => c.name))} disabled={busy} style={[s.more, { paddingHorizontal: 12 }]} accessibilityRole="button" accessibilityLabel="more skill suggestions" testID="skill-more">
              {busy ? <ActivityIndicator size="small" color={T.ink} /> : <Text style={s.moreText} maxFontSizeMultiplier={M}>more</Text>}
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      {added ? <Text style={s.note} accessibilityLiveRegion="polite" maxFontSizeMultiplier={M} testID="skill-added">{`added ${added} skill${added === 1 ? '' : 's'} ✓`}</Text> : null}
      {!busy && !left.length && !note ? <Text style={s.hint} maxFontSizeMultiplier={M}>you already have the usual skills for this role.</Text> : null}
      {note ? <Text style={s.note} maxFontSizeMultiplier={M}>{note}</Text> : null}
      <Text style={s.note} maxFontSizeMultiplier={M}>only add skills you can back up with a project or a job.</Text>
    </View>
  );
}
