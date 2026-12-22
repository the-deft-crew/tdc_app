// app/src/screens/Resume/v4/StepGuide.js (coach v4): what sits above every step of the new flow.
//   <StepGuide stepKey />   why it matters (always shown), a tip, an example and the common mistake (tap to open)
//   <PageFillBar page />    "your resume fills 25% of a page; aim for 70%+" with a bar (the estimate until measured)
//   <LivePreview resume templateId styles />  the resume on a real A4 page, scaled to the screen, as it prints
import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { GUIDE } from '../../../resume/resumeV4';
import { pageLine } from '../../../resume/scoreV4';
import { renderResumeHTML } from '../../../services/templateService';
import { color as T, font as F, MAX_FONT_SCALE as M } from '../../../theme/tokens';

export function StepGuide({ stepKey }) {
  const g = GUIDE[stepKey];
  const [open, setOpen] = useState(false);
  if (!g) return null;
  return (
    <View style={s.guide} testID={`step-guide-${stepKey}`}>
      <Text style={s.why} maxFontSizeMultiplier={M}><Text style={s.bold}>why it matters: </Text>{g.why}</Text>
      <TouchableOpacity onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={open ? 'hide the tip and example' : 'show a tip, an example and the common mistake'} accessibilityState={{ expanded: open }} style={s.toggle} testID="step-guide-toggle">
        <Text style={s.toggleText} maxFontSizeMultiplier={M}>{open ? 'hide tip & example' : 'tip, example & common mistake'}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={T.ink} />
      </TouchableOpacity>
      {open ? (
        <View testID="step-guide-detail">
          <Text style={s.line} maxFontSizeMultiplier={M}><Text style={s.bold}>tip: </Text>{g.tip}</Text>
          <Text style={s.line} maxFontSizeMultiplier={M}><Text style={s.bold}>example: </Text>{g.example}</Text>
          <Text style={s.line} maxFontSizeMultiplier={M}><Text style={s.bold}>common mistake: </Text>{g.mistake}</Text>
        </View>
      ) : null}
    </View>
  );
}

export const FILL_AIM = 0.7;
export function PageFillBar({ page, style }) {
  if (!page) return null;
  const over = page.pages > 1;
  const pct = Math.min(100, Math.round((page.fill || 0) * 100));
  const tint = over || page.fill < FILL_AIM ? '#8A5A00' : T.success;
  return (
    <View style={[s.bar, style]} testID="page-fill-bar" accessible accessibilityLabel={pageLine(page)}>
      <Text style={[s.barLine, { color: tint }]} maxFontSizeMultiplier={M}>{pageLine(page)}</Text>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct}%`, backgroundColor: tint }]} />
        <View style={[s.aim, { left: `${FILL_AIM * 100}%` }]} />
      </View>
    </View>
  );
}

const A4_W = 794; // CSS px of an A4 page at 96 dpi
export function LivePreview({ resume, templateId, styles: custom, height }) {
  const { width } = Dimensions.get('window');
  const w = Math.min(width - 32, 420);
  const scale = w / A4_W;
  const html = useMemo(() => {
    try {
      const body = renderResumeHTML(resume || {}, templateId || resume?.template, custom || resume?.customStyles || {});
      const head = `<meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;background:#fff}body{width:${A4_W}px;transform:scale(${scale});transform-origin:0 0}</style>`;
      return /<head>/i.test(body) ? body.replace(/<head>/i, `<head>${head}`) : head + body;
    } catch { return ''; }
  }, [resume, templateId, custom, scale]);
  if (!html) return null;
  return (
    <View style={[s.paper, { width: w, height: height || Math.round(w * 1.414) }]} testID="live-preview" accessibilityLabel="live preview of your resume on an A4 page">
      <WebView originWhitelist={['*']} source={{ html }} scrollEnabled={false} style={{ width: w, height: height || Math.round(w * 1.414), backgroundColor: '#fff' }} />
    </View>
  );
}

const s = StyleSheet.create({
  guide: { backgroundColor: T.yellowSoft, borderRadius: 12, padding: 12, marginBottom: 12 },
  why: { fontFamily: F.body, fontSize: 13, color: T.ink, lineHeight: 19 },
  bold: { fontFamily: F.bodyBold },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, marginTop: 2 },
  toggleText: { fontFamily: F.bodySemi, fontSize: 12.5, color: T.ink, textDecorationLine: 'underline' },
  line: { fontFamily: F.body, fontSize: 12.5, color: T.ink, lineHeight: 18, marginTop: 4 },
  bar: { backgroundColor: T.card, borderRadius: 12, borderWidth: 1, borderColor: T.line, padding: 10, marginBottom: 12 },
  barLine: { fontFamily: F.bodySemi, fontSize: 13 },
  track: { height: 6, borderRadius: 3, backgroundColor: T.lineSoft, marginTop: 6, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  aim: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: T.ink, opacity: 0.35 },
  paper: { alignSelf: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: T.line, borderRadius: 4, overflow: 'hidden', marginBottom: 12 },
});
