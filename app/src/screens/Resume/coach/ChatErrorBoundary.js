// app/src/screens/Resume/coach/ChatErrorBoundary.js (coach fix): around the chat transcript and the resume preview. A
// render error there shows "something went wrong. your data is safe." with "try again" (the header and the rest of
// the screen stay), instead of a broken screen.
// Crash reporting gets the error's name and the screen only, never its message or anything from the resume:
// "TypeError on resume:chat".
//   <ChatErrorBoundary screen="chat" onRetry={() => …}>…</ChatErrorBoundary>
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

// what is sent: the error's name (TypeError, RangeError, …) and the screen, nothing else
export function safeReport(error, screen) {
  const raw = error && typeof error === "object" && typeof error.name === "string" ? error.name : "";
  const name = /^[A-Za-z]{1,40}$/.test(raw) ? raw : "Error";
  const where = `resume:${String(screen || "screen").replace(/[^a-z0-9_-]/gi, "").slice(0, 30)}`;
  const safe = new Error(`${name} on ${where}`);
  safe.name = name;
  return { error: safe, scope: where };
}

export default class ChatErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, attempt: 0 };
    this.retry = this.retry.bind(this);
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    const r = safeReport(error, this.props.screen);
    console.warn(`[coach-boundary] ${r.error.message}`);
    try { require("../../../monitoring/sentry").reportError(r.error, { scope: r.scope }); } catch { /* reporting is optional */ }
  }

  retry() {
    this.setState((st) => ({ failed: false, attempt: st.attempt + 1 }));
    try { this.props.onRetry?.(); } catch { /* the retry itself never throws */ }
  }

  render() {
    if (!this.state.failed) return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
    return (
      <View style={s.wrap} accessibilityRole="alert" testID="coach-error-boundary">
        <Text style={s.title} maxFontSizeMultiplier={MAX_FONT_SCALE}>something went wrong. your data is safe.</Text>
        <Text style={s.line} maxFontSizeMultiplier={MAX_FONT_SCALE}>everything you added is saved on your resume. try again to carry on.</Text>
        <Pressable onPress={this.retry} style={s.btn} accessibilityRole="button" accessibilityLabel="try again" testID="coach-error-retry">
          <Text style={s.btnText} maxFontSizeMultiplier={MAX_FONT_SCALE}>try again</Text>
        </Pressable>
      </View>
    );
  }
}

const s = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 10 },
  title: { fontFamily: F.bodyBold, fontSize: 16, color: T.ink, textAlign: "center" },
  line: { fontFamily: F.body, fontSize: 14, color: T.textMuted, textAlign: "center" },
  btn: { minHeight: 44, paddingHorizontal: 24, borderRadius: 22, backgroundColor: T.yellow, alignItems: "center", justifyContent: "center", marginTop: 6 },
  btnText: { fontFamily: F.bodyBold, fontSize: 14, color: T.ink },
});
