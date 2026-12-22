// app/src/screens/Resume/v4/RoleStep.js (coach v4): step one of the new flow: the job the student wants. Saved to
// targetJob.jobTitle, the one place the role lives (the older targetJobs / personalInfo.title stay as they were and
// only prefill it). Every tip, score and AI suggestion after this is aimed at it.
//   <RoleStep resume io={{ ensureResume, updateResume }} registerAdd={(fn) => …} />
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { roleOf } from '../../../resume/resumeV4';
import { color as T, font as F, MAX_FONT_SCALE as M } from '../../../theme/tokens';
import EnglishField from "../steps/EnglishField"; // fix/coach-input: Urdu / Sindhi typed here → "resume is in English, tap to translate"

export const COMMON_ROLES = Object.freeze([
  'Marketing intern', 'Software engineer', 'Data analyst', 'Business analyst', 'Accountant', 'Content writer',
  'Graphic designer', 'HR intern', 'Sales executive', 'Customer support', 'Teacher', 'Management trainee',
]);

export async function saveRole(io, role) {
  const jobTitle = String(role || '').trim().slice(0, 120);
  const r = await io.ensureResume();
  if (!r?._id) return false;
  await io.updateResume(r._id, (latest) => ({ targetJob: { ...((latest && latest.targetJob) || {}), jobTitle } }));
  return true;
}

export default function RoleStep({ resume, io, registerAdd }) {
  const [role, setRole] = useState(roleOf(resume));
  const [err, setErr] = useState('');
  const saved = useRef(roleOf(resume));
  useEffect(() => { const r = roleOf(resume); if (r && !role) { setRole(r); saved.current = r; } }, [resume]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (value = role) => {
    const v = String(value || '').trim();
    if (v === saved.current) return true;
    try { await saveRole(io, v); saved.current = v; setErr(''); return true; } catch { setErr('not saved yet. it will try again when you continue.'); return false; }
  };
  useEffect(() => { registerAdd?.(() => save()); }); // continue saves what is typed
  return (
    <View testID="role-step">
      <Text style={s.q} maxFontSizeMultiplier={M}>What job are you applying for?</Text>
      <EnglishField
        value={role}
        onChangeText={setRole}
        onBlur={() => save()}
        placeholder="e.g. Marketing intern"
        placeholderTextColor={T.textFaint}
        maxLength={120}
        style={s.input}
        accessibilityLabel="the job you want"
        testID="role-input"
      />
      {err ? <Text style={s.err} accessibilityRole="alert" maxFontSizeMultiplier={M}>{err}</Text> : null}
      <Text style={s.hint} maxFontSizeMultiplier={M}>or pick one:</Text>
      <View style={s.chips}>
        {COMMON_ROLES.map((r) => (
          <TouchableOpacity key={r} onPress={() => { setRole(r); save(r); }} style={[s.chip, role === r && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: role === r }} accessibilityLabel={`pick ${r}`} testID={`role-chip-${r}`}>
            <Text style={[s.chipText, role === r && s.chipTextOn]} maxFontSizeMultiplier={M}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  q: { fontFamily: F.bodyBold, fontSize: 15, color: T.ink, marginBottom: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: T.line, borderRadius: 12, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, color: T.ink, backgroundColor: T.card },
  err: { fontFamily: F.body, fontSize: 12.5, color: '#8A5A00', marginTop: 6 },
  hint: { fontFamily: F.body, fontSize: 12.5, color: T.textMuted, marginTop: 14, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: T.line, backgroundColor: T.card, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: T.ink, borderColor: T.ink },
  chipText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  chipTextOn: { color: T.white },
});
