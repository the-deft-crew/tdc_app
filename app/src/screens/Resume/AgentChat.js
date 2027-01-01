// app/src/screens/Resume/AgentChat.js — feat/coach-agent (flag coachAgent): the AI coach that edits the resume by itself.
// The same chat look as the coach (bubbles, the answer bar with tap-to-talk), but there is no questionnaire and no
// current step: the student says anything in any order ("I worked at tdc", "also React", "delete the second
// Legalsahulat", "what's missing?") and the server's agent decides where it goes by its meaning (resume/agent.js).
//   - each turn's changes show as a card ("updated tdc (2 more details)") with Undo and Edit
//   - chips: what's missing? · improve my bullets · suggest skills · write my summary · fit on one page
//   - the live preview (the page itself and the V4 score) updates after each turn; "working on: tdc" shows the entry
//     the student is describing, so follow-ups ("it had 200 users") go to it
//   - a job-or-project question comes with 2 buttons; deleting 2+ entries asks with yes / no; skill ideas are chips
//   - voice: the words go in the box (any of English / Urdu / Sindhi), and are sent marked as spoken
//   - the AI down: the message stays in the box; twice in a row: "use the guided coach" (the old coach)
// Never calls the old chat endpoints (chatSay / chatKeep / quick saves): only /resume/ai/agent/*.
// Batch 4 (flag coachChatV2 on; off = all of the above, unchanged): the coach's messages are short bubbles and nothing
// is saved by a turn. Under a message: its skills as yellow chips with ✓ (tap to keep / tap again to leave out) and
// "add" (POST /agent/:id/confirm { accept, reject }); a project / experience as a card with Add / Edit / Skip; at the
// 15-skill cap "replace <weakest>" or "keep <weakest>" (never dropped silently). After a save: a small resume card
// (name, course, section, "N skills added") with Undo. A save the resume standard refuses (422): one line in the
// student's language, the chips and the box untouched. The old quick chips ("what's missing?" …) are not shown.
//   params: { resumeId }
import React, { useContext, useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Modal, TextInput, Pressable } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import Screen from "../../ui/Screen";
import ScreenHeader from "../../ui/ScreenHeader";
import { ResumeContext } from "../../context/ResumeContext";
import { color as T, font as F, MAX_FONT_SCALE } from "../../theme/tokens";
import { SPEAK_FLAG, COACH_V2_FLAG } from "../../resume/coach";
import useFlag from "../../hooks/useFlag";
import { agentStart, agentSay, agentChoose, agentSkill, agentUndo, agentEdit, agentConfirm, agentError, AGENT_CHIPS } from "../../resume/agent";
import ChatInputBar from "./coach/ChatInputBar";
import ChatErrorBoundary from "./coach/ChatErrorBoundary";
import QuickReplies from "./coach/QuickReplies";
import ChangesCard from "./agent/ChangesCard";
import LivePreview from "./agent/LivePreview";
import V2Chips, { capOf } from "./agent/V2Chips";
import SuggestionCard, { editText } from "./agent/SuggestionCard";
import SavedCard from "./agent/SavedCard";

const LINE_KEY = { workExperience: "achievements", projects: "bullets", activities: "bullets", volunteering: "bullets" };
const NAME_KEY = { projects: "name", workExperience: "company", education: "institution", activities: "organisation", volunteering: "organisation", certifications: "name", awards: "title" };
function entryOf(resume, change) {
  const e = (resume?.[change.field] || []).find((x) => String(x._id) === String(change.entryId));
  if (!e) return null;
  const k = LINE_KEY[change.field];
  const lines = (k && Array.isArray(e[k]) && e[k].length ? e[k] : String(e.description || "").split("\n")).map((l) => String(l).replace(/^\s*[-•]\s*/, "").trim()).filter(Boolean);
  return { title: e[NAME_KEY[change.field]] || "", lines };
}

