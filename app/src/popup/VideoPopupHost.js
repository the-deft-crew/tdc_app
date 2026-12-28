// app/src/popup/VideoPopupHost.js (feat/video-popup; server routes/appPopup.routes.js, admin page "app video popup")
// The video an admin uploaded (e.g. the New Year greeting), ONCE per person while it's live and inside its window.
//   - who: signed-in people (the server picks by role, and remembers "seen" for the account on every phone) and guests
//     (the server says whether guests see it; this phone remembers). Test popups reach admins only.
//   - when: Home is ready, the tour isn't running, nothing else is on screen (the tour gate: alerts, celebrations,
//     permission prompts, the after-onboarding sheets), the keyboard is down, the app is in front. Asked on open, on
//     every return to the app (at most every 5 min), and on account changes. Never on a timer while the app stays
//     open (fix/video-popup-device: that was one request per user every 5 min).
//   - it holds the tour gate while it shows, so nothing else opens on top.
//   - plays muted (tap the video for sound), the close button shows at once, the cover image while it loads.
//     Counted once it plays: "shown", then "closed" / "cta". A video that won't load is skipped this time and tried
//     again on the next open; after 3 failures on this phone it's reported ("error") and not tried again.
//   - the optional button opens a screen only if the app has it.
// Sound: tapping for sound also plays through the iPhone's silent switch (the app's own sounds respect it, so the
// app's usual audio mode comes back when the popup closes). Reduce motion: no fade. Kill switch: FLAG_VIDEO_POPUP_V1=off on the server (the server then sends no popup).
// Mounted once in App.js.
import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, AppState, Keyboard, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Audio, Video, ResizeMode } from "expo-av";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthContext } from "../context/AuthContext";
import { TourContext } from "../engagement/tour/TourProvider";
import { holdTour, releaseTour, isTourHeld } from "../engagement/tour/tourGate";
import * as afterOnboarding from "../onboarding/afterOnboarding";
import { navigationRef } from "../navigation/navigationRef";
import { navigateAnywhere, pathTo } from "../navigation/routes";
import { configureAudio } from "../lib/soundManager";
import { color as T, font as F, MAX_FONT_SCALE } from "../theme/tokens";

export const SEEN_KEY = (id, who) => `@tdc_video_popup_seen:${id}:${who}`; // "1": shown on this phone
export const FAIL_KEY = (id, who) => `@tdc_video_popup_fail:${id}:${who}`; // failed loads on this phone
export const MAX_FAILS = 3;
export const LOAD_TIMEOUT_MS = 20000;
export const RECHECK_MS = 5 * 60 * 1000;
const HOLD = "video-popup";

const deps = {
  get: (url) => { const m = require("../api/api"); return (m.default || m).get(url, { timeout: 10000 }); },
  post: (url, body) => { const m = require("../api/api"); return (m.default || m).post(url, body, { timeout: 10000 }); },
  storage: AsyncStorage,
  everyMs: 1000,
  now: () => Date.now(),
  // iPhone: sound even with the silent switch on, only after the tap; back to the app's usual mode after
  loud: () => Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false, shouldDuckAndroid: true, playThroughEarpieceAndroid: false }),
  quiet: () => configureAudio(),
};

/** The popup for this person now, or null. who: the account id, or "guest" */
export async function fetchPopup(who, signedIn) {
  const r = await deps.get("/app-popup/current");
  const p = r?.data?.data?.popup;
  if (!p || !p.id || !p.videoUrl) return null;
  // a test popup the server sends again was reset by the admin ("reset my view"): show it again
  if (!p.test && (await deps.storage.getItem(SEEN_KEY(p.id, who)).catch(() => null)) === "1") {
    if (signedIn) send(p.id, "shown"); // seen here but the server didn't get it (offline): tell it now, don't show again
    return null;
  }
  const fails = Number(await deps.storage.getItem(FAIL_KEY(p.id, who)).catch(() => 0)) || 0;
  if (fails >= MAX_FAILS) return null;
  return p;
}

