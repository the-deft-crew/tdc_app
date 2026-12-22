// app/src/components/PageFillMeter.js
// Resume full fix (resumeV2): "your resume fills 55% of the page", measured on the real render: the same HTML and fonts
// as the PDF (services/templates/print), laid out at the PDF's page size and margins (utils/resumeRender pageBox +
// measureScript) in a WebView nobody sees. Measured again on every content or template change; the measurement is
// saved with the resume (ResumeContext saveMeasurement) so the server's strength and the home card use it too.
//   <PageFillMeter resume={r} templateId? styles? onPage={({ fill, pages }) => …} save? compact? />
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { ResumeContext } from '../context/ResumeContext';
import { renderResumeHTML, templateOf } from '../services/templateService';
import { resumeHtmlWithFonts } from '../services/templates/print';
import { pageBox, measureScript, layoutKey } from '../utils/resumeRender';
import { FILL_TARGET, FILL_MAX } from '../utils/resumeRules';
// coach v4: until the hidden render has measured the page, the line estimate (never "measuring…", never 0)
import { pageEstimateV4 } from '../utils/resumeScoreV4';
import { color as T, font as F, MAX_FONT_SCALE as M } from '../theme/tokens';

export function fillLine(p) {
  if (!p) return 'measuring your page…';
  if (p.pages > 1 || p.fill > 1.0001) return `your resume runs onto ${Math.max(2, p.pages)} pages`;
  if (p.fill >= FILL_MAX) return 'your page is full to the very edge';
  return `your resume fills ${Math.round(p.fill * 100)}% of the page`;
}

export default function PageFillMeter({ resume, templateId, styles: st, onPage, save = true, compact = false, renderRing, style, measureOnly = false }) {
  const { saveMeasurement } = useContext(ResumeContext) || {};
  const tpl = templateId || resume?.template;
  const custom = st || resume?.customStyles || {};
  const key = useMemo(() => { try { return resume ? layoutKey(resume, tpl, custom) : ''; } catch { return ''; } }, [resume, tpl, custom]);
  const [html, setHtml] = useState(null);
  const [page, setPage] = useState(null);
  const measuredKey = useRef('');
  const saveTimer = useRef(null);

  useEffect(() => {
    let live = true;
    if (!resume) return undefined;
    setPage((p) => (measuredKey.current === key ? p : null));
    // first the system-font render (instant), then the one with the PDF's fonts (what prints)
    setHtml(renderResumeHTML(resume, tpl, custom));
    resumeHtmlWithFonts(resume, tpl, custom).then((h) => { if (live) setHtml(h); }).catch(() => {});
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const script = useMemo(() => { try { return measureScript(pageBox(tpl, custom, resume)); } catch { return ''; } }, [tpl, custom, resume]);
  const onMessage = (e) => {
    let m = null;
    try { m = JSON.parse(e?.nativeEvent?.data || 'null'); } catch { m = null; }
    if (!m || m.type !== 'tdc-page' || typeof m.fill !== 'number') return;
    const p = { fill: m.fill, pages: m.pages || 1, overflow: m.overflow || 0 };
    measuredKey.current = key;
    setPage(p);
    onPage?.(p);
    if (save && resume?._id && saveMeasurement && resume?.layout?.key !== key) {
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => { saveMeasurement(resume._id, { key, fill: p.fill, pages: p.pages, template: templateOf(tpl).id }); }, 1200);
    }
  };

  const est = useMemo(() => { try { return resume ? pageEstimateV4(resume) : null; } catch { return null; } }, [resume]);
  const shown = page || (est ? { fill: est.fill, pages: est.pages, estimated: true } : null);
  const over = shown && (shown.pages > 1 || shown.fill >= FILL_MAX);
  const low = shown && !over && shown.fill < FILL_TARGET;
  const tint = !shown ? T.textMuted : over || low ? '#8A5A00' : T.success;
  // coach v4: the builder shows its own page bar; this only measures (onPage)
  if (measureOnly) {
    return html && script ? (
      <View style={s.hidden} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden testID="page-measure">
        <WebView key={key} originWhitelist={['*']} source={{ html }} injectedJavaScript={script} onMessage={onMessage} javaScriptEnabled scrollEnabled={false} style={s.web} />
      </View>
    ) : null;
  }
  return (
    <View style={[s.box, compact && s.compact, style]} testID="page-fill-meter" accessible accessibilityLabel={fillLine(shown)} accessibilityLiveRegion="polite">
      {renderRing ? (
        <View style={s.row}>
          {renderRing(shown ? shown.fill * 100 : null, tint)}
          <View style={s.metricText}>
            <Text style={s.metricLabel} maxFontSizeMultiplier={M}>Page fill</Text>
            <Text style={s.metricHint} maxFontSizeMultiplier={M}>{shown ? (shown.pages > 1 ? `${shown.pages} pages` : "Of one page") : "Of one page"}</Text>
          </View>
        </View>
      ) : (
        <>
          <View style={s.row}>
            <Text style={[s.line, { color: tint }]} maxFontSizeMultiplier={M}>{fillLine(shown)}</Text>
            {shown && !over ? <Text style={[s.pct, { color: tint }]} maxFontSizeMultiplier={M}>{Math.round(shown.fill * 100)}%</Text> : null}
          </View>
          <View style={s.bar}>
            <View style={[s.fill, { width: `${Math.min(100, Math.round((shown?.fill || 0) * 100))}%`, backgroundColor: tint }]} />
            <View style={[s.target, { left: `${FILL_TARGET * 100}%` }]} />
          </View>
          {!compact && shown && low ? <Text style={s.hint} maxFontSizeMultiplier={M}>fill at least {Math.round(FILL_TARGET * 100)}% of one page: the checklist says what to add.</Text> : null}
          {!compact && over ? <Text style={s.hint} maxFontSizeMultiplier={M}>{'internship and graduate screeners expect one page: use "fit on one page".'}</Text> : null}
        </>
      )}
      {html && script ? (
        <View style={s.hidden} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <WebView key={key} originWhitelist={['*']} source={{ html }} injectedJavaScript={script} onMessage={onMessage} javaScriptEnabled scrollEnabled={false} style={s.web} />
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: T.card, borderRadius: 14, borderWidth: 1, borderColor: T.line, padding: 12, overflow: 'hidden' },
  compact: { paddingVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  metricText: { flex: 1, minWidth: 0 },
  metricLabel: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  metricHint: { fontFamily: F.body, fontSize: 11.5, color: T.textMuted, marginTop: 6 },
  line: { flex: 1, fontFamily: F.bodySemi, fontSize: 13 },
  pct: { fontFamily: F.heading, fontSize: 16 },
  bar: { height: 6, borderRadius: 3, backgroundColor: T.lineSoft, marginTop: 6, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  target: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: T.ink, opacity: 0.35 },
  hint: { fontFamily: F.body, fontSize: 12, color: T.textMuted, marginTop: 6 },
  hidden: { position: 'absolute', left: -2000, top: 0, width: 400, height: 400, opacity: 0 },
  web: { width: 400, height: 400, backgroundColor: 'transparent' },
});
