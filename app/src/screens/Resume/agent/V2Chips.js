// app/src/screens/Resume/agent/V2Chips.js — Batch 4 (flag coachChatV2): the skill chips under a coach message.
// Yellow chips with ✓: each starts kept; tap to take the ✓ off, tap again to keep it. "add" saves the kept ones and
// leaves out the rest (POST /agent/:id/confirm { accept, reject }). Nothing is saved until "add".
// The 15-skill cap: a chip that would be the 16th carries the server's "replace weakest" suggestion; it is never in
// "add" and never dropped silently: the student picks "replace <weakest>" or "keep <weakest>".
//   items: the message's chips that are still pending ({ id, label, evidence, suggestion })
//   off: Set of ids without the ✓;  onToggle(id);  onAdd({ accept, reject });  onReplace(item);  onKeepOld(item)
//   lang: the coach message's reply_language (en / roman_ur / ur / sd): the cap box speaks it, casually
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { color as T, font as F, MAX_FONT_SCALE } from "../../../theme/tokens";

// the cap box in the student's language (casual, peer style; skill names stay as they are)
const CAP_TEXT = {
  en: (n, add, old) => ({ text: `A CV looks best with ${n} skills. Swap ${old} for ${add}?`, swap: `swap ${old}`, keep: `keep ${old}` }),
  roman_ur: (n, add, old) => ({ text: `CV mein ${n} skills hi achi lagti hain. ${add} ke liye ${old} hata dein?`, swap: `${old} hatao`, keep: `${old} rehne do` }),
  ur: (n, add, old) => ({ text: `سی وی میں ${n} اسکلز ہی اچھی لگتی ہیں۔ ${add} کے لیے ${old} ہٹا دیں؟`, swap: `${old} ہٹا دو`, keep: `${old} رہنے دو` }),
  sd: (n, add, old) => ({ text: `سي وي ۾ ${n} اسڪلز ئي سٺيون لڳن ٿيون. ${add} لاءِ ${old} هٽائي ڇڏيون؟`, swap: `${old} هٽايو`, keep: `${old} رهڻ ڏيو` }),
};
export const capText = (lang, n, add, old) => (CAP_TEXT[lang] || CAP_TEXT.en)(n || 15, add, old);

export const capOf = (it) => (it && it.suggestion && it.suggestion.action === "replace_weakest" ? it.suggestion : null);

export function addPlan(items, off) {
  const normal = (items || []).filter((it) => !capOf(it));
  return { accept: normal.filter((it) => !off.has(it.id)).map((it) => it.id), reject: normal.filter((it) => off.has(it.id)).map((it) => it.id) };
}

export default function V2Chips({ items = [], off = new Set(), busy = false, lang = "en", onToggle, onAdd, onReplace, onKeepOld }) {
  if (!items.length) return null;
  const plan = addPlan(items, off);
  const capped = items.filter(capOf);
  return (
    <View style={s.wrap} testID="v2-chips">
      <View style={s.row}>
        {items.filter((it) => !capOf(it)).map((it) => {
          const on = !off.has(it.id);
          return (
            <Pressable key={it.id} onPress={() => onToggle?.(it.id)} disabled={busy} style={({ pressed }) => [s.chip, on ? s.on : s.offChip, pressed && s.pressed]}
              accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: busy }} accessibilityLabel={`${it.label}${on ? ", kept" : ", left out"}`}
              accessibilityHint={it.evidence ? `you said: ${it.evidence}` : undefined} testID={`v2-chip-${it.id}`}>
              {on ? <Ionicons name="checkmark" size={14} color={T.ink} /> : null}
              <Text style={[s.chipText, !on && s.offText]} maxFontSizeMultiplier={MAX_FONT_SCALE}>{it.label}</Text>
            </Pressable>
          );
        })}
        {plan.accept.length || plan.reject.length ? (
          <Pressable onPress={() => onAdd?.(plan)} disabled={busy} style={({ pressed }) => [s.add, !plan.accept.length && s.addOff, pressed && s.pressed]}
            accessibilityRole="button" accessibilityLabel={plan.accept.length ? `add ${plan.accept.length} to my resume` : "leave these out"} testID="v2-add">
            <Ionicons name={plan.accept.length ? "add" : "close"} size={15} color={plan.accept.length ? T.white : T.ink} />
            <Text style={[s.addText, !plan.accept.length && s.addTextOff]} maxFontSizeMultiplier={MAX_FONT_SCALE}>{plan.accept.length ? "add" : "leave out"}</Text>
          </Pressable>
        ) : null}
      </View>
      {capped.map((it) => {
        const c = capOf(it);
        const t = capText(lang, c.max, it.label, c.remove);
        return (
          <View key={it.id} style={s.cap} testID={`v2-cap-${it.id}`}>
            <Text style={s.capText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{t.text}</Text>
            <View style={s.row}>
              <Pressable onPress={() => onReplace?.(it)} disabled={busy} style={({ pressed }) => [s.chip, s.on, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel={`replace ${c.remove} with ${it.label}`} testID={`v2-replace-${it.id}`}>
                <Ionicons name="swap-horizontal" size={14} color={T.ink} />
                <Text style={s.chipText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{t.swap}</Text>
              </Pressable>
              <Pressable onPress={() => onKeepOld?.(it)} disabled={busy} style={({ pressed }) => [s.chip, s.offChip, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel={`keep ${c.remove}, leave out ${it.label}`} testID={`v2-keep-${it.id}`}>
                <Text style={s.chipText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{t.keep}</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginLeft: 38, marginBottom: 12, gap: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1 },
  on: { backgroundColor: T.yellow, borderColor: T.yellow },
  offChip: { backgroundColor: T.card, borderColor: T.line },
  chipText: { fontFamily: F.bodySemi, fontSize: 13.5, color: T.ink },
  offText: { color: T.textMuted },
  add: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: T.ink },
  addOff: { backgroundColor: T.card, borderWidth: 1, borderColor: T.line },
  addText: { fontFamily: F.bodyBold, fontSize: 13.5, color: T.white },
  addTextOff: { color: T.ink },
  cap: { gap: 6, padding: 10, borderRadius: 14, backgroundColor: T.yellowSoft, borderWidth: 1, borderColor: T.yellow },
  capText: { fontFamily: F.bodySemi, fontSize: 13, color: T.ink },
  pressed: { opacity: 0.7 },
});