let sendSigned = false; // only signed-in people are counted (the server refuses guests)
function send(id, event) {
  if (!sendSigned) return Promise.resolve(null);
  return deps.post(`/app-popup/${id}/seen`, { event }).catch(() => null);
}

/** Does the app have this screen? (the admin types its name) */
export const routeExists = (name) => { try { return !!(name && pathTo(name)); } catch { return false; } };

/** The popup itself (exported for tests) */
export function VideoPopup({ popup, onClose, onCta, onPlaying, onFail, reduceMotion }) {
  const [muted, setMuted] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const started = useRef(false);
  const failed = useRef(false);
  useEffect(() => {
    started.current = false; failed.current = false; setLoaded(false); setMuted(true);
    if (!popup) return undefined;
    const t = setTimeout(() => { if (!started.current && !failed.current) { failed.current = true; onFail?.("timeout"); } }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [popup?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!popup) return null;
  const cta = popup.ctaLabel && routeExists(popup.ctaRoute);
  const status = (s) => {
    if (s?.isLoaded) setLoaded(true);
    if (s?.isPlaying && !started.current) { started.current = true; onPlaying?.(); }
  };
  const fail = (e) => { if (failed.current || started.current) return; failed.current = true; onFail?.(String(e || "error")); };
  return (
    <Modal visible transparent animationType={reduceMotion ? "none" : "fade"} onRequestClose={onClose} statusBarTranslucent>
      <View style={s.backdrop} testID="video-popup" accessibilityViewIsModal>
        <View style={s.frame}>
          <Pressable onPress={() => setMuted((m) => { if (m) Promise.resolve().then(deps.loud).catch(() => {}); return !m; })} style={s.videoWrap} accessibilityRole="button" accessibilityLabel={muted ? "turn the sound on" : "turn the sound off"} testID="video-popup-sound">
            <Video
              testID="video-popup-video"
              style={s.video}
              source={{ uri: popup.videoUrl }}
              posterSource={popup.posterUrl ? { uri: popup.posterUrl } : undefined}
              usePoster={!!popup.posterUrl}
              posterStyle={s.video}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay
              isMuted={muted}
              isLooping={false}
              onPlaybackStatusUpdate={status}
              onError={fail}
            />
            {loaded ? (
              <View style={s.soundPill} pointerEvents="none">
                <Text style={s.soundText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{muted ? "tap for sound" : "sound on"}</Text>
              </View>
            ) : null}
          </Pressable>
          {popup.test ? <Text style={s.test} maxFontSizeMultiplier={MAX_FONT_SCALE}>test: only admins see this</Text> : null}
          {cta ? (
            <Pressable onPress={onCta} style={s.cta} accessibilityRole="button" accessibilityLabel={popup.ctaLabel} testID="video-popup-cta">
              <Text style={s.ctaText} maxFontSizeMultiplier={MAX_FONT_SCALE}>{popup.ctaLabel}</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={onClose} style={s.close} hitSlop={12} accessibilityRole="button" accessibilityLabel="close" testID="video-popup-close">
          <Text style={s.closeText} maxFontSizeMultiplier={MAX_FONT_SCALE}>✕</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

export default function VideoPopupHost() {
  const { token, user, isGuest } = useContext(AuthContext) || {};
  const tour = useContext(TourContext);
  const tourRef = useRef(tour);
  tourRef.current = tour;
  const signedIn = !!token && !isGuest;
  const who = signedIn ? String(user?._id || user?.id || "") || null : isGuest ? "guest" : null;
  const [popup, setPopup] = useState(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const pending = useRef(null); // fetched, waiting for a free screen
  const keyboard = useRef(false);
  const lastAsk = useRef(0);
  const asking = useRef(false);
  sendSigned = signedIn;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => setReduceMotion(!!v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.("reduceMotionChanged", (v) => setReduceMotion(!!v));
    const a = Keyboard.addListener("keyboardDidShow", () => { keyboard.current = true; });
    const b = Keyboard.addListener("keyboardDidHide", () => { keyboard.current = false; });
    return () => { sub?.remove?.(); a?.remove?.(); b?.remove?.(); };
  }, []);

  const ask = useCallback(async () => {
    if (!who || asking.current || popup) return;
    asking.current = true;
    lastAsk.current = deps.now();
    try { pending.current = await fetchPopup(who, signedIn); } catch { pending.current = null; } finally { asking.current = false; }
  }, [who, signedIn, popup]);

  // a new account (or signed out): forget, ask again
  useEffect(() => { pending.current = null; lastAsk.current = 0; if (who) ask(); }, [who]); // eslint-disable-line react-hooks/exhaustive-deps

  // back in the app: ask again (at most every 5 min)
  useEffect(() => {
    const sub = AppState.addEventListener?.("change", (st) => { if (st === "active" && deps.now() - lastAsk.current >= RECHECK_MS) ask(); });
    return () => sub?.remove?.();
  }, [ask]);

  // show it when the screen is free
  useEffect(() => {
    if (!who) return undefined;
    let live = true;
    let timer = null;
    const loop = () => {
      if (!live) return;
      const p = pending.current;
      const t = tourRef.current;
      const free = p && !popup && AppState.currentState === "active" && !keyboard.current && !isTourHeld() && !afterOnboarding.showingNow()
        && !t?.running && t?.homeReady !== false && navigationRef?.isReady?.() !== false;
      if (free) {
        pending.current = null;
        holdTour(HOLD);
        setPopup(p);
        return;
      }
      timer = setTimeout(loop, deps.everyMs);
    };
    timer = setTimeout(loop, deps.everyMs);
    return () => { live = false; clearTimeout(timer); };
  }, [who, popup, ask]);

  useEffect(() => () => releaseTour(HOLD), []);

  const finish = (event) => {
    const p = popup;
    if (!p) return;
    deps.storage.setItem(SEEN_KEY(p.id, who), "1").catch(() => {});
    if (event) send(p.id, event);
    setPopup(null);
    releaseTour(HOLD);
    Promise.resolve().then(deps.quiet).catch(() => {});
    if (event === "cta") setTimeout(() => navigateAnywhere(navigationRef, p.ctaRoute, { from: "video-popup" }), 250);
  };
  const onPlaying = () => {
    if (!popup) return;
    deps.storage.setItem(SEEN_KEY(popup.id, who), "1").catch(() => {}); // once it plays it counts as seen, even if the app is killed
    send(popup.id, "shown");
  };
  const onFail = async () => {
    const p = popup;
    if (!p) return;
    const n = (Number(await deps.storage.getItem(FAIL_KEY(p.id, who)).catch(() => 0)) || 0) + 1;
    await deps.storage.setItem(FAIL_KEY(p.id, who), String(n)).catch(() => {});
    if (n >= MAX_FAILS) send(p.id, "error"); // the server stops sending it to this account
    setPopup(null);
    releaseTour(HOLD);
    Promise.resolve().then(deps.quiet).catch(() => {});
  };

  return <VideoPopup popup={popup} reduceMotion={reduceMotion} onClose={() => finish("closed")} onCta={() => finish("cta")} onPlaying={onPlaying} onFail={onFail} />;
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  frame: { width: "100%", maxWidth: 420, alignItems: "center" },
  videoWrap: { width: "100%", aspectRatio: 9 / 16, maxHeight: "78%", borderRadius: 20, overflow: "hidden", backgroundColor: "#000" },
  video: { width: "100%", height: "100%" },
  soundPill: { position: "absolute", bottom: 12, alignSelf: "center", backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  soundText: { fontFamily: F.bodyMedium, fontSize: 13, color: T.white },
  test: { marginTop: 10, fontFamily: F.bodyMedium, fontSize: 13, color: T.yellow },
  cta: { marginTop: 16, backgroundColor: T.yellow, borderRadius: 26, paddingHorizontal: 26, paddingVertical: 13, minWidth: 200, alignItems: "center" },
  ctaText: { fontFamily: F.headingBold, fontSize: 16, color: T.ink },
  close: { position: "absolute", top: 52, right: 20, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  closeText: { fontSize: 18, color: T.white, fontFamily: F.bodyMedium },
});

// tests only
export const _test = { deps, HOLD };
