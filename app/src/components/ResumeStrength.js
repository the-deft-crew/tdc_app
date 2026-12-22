// app/src/components/ResumeStrength.js: the resume score card. Coach v4 (22 Dec): the V4 score (resume/scoreV4) on every
// screen, with its label (needs work / getting there / strong / ready to send); a tap opens the breakdown: the top 3
// fixes, then each part with its points and one "fix this". No V1 / V2 / V3 number is shown any more
// (strengthV2View stays exported for older callers and tests; nothing renders it).
//   <ResumeStrength resume={r} page? onGoTo={(step, key, stepKey) => …} compact? dark? />
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { strengthOf } from '../resume/strength';
import { v4Of, toneOf } from '../resume/scoreV4';
import { KEY_TO_ID } from '../resume/resumeV2';
import { color as T, font as F, MAX_FONT_SCALE as M } from '../theme/tokens';

export function strengthV2View(resume, opts) {
  const r = strengthOf(resume, undefined, opts);
  const missing = [
    ...r.gaps.map((g, i) => ({ key: `${g.key}:${i}`, text: g.text, why: g.why, step: g.step, stepKey: g.stepKey, required: true })),
    ...r.suggestions.map((g, i) => ({ key: `opt:${g.key}:${i}`, text: g.text, why: g.why, step: g.step, stepKey: g.stepKey, required: false })),
  ];
  return { score: r.score, label: r.label, missing, v2: true, v3: r.version === 3, requiredLeft: r.gaps.length };
}

export const STRENGTH_LINE = 'Tap to see what to fix next.';

// the older builder's step for a V4 fix (role and review are V4-only steps: the builder maps the key itself)
const stepOfKey = (k) => (k ? KEY_TO_ID[k === 'contact' ? 'personal' : k] || null : null);

export default function ResumeStrength({ resume, page, onGoTo, compact = false, dark = false, renderRing, style }) {
  const [open, setOpen] = useState(false);
  const s = v4Of(resume, page);
  const title = 'resume score';
  const tint = toneOf(s.labelKey);
  const go = (stepKey, key) => { setOpen(false); onGoTo?.(stepOfKey(stepKey), key, stepKey); };
  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={[styles.box, dark && styles.boxDark, compact && styles.boxCompact, style]}
        accessibilityRole="button"
        accessibilityLabel={`${title} ${s.score} out of 100, ${s.label}. ${STRENGTH_LINE}`}
        testID="resume-strength"
      >
        {renderRing ? (
          <View style={styles.metric}>
            {renderRing(s.score, tint)}
            <View style={styles.metricText}>
              <Text style={styles.label} maxFontSizeMultiplier={M}>Resume score</Text>
              <Text style={styles.line} maxFontSizeMultiplier={M}>{s.label}</Text>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.row}>
              <Text style={[styles.label, dark && styles.onDark]} maxFontSizeMultiplier={M}>{title} · {s.label}</Text>
              <Text style={[styles.score, { color: dark ? T.yellow : tint }]} maxFontSizeMultiplier={M}>{s.score}/100</Text>
            </View>
            <View style={styles.bar}><View style={[styles.fill, { width: `${s.score}%`, backgroundColor: dark ? T.yellow : tint }]} /></View>
            {!compact && <Text style={[styles.line, dark && styles.onDarkMuted]} maxFontSizeMultiplier={M}>{s.top[0] ? `next: ${s.top[0].text}` : STRENGTH_LINE}</Text>}
          </>
        )}
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle} accessibilityRole="header" maxFontSizeMultiplier={M}>{title}: {s.score}/100 · {s.label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="close" style={styles.close}>
                <Ionicons name="close" size={24} color={T.ink} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 460 }}>
              <ScoreBreakdown report={s} onFix={onGoTo ? go : null} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

