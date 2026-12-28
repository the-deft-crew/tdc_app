// feat/video-popup (app): the admin's video popup (e.g. New Year), once per person while it's live.
//   - asks GET /app-popup/current; shows only when the screen is free (tour gate, after-onboarding sheet, tour, keyboard)
//   - holds the tour gate while it shows; plays muted, tap for sound; close at once; the button only for a real screen
//   - counted once it plays ("shown"), then "closed" / "cta"; remembered on the phone (guests too, not counted)
//   - a video that won't load: skipped, tried again later; after 3 failures "error" and never again
//   - a test popup comes back after the admin's "reset my view"; App.js mounts the host
//   node tests/app/video-popup.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();

const tokens = { color: new Proxy({}, { get: () => "#111" }), font: new Proxy({}, { get: () => "f" }), MAX_FONT_SCALE: 1.3 };

(async () => {
  const { React, mount } = H.makeReact();
  let appState = "active";
  const { rn } = H.makeRN({ AccessibilityInfo: { isReduceMotionEnabled: async () => false, addEventListener: () => ({ remove() {} }) } });
  Object.defineProperty(rn.AppState, "currentState", { get: () => appState });
  const store = new Map();
  const AsyncStorage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, v); }, removeItem: async (k) => { store.delete(k); } };
  const Auth = React.createContext(null);
  const Tour = React.createContext(null);
  const gateLoad = H.loader({});
  const gate = gateLoad(path.join(H.SRC, "engagement", "tour", "tourGate.js"));
  let sheet = null;
  const navs = [];
  const SCREENS = new Set(["Points", "Career", "BrandOffers"]);
  const mocks = {
    react: React, "react-native": rn, "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
    "expo-av": { Video: "Video", ResizeMode: { CONTAIN: "contain" }, Audio: { setAudioModeAsync: async () => {} } },
    "/lib/soundManager": { configureAudio: async () => {} },
    "/context/AuthContext": { AuthContext: Auth },
    "/engagement/tour/TourProvider": { TourContext: Tour },
    "/engagement/tour/tourGate": gate,
    "/onboarding/afterOnboarding": { showingNow: () => sheet },
    "/navigation/navigationRef": { navigationRef: { isReady: () => true } },
    "/navigation/routes": { navigateAnywhere: (_r, name, params) => navs.push([name, params]), pathTo: (name) => (SCREENS.has(name) ? ["Drawer", {}] : null) },
    "/theme/tokens": tokens,
  };
  const Host = H.loader(mocks)(path.join(H.SRC, "popup", "VideoPopupHost.js"));
  Host._test.deps.everyMs = 20;
  let server = null;
  const calls = [];
  Host._test.deps.get = async (url) => { calls.push(["get", url]); return { data: { data: { popup: server } } }; };
  Host._test.deps.post = async (url, body) => { calls.push(["post", url, body.event]); return { data: { success: true } }; };
  const audio = [];
  Host._test.deps.loud = async () => { audio.push("loud"); };
  Host._test.deps.quiet = async () => { audio.push("quiet"); };
  let clock = 1e6;
  Host._test.deps.now = () => clock;
  const NY = { id: "p1", title: "New Year", videoUrl: "https://cdn/v.mp4", posterUrl: "https://cdn/p.jpg", ctaLabel: "See deals", ctaRoute: "BrandOffers", endsAt: "2027-01-07T18:59:00Z", test: false };
  const show = (auth = { token: "t", user: { _id: "u1", role: "student" }, isGuest: false }, tour = { running: false, homeReady: true }) =>
    mount(React.createElement(Auth.Provider, { value: auth }, React.createElement(Tour.Provider, { value: tour }, React.createElement(Host.default))));
  const popupOf = (m) => H.find(m.tree, (n) => n.props?.testID === "video-popup");
  const videoOf = (m) => H.find(m.tree, (n) => n.props?.testID === "video-popup-video");
  const posts = (ev) => calls.filter((c) => c[0] === "post" && c[2] === ev).length;
  const reset = () => { store.clear(); calls.length = 0; navs.length = 0; sheet = null; appState = "active"; };

  console.log("── nothing live");
  reset(); server = null;
  let m = show();
  await H.tick(120); m.rerender();
  ok(calls.some((c) => c[0] === "get" && c[1] === "/app-popup/current"), "asks the server for the current popup");
  ok(!popupOf(m), "nothing live: no popup");
  m.unmount();

  console.log("── waits for a free screen");
  reset(); server = NY; sheet = "push";
  m = show();
  await H.tick(120); m.rerender();
  ok(!popupOf(m), "another sheet showing (the push ask): waits");
  sheet = null; gate.holdTour("alert");
  await H.tick(120); m.rerender();
  ok(!popupOf(m), "an alert holds the tour gate: waits");
  gate.releaseTour("alert");
  await H.tick(120); m.rerender();
  ok(!!popupOf(m), "screen free: the popup shows");
  ok(gate.isTourHeld(), "…and holds the tour gate (nothing opens on top)");
  const v = videoOf(m);
  ok(v.props.source.uri === NY.videoUrl && v.props.posterSource.uri === NY.posterUrl && v.props.shouldPlay === true && v.props.isMuted === true, "plays the video muted, with the cover while it loads");
  ok(!!H.byLabel(m.tree, "close"), "the close button is there at once");
  ok(posts("shown") === 0, "not counted before it plays");
  v.props.onPlaybackStatusUpdate({ isLoaded: true, isPlaying: true });
  await H.tick(30); m.rerender();
  ok(posts("shown") === 1 && store.get(Host.SEEN_KEY("p1", "u1")) === "1", "playing: 'shown' counted once and remembered on the phone");
  videoOf(m).props.onPlaybackStatusUpdate({ isLoaded: true, isPlaying: true });
  ok(posts("shown") === 1, "…only once");
  await H.byLabel(m.tree, "turn the sound on").props.onPress();
  m.rerender();
  ok(videoOf(m).props.isMuted === false && !!H.byLabel(m.tree, "turn the sound off"), "tap the video: sound on");
  await H.tick(10);
  ok(audio.includes("loud"), "…and it plays through the iPhone's silent switch (only after the tap)");
  ok(/tap for sound|sound on/.test(H.textOf(popupOf(m))), "a hint about the sound once it loaded");
  ok(!!H.byLabel(m.tree, "See deals"), "the admin's button (its screen exists)");
  await H.byLabel(m.tree, "See deals").props.onPress();
  await H.tick(320); m.rerender();
  ok(!popupOf(m) && posts("cta") === 1, "button: closes, 'cta' counted");
  ok(navs.length === 1 && navs[0][0] === "BrandOffers" && navs[0][1].from === "video-popup", "…and opens that screen");
  ok(!gate.isTourHeld(), "…the tour gate is free again");
  ok(audio[audio.length - 1] === "quiet", "…and the app's usual audio mode is back (its sounds respect the silent switch)");
  m.unmount();

  console.log("── once per person");
  calls.length = 0;
  m = show();
  await H.tick(150); m.rerender();
  ok(!popupOf(m), "seen on this phone: not again");
  ok(posts("shown") === 1, "…but the server is told again (in case it missed it while offline)");
  m.unmount();

  console.log("── close, guests, tour");
  reset(); server = { ...NY, ctaLabel: "Open", ctaRoute: "NoSuchScreen" };
  m = show();
  await H.tick(120); m.rerender();
  ok(!!popupOf(m) && !H.byLabel(m.tree, "Open"), "a button for a screen the app doesn't have: not shown");
  videoOf(m).props.onPlaybackStatusUpdate({ isLoaded: true, isPlaying: true });
  await H.byLabel(m.tree, "close").props.onPress();
  await H.tick(30); m.rerender();
  ok(!popupOf(m) && posts("closed") === 1, "close: 'closed' counted");
  m.unmount();

  reset(); server = NY;
  m = show({ token: null, user: null, isGuest: true });
  await H.tick(120); m.rerender();
  ok(!!popupOf(m), "a guest sees it too (the server decides)");
  videoOf(m).props.onPlaybackStatusUpdate({ isLoaded: true, isPlaying: true });
  await H.byLabel(m.tree, "close").props.onPress();
  await H.tick(30);
  ok(calls.filter((c) => c[0] === "post").length === 0, "…nothing is posted for a guest");
  ok(store.get(Host.SEEN_KEY("p1", "guest")) === "1", "…remembered on the phone");
  m.unmount();
  m = show({ token: null, user: null, isGuest: true });
  await H.tick(120); m.rerender();
  ok(!popupOf(m), "…and not shown to the guest again");
  m.unmount();

  reset(); server = NY;
  m = show({ token: null, user: null, isGuest: false });
  await H.tick(120); m.rerender();
  ok(!popupOf(m) && !calls.length, "signed out (login screen): nothing, not even asked");
  m.unmount();

  reset(); server = NY;
  m = show(undefined, { running: true, homeReady: true });
  await H.tick(120); m.rerender();
  ok(!popupOf(m), "the tour running: waits");
  m.unmount();
  m = show(undefined, { running: false, homeReady: false });
  await H.tick(120); m.rerender();
  ok(!popupOf(m), "Home not ready: waits");
  m.unmount();
  appState = "background";
  m = show();
  await H.tick(120); m.rerender();
  ok(!popupOf(m), "the app in the background: waits");
  m.unmount();

  console.log("── no timer requests");
  reset(); server = null;
  m = show();
  await H.tick(80);
  const gets = () => calls.filter((c) => c[0] === "get").length;
  const first = gets();
  clock += 60 * 60 * 1000; // an hour with the app open
  await H.tick(200);
  ok(first === 1 && gets() === 1, "the app open for an hour: still one request (no polling)", String(gets()));
  m.unmount();

  console.log("── a video that won't load");
  reset(); server = NY;
  for (let i = 1; i <= Host.MAX_FAILS; i++) {
    m = show();
    await H.tick(120); m.rerender();
    ok(!!popupOf(m), `try ${i}: shows`);
    videoOf(m).props.onError("network");
    await H.tick(30); m.rerender();
    ok(!popupOf(m) && !gate.isTourHeld(), `try ${i}: error → closed, the gate free`);
    m.unmount();
  }
  ok(posts("error") === 1 && posts("shown") === 0, `after ${Host.MAX_FAILS} failures: 'error' reported once, never 'shown'`);
  m = show();
  await H.tick(120); m.rerender();
  ok(!popupOf(m), "…and not tried again on this phone");
  m.unmount();

  console.log("── test popups (admins)");
  reset(); server = { ...NY, id: "t1", test: true };
  m = show({ token: "t", user: { _id: "a1", role: "student" }, isGuest: false });
  await H.tick(120); m.rerender();
  ok(/only admins see this/.test(H.textOf(popupOf(m))), "a test popup says only admins see it");
  videoOf(m).props.onPlaybackStatusUpdate({ isLoaded: true, isPlaying: true });
  await H.byLabel(m.tree, "close").props.onPress();
  m.unmount();
  m = show({ token: "t", user: { _id: "a1", role: "student" }, isGuest: false });
  await H.tick(120); m.rerender();
  ok(!!popupOf(m), "the server sends it again after 'reset my view': it shows again on this phone");
  m.unmount();
  gate.releaseTour(Host._test.HOLD);

  console.log("── the wiring");
  const app = H.read("App.js");
  ok(/import VideoPopupHost from "\.\/app\/src\/popup\/VideoPopupHost"/.test(app) && /<VideoPopupHost \/>/.test(app), "App.js mounts the host once");
  const src = H.read("app/src/popup/VideoPopupHost.js");
  ok(/from "expo-av"/.test(src) && !/expo-video/.test(src), "uses expo-av (already in the app; no new native module, so an update can carry it)");
  ok(!/afterOnboarding\.(begin|settle|reset)\(/.test(src), "not a slot in the after-onboarding queue (it would wait forever for guests and non-students); it only waits while a sheet shows");

  done();
})();