export default function AgentChat() {
  const navigation = useNavigation();
  const route = useRoute();
  const { resumeId } = route.params || {};
  const { replaceResume, resumes = [], currentResume } = useContext(ResumeContext) || {};
  const speakOn = useFlag(SPEAK_FLAG) === true;
  const v2 = useFlag(COACH_V2_FLAG) === true;
  const [pending, setPending] = useState({}); // v2: id → the suggestion still waiting for a tap
  const [off, setOff] = useState(() => new Set()); // v2: chips without the ✓
  const [messages, setMessages] = useState([]);
  const [buttons, setButtons] = useState([]);
  const [working, setWorking] = useState(null);
  const [resume, setResume] = useState(() => resumes.find((r) => r._id === resumeId) || (currentResume?._id === resumeId ? currentResume : null));
  const [v4, setV4] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [fallback, setFallback] = useState(false);
  const [undone, setUndone] = useState({}); // turn → true
  const [confirmUndo, setConfirmUndo] = useState(null); // a turn edited since: "undo anyway?"
  const [editing, setEditing] = useState(null); // { change, title, text }
  const [retry, setRetry] = useState(0);
  const bar = useRef(null);
  const scroll = useRef(null);

  const take = (d) => {
    if (!d) return;
    if (Array.isArray(d.messages)) setMessages((m) => [...m, ...d.messages.filter(Boolean)]);
    if (Array.isArray(d.buttons)) setButtons(d.buttons);
    if (d.working !== undefined) setWorking(d.working || null);
    if (d.resume) { setResume(d.resume); if (replaceResume) replaceResume(d.resume); }
    if (d.v4) setV4(d.v4);
    if (d.proposal && Array.isArray(d.proposal.items)) setPending(Object.fromEntries(d.proposal.items.map((x) => [x.id, x])));
  };

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const d = await agentStart(resumeId);
        if (!live || !d) return;
        setMessages(Array.isArray(d.messages) ? d.messages : []);
        setButtons(Array.isArray(d.buttons) ? d.buttons : []);
        setWorking(d.working || null);
        if (d.resume) { setResume(d.resume); if (replaceResume) replaceResume(d.resume); }
        if (d.v4) setV4(d.v4);
        if (d.proposal && Array.isArray(d.proposal.items)) setPending(Object.fromEntries(d.proposal.items.map((x) => [x.id, x])));
      } catch (e) { if (live) setErr(agentError(e).text); }
    })();
    return () => { live = false; };
  }, [resumeId, retry]);
  useEffect(() => { const t = setTimeout(() => scroll.current?.scrollToEnd?.({ animated: true }), 60); return () => clearTimeout(t); }, [messages.length, buttons.length]);

  const lastLang = (fallback = "en") => ([...messages].reverse().find((m) => m.from === "tdc" && m.reply_language) || {}).reply_language || fallback;
  const run = async (fn, { restore } = {}) => {
    if (busy) return;
    setBusy(true); setErr("");
    try { take(await fn()); setFallback(false); } catch (e) {
      const x = agentError(e, lastLang(null)); // no reply yet → the language the server heard (a 429 SLOW_DOWN carries it)
      setErr(x.text);
      if (x.fallback) setFallback(true);
      if (restore && x.keep) bar.current?.restore(restore);
    } finally { setBusy(false); }
  };

  const send = (preset) => {
    const text = String(preset != null ? preset : bar.current?.get() || "").trim();
    if (!text || busy) return;
    const voice = preset == null && !!bar.current?.voiced?.();
    if (preset == null) bar.current?.clear();
    setButtons([]);
    setMessages((m) => [...m, { from: "me", text, pending: true, input: voice ? "voice" : "text" }]);
    run(async () => {
      try {
        const d = await agentSay(resumeId, text, { voice });
        setMessages((m) => m.filter((x) => !x.pending));
        return { ...d, messages: d && Array.isArray(d.messages) ? d.messages : [] };
      } catch (e) { setMessages((m) => m.filter((x) => !x.pending)); throw e; }
    }, { restore: preset == null ? text : null });
  };
  const tap = (b) => {
    if (busy) return;
    if (b.action === "choice") { setButtons([]); run(() => agentChoose(resumeId, { id: b.id, value: b.value })); return; }
    if (b.action === "skill") { setButtons((bs) => bs.filter((x) => x !== b)); run(() => agentSkill(resumeId, b.value).then((d) => ({ ...d, buttons: undefined }))); return; }
    send(b.value);
  };
  const undo = (turn, force) => run(async () => {
    try {
      const d = await agentUndo(resumeId, turn, force);
      setUndone((u) => ({ ...u, [turn]: true }));
      setConfirmUndo(null);
      return d;
    } catch (e) {
      if (agentError(e).changed) { setConfirmUndo(turn); return null; }
      throw e;
    }
  });
  const openEdit = (change) => {
    const e = entryOf(resume, change);
    if (!e) return;
    setEditing({ change, title: e.title, text: e.lines.join("\n") });
  };
  const saveEdit = () => {
    const ed = editing;
    if (!ed) return;
    setEditing(null);
    run(() => agentEdit(resumeId, { field: ed.change.field, entryId: ed.change.entryId, title: ed.title, bullets: ed.text.split("\n").map((l) => l.trim()).filter(Boolean) }));
  };

  // ---------- v2: the taps on the suggestions ----------
  const confirm = (body) => run(async () => {
    const d = await agentConfirm(resumeId, body);
    setOff((o) => { const n = new Set(o); for (const id of [...(body.accept || []), ...(body.reject || [])]) n.delete(id); return n; });
    return d;
  });
  const toggle = (id) => setOff((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const editCard = (it) => { bar.current?.set(editText(it)); };
  const chipsOf = (m) => (m.v2 && Array.isArray(m.chips) ? m.chips.map((c) => pending[c.id]).filter(Boolean) : []);
  const cardsOf = (m) => (m.v2 && Array.isArray(m.suggestions) ? m.suggestions.filter((x) => x.kind !== "skill").map((x) => pending[x.id]).filter(Boolean) : []);

  const lastTdc = [...messages].reverse().find((m) => m.from === "tdc");
  return (
    <Screen>
      <ScreenHeader title="resume coach" onBack={() => navigation.goBack()} />
      <ChatErrorBoundary screen="agent" onRetry={() => setRetry((n) => n + 1)}>
        <KeyboardAvoidingView behavior="padding" style={s.layout}>
          <LivePreview resume={resume} v4={v4} working={working} />
          <ScrollView ref={scroll} style={s.transcript} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" testID="agent-transcript">
            {messages.map((m, i) => (
              <View key={`${i}-${m.at || ""}`}>
                <View style={[s.row, m.from === "me" && s.mine]}>
                  {m.from !== "me" ? <View style={s.avatar}><Ionicons name="sparkles" size={14} color={T.ink} /></View> : null}
                  <View style={[s.msg, m.from === "me" ? s.me : s.tdc, v2 && m.from !== "me" && s.short, m.pending && s.pending]} testID={m.from === "me" ? "agent-me" : "agent-tdc"}>
                    <Text style={s.text} maxFontSizeMultiplier={MAX_FONT_SCALE}>{m.text}</Text>
                    {m.from === "me" && m.input === "voice" ? <Text style={s.meta} maxFontSizeMultiplier={MAX_FONT_SCALE}>spoken</Text> : null}
                    {m.from !== "me" && m.next ? <Text style={s.next} maxFontSizeMultiplier={MAX_FONT_SCALE} testID="agent-next">{`next: ${m.next}`}</Text> : null}
                  </View>
                </View>
                {v2 && m.from !== "me" ? (
                  <>
                    <V2Chips items={chipsOf(m)} off={off} busy={busy} lang={m.reply_language || lastLang()} onToggle={toggle} onAdd={(plan) => confirm(plan)}
                      onReplace={(it) => confirm({ accept: [it.id], replace: { [it.id]: capOf(it).remove } })} onKeepOld={(it) => confirm({ reject: [it.id] })} />
                    {cardsOf(m).map((it) => (
                      <SuggestionCard key={it.id} item={it} busy={busy} onAdd={(x) => confirm({ accept: [x.id] })} onEdit={editCard} onSkip={(x) => confirm({ reject: [x.id] })} />
                    ))}
                    {Array.isArray(m.saved) && m.saved.length ? (
                      <SavedCard resume={resume} saved={m.saved} turn={m.turn} undone={!!(m.turn != null && undone[m.turn])} busy={busy} onUndo={(t) => undo(t)} />
                    ) : null}
                  </>
                ) : null}
                {m.from !== "me" && Array.isArray(m.changes) && m.changes.length ? (
                  <ChangesCard changes={m.changes} turn={m.turn} undone={!!(m.turn != null && undone[m.turn])} busy={busy} onUndo={() => undo(m.turn)} onEdit={openEdit} />
                ) : null}
                {m === lastTdc && buttons.length ? (
                  <View style={s.buttons} testID="agent-buttons">
                    {buttons.map((b) => (
                      <Pressable key={`${b.action}-${b.value}`} onPress={() => tap(b)} disabled={busy} style={({ pressed }) => [s.button, b.action === "choice" && s.choice, b.danger && s.danger, pressed && s.pressed]}
                        accessibilityRole="button" accessibilityLabel={b.action === "skill" ? `add skill ${b.label}` : b.label} testID={`agent-button-${b.value}`}>
                        {b.action === "skill" ? <Ionicons name="add" size={14} color={T.ink} /> : null}
                        <Text style={[s.buttonText, b.danger && s.dangerText]} maxFontSizeMultiplier={MAX_FONT_SCALE}>{b.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
            {busy ? <View style={s.status} testID="agent-thinking"><Text style={s.statusText} maxFontSizeMultiplier={MAX_FONT_SCALE}>the coach is working on it…</Text></View> : null}
            {confirmUndo != null ? (
              <View style={s.banner} testID="agent-undo-anyway">
                <Text style={s.bannerText} maxFontSizeMultiplier={MAX_FONT_SCALE}>this was changed after. undo anyway?</Text>
                <Pressable onPress={() => undo(confirmUndo, true)} style={s.button} accessibilityRole="button" accessibilityLabel="undo anyway"><Text style={s.buttonText}>undo anyway</Text></Pressable>
                <Pressable onPress={() => setConfirmUndo(null)} style={s.button} accessibilityRole="button" accessibilityLabel="keep it"><Text style={s.buttonText}>keep it</Text></Pressable>
              </View>
            ) : null}
            {err ? <Text style={s.err} maxFontSizeMultiplier={MAX_FONT_SCALE} accessibilityLiveRegion="polite" testID="agent-error">{err}</Text> : null}
            {fallback ? (
              <Pressable onPress={() => navigation.setParams ? navigation.setParams({ guided: true }) : null} style={[s.button, s.guided]} accessibilityRole="button" accessibilityLabel="use the guided coach" testID="agent-guided">
                <Text style={s.buttonText} maxFontSizeMultiplier={MAX_FONT_SCALE}>use the guided coach</Text>
              </Pressable>
            ) : null}
          </ScrollView>
          {v2 ? null : <QuickReplies chips={AGENT_CHIPS} onPick={(c) => send(c)} disabled={busy} />}
          <View style={s.composer}>
            <ChatInputBar ref={bar} busy={busy} speakOn={speakOn} placeholder={speakOn ? "tell me anything, type or speak…" : "tell me anything about your resume…"} onSend={() => send()} />
          </View>
        </KeyboardAvoidingView>
      </ChatErrorBoundary>
      <Modal visible={!!editing} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <View style={s.overlay}>
          <View style={s.sheet} testID="agent-edit-sheet">
            <Text style={s.sheetTitle} maxFontSizeMultiplier={MAX_FONT_SCALE}>edit</Text>
            <TextInput value={editing?.title || ""} onChangeText={(t) => setEditing((e) => ({ ...e, title: t }))} style={s.input} accessibilityLabel="name" maxFontSizeMultiplier={MAX_FONT_SCALE} />
            <Text style={s.hint} maxFontSizeMultiplier={MAX_FONT_SCALE}>one line per bullet, up to 4</Text>
            <TextInput value={editing?.text || ""} onChangeText={(t) => setEditing((e) => ({ ...e, text: t }))} style={[s.input, s.lines]} multiline accessibilityLabel="lines" maxFontSizeMultiplier={MAX_FONT_SCALE} />
            <View style={s.sheetRow}>
              <Pressable onPress={() => setEditing(null)} style={s.button} accessibilityRole="button" accessibilityLabel="cancel"><Text style={s.buttonText}>cancel</Text></Pressable>
              <Pressable onPress={saveEdit} style={[s.button, s.choice]} accessibilityRole="button" accessibilityLabel="save" testID="agent-edit-save"><Text style={s.buttonText}>save</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const s = StyleSheet.create({
  layout: { flex: 1 },
  transcript: { flex: 1, backgroundColor: T.sand, borderTopWidth: 1, borderBottomWidth: 1, borderColor: T.line },
  body: { paddingHorizontal: 12, paddingVertical: 12 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 10 },
  mine: { justifyContent: "flex-end" },
  avatar: { width: 30, height: 30, borderRadius: 11, backgroundColor: T.yellowSoft, borderWidth: 1, borderColor: T.yellow, alignItems: "center", justifyContent: "center" },
  msg: { maxWidth: "85%", flexShrink: 1, borderRadius: 17, paddingHorizontal: 13, paddingVertical: 10, borderWidth: 1 },
  tdc: { backgroundColor: T.card, borderColor: T.line, borderTopLeftRadius: 5 },
  short: { maxWidth: "78%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderTopLeftRadius: 5 },
  me: { backgroundColor: T.yellowSoft, borderColor: T.yellow, borderTopRightRadius: 5 },
  pending: { opacity: 0.7 },
  text: { fontFamily: F.body, fontSize: 15, color: T.ink, lineHeight: 22 },
  meta: { fontFamily: F.body, fontSize: 11.5, color: T.textMuted, marginTop: 3 },
  next: { fontFamily: F.bodySemi, fontSize: 13.5, color: T.ink, lineHeight: 19, marginTop: 6 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginLeft: 38, marginBottom: 12 },
  button: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: T.line, backgroundColor: T.card },
  choice: { borderColor: T.yellow, backgroundColor: T.yellowSoft },
  danger: { borderColor: T.danger, backgroundColor: T.dangerBg },
  dangerText: { color: T.danger },
  buttonText: { fontFamily: F.bodySemi, fontSize: 14, color: T.ink },
  pressed: { opacity: 0.6 },
  guided: { alignSelf: "flex-start", marginTop: 6 },
  status: { alignSelf: "flex-start", marginLeft: 38, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, backgroundColor: T.card },
  statusText: { fontFamily: F.bodySemi, fontSize: 13, color: T.textMuted },
  banner: { gap: 8, padding: 10, borderRadius: 14, backgroundColor: T.card, borderWidth: 1, borderColor: T.line, marginBottom: 10 },
  bannerText: { fontFamily: F.bodySemi, fontSize: 13.5, color: T.ink },
  err: { fontFamily: F.bodyMedium, fontSize: 13, color: T.danger, marginVertical: 6 },
  composer: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, backgroundColor: T.paper },
  overlay: { flex: 1, backgroundColor: T.overlay, justifyContent: "flex-end" },
  sheet: { backgroundColor: T.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18, paddingBottom: 34, gap: 8 },
  sheetTitle: { fontFamily: F.heading, fontSize: 18, color: T.ink },
  hint: { fontFamily: F.body, fontSize: 13, color: T.textMuted },
  input: { fontFamily: F.body, fontSize: 15, color: T.ink, borderWidth: 1, borderColor: T.ink, borderRadius: 12, padding: 10 },
  lines: { minHeight: 140, textAlignVertical: "top" },
  sheetRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
});
