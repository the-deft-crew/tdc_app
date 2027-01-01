// feat/app-version-v2: the update screen and banner, per store, with the admin's switch and two lines
//   the app asks for its own store's versions (?platform=ios | android)
//   switched off on the server (enabled false): nothing, even below the minimum
//   two lines on both: English first, a short Roman Urdu line under it (the admin's, else the built-in ones)
//   "later" hides the banner for 24 hours; after that it's back; a newer recommended version shows it at once
//   below the minimum always beats the banner; the store links are fixed in the app (never the server's)
//   node tests/app/app-update-v2.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();

(async () => {
  const V = H.loader({})(path.join(H.SRC, "update", "versionPolicy.js"));

  console.log("-- rules");
  const P = { enabled: true, minimum: "1.3.5", recommended: "1.3.9", message_en: "new coach", message_roman_ur: "naya coach", message: "new coach" };
  ok(V.decide("1.3.4", { ...P, enabled: false }).state === null && V.decide("1.3.6", { ...P, enabled: false }).state === null, "switched off: nothing, below the minimum too");
  ok(V.decide("1.3.4", P).state === "required" && V.decide("1.3.6", P).state === "recommended", "on: required below the minimum (it beats the banner), recommended between");
  ok(V.decide("1.3.6", { minimum: "", recommended: "1.3.9", message: "old server" }).message === "old server", "a server before v2 (no enabled, only message): works as before");
  let L = V.linesFor("required", P, "1.3.9");
  ok(L.en === "new coach" && L.roman_ur === "naya coach", "the admin's two lines");
  L = V.linesFor("required", { minimum: "1.3.5" }, "1.3.9");
  ok(/too old/.test(L.en) && /1\.3\.9/.test(L.en) && /update karein/.test(L.roman_ur), "required, no admin lines: the built-in English (names the version) and Roman Urdu");
  L = V.linesFor("recommended", { message_en: "  ", message_roman_ur: "" }, "1.3.9");
  ok(L.en === V.DEFAULT_LINES.recommended.en && L.roman_ur === V.DEFAULT_LINES.recommended.roman_ur, "recommended, empty admin lines: the built-in ones");
  ok(V.linesFor("recommended", { message: "old line" }).en === "old line", "the old server's message is the English line");
  ok(V.linesFor("recommended", { message_en: "x".repeat(300) }).en.length === 200, "a long line is cut at 200");
  const now = Date.UTC(2027, 0, 1, 12);
  ok(V.laterActive(String(now - 60 * 1000), now) && V.laterActive(String(now - (V.LATER_MS - 1000)), now), "'later': hidden for 24 h");
  ok(!V.laterActive(String(now - V.LATER_MS - 1), now), "…back after 24 h");
  ok(!V.laterActive("1", now) && !V.laterActive(null, now) && !V.laterActive("abc", now), "an old saved \"1\" (before v2), nothing or junk: not hidden");
  ok(!V.laterActive(String(now + 3 * 60 * 60 * 1000), now), "a time in the future (the phone's clock moved): not hidden");
  ok(V.STORES.ios === "https://apps.apple.com/app/id6765877675" && V.STORES.android === "https://play.google.com/store/apps/details?id=com.aqkhan110.tdc", "the store links are fixed in the app");

  console.log("-- the gate on a phone");
  const { React, mount } = H.makeReact();
  const store = new Map();
  const AsyncStorage = { getItem: async (k) => (store.has(k) ? store.get(k) : null), setItem: async (k, v) => { store.set(k, v); } };
  const asked = [];
  let answer = P;
  global.fetch = async (url) => { asked.push(url); return { ok: true, json: async () => answer }; };
  let opens = [];
  const realNow = Date.now;
  let clock = now;
  Date.now = () => clock;
  const loadGate = (os, installed) => {
    const { rn } = H.makeRN({ Platform: { OS: os, select: (o) => o[os] ?? o.default } });
    return H.loader({
      react: { __esModule: true, default: React, ...React },
      "react-native": rn,
      "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 20, bottom: 10 }) },
      "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
      "expo-application": { nativeApplicationVersion: installed },
      "../utils/appVersion": { APP_VERSION: installed },
      "../config/server": { API_BASE: "https://server.test/api" },
      "./openStore": { openStore: async (...args) => { opens.push(args); } },
    })(path.join(H.SRC, "update", "UpdateGate.js")).default;
  };
  const show = async (os, installed) => { const m = mount(React.createElement(loadGate(os, installed))); await H.tick(30); return m; };

  let m = await show("ios", "1.3.4");
  ok(asked[asked.length - 1] === "https://server.test/api/app/version-policy?platform=ios", "an iPhone asks for the iPhone versions", asked[asked.length - 1]);
  const full = H.byLabel(m.tree, "update required");
  const t = H.textOf(full);
  ok(full && t.indexOf("new coach") >= 0 && t.indexOf("naya coach") > t.indexOf("new coach"), "the full screen: English line first, the Roman Urdu line under it", t);
  ok(/App Store · version 1\.3\.9/.test(t), "…says which store and version");
  H.byLabel(m.tree, "update now").props.onPress();
  ok(opens.length === 1 && opens[0].length === 0, "'update now' opens the store with the app's own links (nothing from the server)");
  m.unmount();

  m = await show("android", "1.3.6");
  ok(asked[asked.length - 1] === "https://server.test/api/app/version-policy?platform=android", "an Android phone asks for the Android versions");
  const banner = H.byLabel(m.tree, "update available");
  const bt = H.textOf(banner);
  ok(banner && /1\.3\.9/.test(bt) && bt.indexOf("new coach") >= 0 && bt.indexOf("naya coach") > bt.indexOf("new coach"), "the banner: the version, English then Roman Urdu", bt);
  await H.byLabel(m.tree, "later").props.onPress();
  await H.tick(10);
  ok(!H.byLabel(m.tree, "update available") && store.get(V.dismissKey("1.3.9")) === String(now), "'later' hides it and saves when");
  m.unmount();

  clock = now + 23 * 60 * 60 * 1000;
  m = await show("android", "1.3.6");
  ok(!H.byLabel(m.tree, "update available"), "23 h later: still hidden");
  m.unmount();
  clock = now + 25 * 60 * 60 * 1000;
  m = await show("android", "1.3.6");
  ok(!!H.byLabel(m.tree, "update available"), "25 h later: back");
  await H.byLabel(m.tree, "later").props.onPress(); await H.tick(10);
  m.unmount();
  answer = { ...P, recommended: "1.3.10" };
  m = await show("android", "1.3.6");
  ok(!!H.byLabel(m.tree, "update available") && /1\.3\.10/.test(H.textOf(m.tree)), "a newer recommended version right after 'later': shown at once");
  m.unmount();

  answer = { enabled: true, minimum: "", recommended: "1.3.9", message_en: "", message_roman_ur: "" };
  store.clear();
  m = await show("android", "1.3.6");
  const dt = H.textOf(H.byLabel(m.tree, "update available"));
  ok(dt.includes(V.DEFAULT_LINES.recommended.en) && dt.includes(V.DEFAULT_LINES.recommended.roman_ur), "empty admin lines: the built-in English and Roman Urdu", dt);
  m.unmount();

  answer = { ...P, enabled: false };
  m = await show("ios", "1.0.0");
  ok(m.tree === null, "switched off on the server: nothing, even far below the minimum");
  m.unmount();

  answer = { ...P, minimum: "1.3.7", recommended: "1.3.9" };
  store.set(V.dismissKey("1.3.9"), String(clock)); // 'later' on the banner doesn't hide the required screen
  m = await show("ios", "1.3.6");
  ok(!!H.byLabel(m.tree, "update required") && !H.byLabel(m.tree, "update available") && !H.byLabel(m.tree, "later"), "below the minimum: the full screen even after 'later' on the banner");
  m.unmount();

  answer = { ...P };
  m = await show("ios", "1.3.9");
  ok(m.tree === null, "up to date: nothing");
  m.unmount();

  Date.now = realNow;
  const src = H.read("app/src/update/UpdateGate.js");
  ok(!/policy\.stores|setStores/.test(src) && /openStore\(\)/.test(src), "the gate never passes the server's store links");
  done();
})();