/** the top 3 fixes, then every part: points and one "fix this" (the card's sheet and the Review step) */
export function ScoreBreakdown({ report: s, onFix, showTop = true }) {
  return (
    <View testID="score-breakdown">
      {showTop && s.top.length ? (
        <View style={styles.topBox}>
          <Text style={styles.topTitle} maxFontSizeMultiplier={M}>fix these first</Text>
          {s.top.map((t, i) => (
            <View key={`top:${i}`} style={styles.item} testID={`top-fix-${i}`}>
              <Text style={styles.topN} maxFontSizeMultiplier={M}>{i + 1}</Text>
              <Text style={[styles.itemText, { flex: 1 }]} maxFontSizeMultiplier={M}>{t.text}{t.gain ? ` (+${t.gain})` : ''}</Text>
              {onFix && t.stepKey ? <FixLink onPress={() => onFix(t.stepKey, `top:${i}`)} label={t.text} /> : null}
            </View>
          ))}
        </View>
      ) : null}
      {s.top.length === 0 ? <Text style={styles.done} maxFontSizeMultiplier={M}>nothing left to fix: your resume is ready to send.</Text> : null}
      {s.parts.map((p) => (
        <View key={p.key} style={styles.item} testID={`part-${p.key}`}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemText} maxFontSizeMultiplier={M}>{p.label}</Text>
            {p.next ? <Text style={styles.why} maxFontSizeMultiplier={M}>{p.next.text}</Text> : <Text style={[styles.why, { color: T.success }]} maxFontSizeMultiplier={M}>done</Text>}
          </View>
          <Text style={styles.points} maxFontSizeMultiplier={M}>{Math.round(p.got)}/{p.points}</Text>
          {onFix && p.next && p.next.stepKey ? <FixLink onPress={() => onFix(p.next.stepKey, p.key)} label={p.next.text} /> : null}
        </View>
      ))}
    </View>
  );
}

function FixLink({ onPress, label }) {
  return (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={`fix this: ${label}`} hitSlop={6} style={styles.go}>
      <Text style={styles.goText} maxFontSizeMultiplier={M}>fix this</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: T.card, borderRadius: 14, borderWidth: 1, borderColor: T.line, padding: 12, minHeight: 44 },
  metric: { flexDirection: "row", alignItems: "center", gap: 7 },
  metricText: { flex: 1, minWidth: 0 },
  boxDark: { backgroundColor: T.inkSoft, borderColor: T.inkLine },
  boxCompact: { paddingVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  onDark: { color: T.white },
  onDarkMuted: { color: T.onInkMuted },
  score: { fontFamily: F.heading, fontSize: 18 },
  bar: { height: 6, borderRadius: 3, backgroundColor: T.lineSoft, marginTop: 6, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  line: { fontFamily: F.body, fontSize: 11.5, color: T.textMuted, marginTop: 6 },
  overlay: { flex: 1, backgroundColor: T.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: T.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18, paddingBottom: 34 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { flex: 1, fontFamily: F.heading, fontSize: 20, color: T.ink },
  close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  done: { fontFamily: F.bodySemi, fontSize: 14, color: T.success, paddingVertical: 12 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: T.line, gap: 8 },
  itemText: { fontFamily: F.body, fontSize: 14, color: T.ink },
  why: { fontFamily: F.body, fontSize: 12, color: T.textMuted, marginTop: 2 },
  points: { fontFamily: F.bodySemi, fontSize: 12, color: T.textMuted },
  go: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  goText: { fontFamily: F.bodyBold, fontSize: 13, color: T.ink, textDecorationLine: 'underline' },
  topBox: { backgroundColor: T.card, borderRadius: 12, borderWidth: 1, borderColor: T.line, paddingHorizontal: 10, marginBottom: 10 },
  topTitle: { fontFamily: F.bodyBold, fontSize: 13, color: T.ink, paddingTop: 10 },
  topN: { fontFamily: F.heading, fontSize: 15, color: T.ink, width: 18 },
});
