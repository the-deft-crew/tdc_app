// app/src/screens/Resume/v4/ReviewStep.js (coach v4): the last step of the new flow. The V4 score and label, the page
// fill, the recruiter check ("likely shortlisted / maybe / likely rejected for [role]" with 3 reasons and fixes), the
// breakdown (points per part, one "fix this" each, the top 3 first), the extra sections, and download PDF / finish.
// No AI here: the verdict follows the score, the same on every screen.
//   <ReviewStep resume page onGoTo={(stepKey) => …} onExtra={(stepId) => …} onDownload onFinish busy? />
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { v4Of, toneOf } from '../../../resume/scoreV4';
import RecruiterCheck from './RecruiterCheck';
import ChatErrorBoundary from '../coach/ChatErrorBoundary';

export { RecruiterCheck };
import { extraSteps } from '../../../resume/resumeV4';
import { EXTRA_STEPS } from '../../../resume/resumeV2';
import { ScoreBreakdown } from '../../../components/ResumeStrength';
import { PageFillBar, LivePreview } from './StepGuide';
import { color as T, font as F, MAX_FONT_SCALE as M } from '../../../theme/tokens';

const EXTRA_NAMES = { 3: 'Internships & jobs', 5: 'Certificates', ...Object.fromEntries(Object.values(EXTRA_STEPS).map((x) => [x.id, x.name])) };

export default function ReviewStep({ resume, page, onGoTo, onExtra, onDownload, onFinish, busy = false, previewTemplate }) {
  const r = v4Of(resume, page);
  const tint = toneOf(r.labelKey);
  const fix = (stepKey) => { if (stepKey && stepKey !== 'review') onGoTo?.(stepKey); };
  return (
    <View testID="review-step">
      <View style={s.scoreRow} testID="review-score" accessible accessibilityLabel={`resume score ${r.score} out of 100, ${r.label}`}>
        <Text style={[s.score, { color: tint }]} maxFontSizeMultiplier={M}>{r.score}</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.outOf} maxFontSizeMultiplier={M}>out of 100</Text>
          <Text style={[s.label, { color: tint }]} maxFontSizeMultiplier={M}>{r.label}</Text>
        </View>
      </View>
      <PageFillBar page={r.page} />
      <RecruiterCheck check={r.check} onFix={fix} />
      <View style={s.card}>
        <Text style={s.cardTitle} maxFontSizeMultiplier={M}>your score, part by part</Text>
        <ScoreBreakdown report={r} onFix={(stepKey) => fix(stepKey)} />
      </View>
      <View style={s.card} testID="review-extras">
        <Text style={s.cardTitle} maxFontSizeMultiplier={M}>add more sections (optional)</Text>
        <View style={s.chips}>
          {extraSteps(resume).map((id) => (
            <TouchableOpacity key={id} onPress={() => onExtra?.(id)} style={s.chip} accessibilityRole="button" accessibilityLabel={`add ${EXTRA_NAMES[id] || 'section'}`} testID={`extra-${id}`}>
              <Text style={s.chipText} maxFontSizeMultiplier={M}>+ {EXTRA_NAMES[id] || 'section'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <ChatErrorBoundary screen="preview"><LivePreview resume={resume} templateId={previewTemplate} /></ChatErrorBoundary>
      <TouchableOpacity onPress={onDownload} disabled={busy} style={[s.primary, busy && s.off]} accessibilityRole="button" accessibilityLabel="download PDF" testID="review-download">
        <Ionicons name="download-outline" size={18} color={T.ink} />
        <Text style={s.primaryText} maxFontSizeMultiplier={M}>download PDF</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onFinish} disabled={busy} style={[s.secondary, busy && s.off]} accessibilityRole="button" accessibilityLabel="choose a template and finish" testID="review-finish">
        <Text style={s.secondaryText} maxFontSizeMultiplier={M}>choose a template & finish</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  score: { fontFamily: F.heading, fontSize: 48 },
  outOf: { fontFamily: F.body, fontSize: 12, color: T.textMuted },
  label: { fontFamily: F.bodyBold, fontSize: 18 },
  card: { backgroundColor: T.card, borderRadius: 14, borderWidth: 1, borderColor: T.line, padding: 12, marginBottom: 12 },
  cardTitle: { fontFamily: F.bodyBold, fontSize: 14, color: T.ink, marginBottom: 6 },
  verdict: { fontFamily: F.heading, fontSize: 18, marginBottom: 6 },
  reason: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: T.line },
  reasonText: { fontFamily: F.bodySemi, fontSize: 13.5, color: T.ink },
  fixRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  fixText: { flex: 1, fontFamily: F.body, fontSize: 12.5, color: T.textMuted },
  go: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  goText: { fontFamily: F.bodyBold, fontSize: 13, color: T.ink, textDecorationLine: 'underline' },
  small: { fontFamily: F.body, fontSize: 11.5, color: T.textMuted, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: T.line, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  primary: { flexDirection: 'row', gap: 6, minHeight: 48, borderRadius: 24, backgroundColor: T.yellow, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  primaryText: { fontFamily: F.bodyBold, fontSize: 15, color: T.ink },
  secondary: { minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: T.ink, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  secondaryText: { fontFamily: F.bodyBold, fontSize: 15, color: T.ink },
  off: { opacity: 0.55 },
});
