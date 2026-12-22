// app/src/screens/Resume/v4/RecruiterCheck.js (coach v4): "likely shortlisted / maybe / likely rejected for [role]" with
// 3 reasons and a fix each. The verdict follows the V4 score (utils/resumeScoreV4 recruiterCheck), never an AI guess.
// Used by Review and the chat's finish card.
//   <RecruiterCheck check={recruiterCheck(...)} onFix={(stepKey) => …} />
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { verdictTone } from '../../../resume/scoreV4';
import { color as T, font as F, MAX_FONT_SCALE as M } from '../../../theme/tokens';

export default function RecruiterCheck({ check, onFix }) {
  if (!check) return null;
  const tint = verdictTone(check.verdictKey);
  return (
    <View style={s.card} testID="recruiter-check">
      <Text style={s.cardTitle} maxFontSizeMultiplier={M}>what a recruiter would think</Text>
      <Text style={[s.verdict, { color: tint }]} maxFontSizeMultiplier={M} testID="recruiter-verdict">{check.verdict}</Text>
      {check.reasons.map((r, i) => (
        <View key={`r:${i}`} style={s.reason} testID={`recruiter-reason-${i}`}>
          <Text style={s.reasonText} maxFontSizeMultiplier={M}>{i + 1}. {r.text}</Text>
          <View style={s.fixRow}>
            <Text style={s.fixText} maxFontSizeMultiplier={M}>fix: {r.fix}</Text>
            {onFix && r.stepKey && r.stepKey !== 'review' ? (
              <TouchableOpacity onPress={() => onFix(r.stepKey)} accessibilityRole="button" accessibilityLabel={`fix this: ${r.fix}`} hitSlop={6} style={s.go}>
                <Text style={s.goText} maxFontSizeMultiplier={M}>fix this</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))}
      <Text style={s.small} maxFontSizeMultiplier={M}>based on your resume score, not on AI: it changes as you fix things.</Text>
    </View>
  );
}

const s = StyleSheet.create({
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
});
