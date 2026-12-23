// fix/app-polish (audit A1, A2, A4, A5 + the INVALID_ID follow-up of server fix/api-hardening)
//   A1  Social notifications: a failed first load shows an error with "try again", not "all caught up"
//   A2  keyboard: AuthShell (SignupVerify, VerifyOTP) scrolls the field and button above the keyboard on iOS and
//       Android; the Settings delete dialog lifts above it; the Feed list takes taps / hides it on scroll
//   A4  "new chat" / "find people" open Social's Search tab when the chats screen is outside Social
//   A5  ChatInputBar: no conditional hook
//   ids an old / mistyped deep link says "This link isn't valid"; a 400 INVALID_ID is a 404 for every screen;
//       UserProfile, ListingDetail and MatchChat show a not-found screen
//   node tests/app/app-polish.test.js
const path = require("path");
const H = require("./harness");
const { ok, done } = H.counter();

const EMPTY = "/ui/EmptyState";
const esm = (d) => ({ __esModule: true, default: d });

(async () => {
  console.log("-- api/notFound");
  const NF = H.loader({})(path.join(H.SRC, "api", "notFound.js"));
  const bad = () => ({ message: "Request failed with status code 400", response: { status: 400, data: { success: false, code: "INVALID_ID", message: "id is not a valid id", error: "id is not a valid id" } } });
  ok(NF.isObjectId("a".repeat(24)) && NF.isObjectId("0123456789ABCDEF01234567") && !NF.isObjectId("abc") && !NF.isObjectId("") && !NF.isObjectId(undefined) && !NF.isObjectId("g".repeat(24)), "isObjectId: 24 hex only");
  const e = NF.asNotFound(bad());
  ok(e.response.status === 404 && e.response.data.code === "INVALID_ID" && e.response.data.message === "not found" && e.message === "Not found", "a 400 INVALID_ID becomes a 404 (code kept)");
  const other = { response: { status: 400, data: { message: "event is full" } } };
  ok(NF.asNotFound(other).response.status === 400 && other.response.data.message === "event is full", "any other 400 is untouched");
  ok(NF.isNotFound(bad()) && NF.isNotFound({ response: { status: 404 } }) && !NF.isNotFound({ response: { status: 500 } }) && !NF.isNotFound(new Error("offline")), "isNotFound: 404 or INVALID_ID");
  const handlers = [];
  const inst = { interceptors: { response: { use: (a, b) => handlers.push([a, b]) } } };
  NF.installInvalidIdAsNotFound(inst); NF.installInvalidIdAsNotFound(inst);
  ok(handlers.length === 1, "installed once per axios instance");
  const rejected = await handlers[0][1](bad()).catch((x) => x);
  ok(rejected.response.status === 404, "the interceptor passes the error on as a 404");
  const apiSrc = H.read("app/src/api/api.js");
  ok(/installInvalidIdAsNotFound\(axios\);/.test(apiSrc) && /installInvalidIdAsNotFound\(api\);/.test(apiSrc), "api.js: installed on direct axios calls and on the api instance");
  ok(/installInvalidIdAsNotFound\(api\);/.test(H.read("app/src/api/brandApi.js")), "brandApi.js: installed");

  console.log("-- deep links (App.js)");
  const app = H.read("App.js");
  ok(/const ID_LINKS = \{ post: 1, user: 1, chat: 1, listing: 1, match: 1, inquiry: 1, confession: 1 \};/.test(app), "the item links that need an id");
  ok(/if \(ID_LINKS\[parts\[0\]\] && !isObjectId\(parts\[1\]\)\) \{\s*Alert\.alert\(INVALID_LINK\.title, INVALID_LINK\.text\);\s*return;/.test(app), "a bad id: \"This link isn't valid\", no screen opened");
  ok(app.indexOf("ID_LINKS[parts[0]]") < app.indexOf('openTarget("PostDetailScreen"'), "checked before any screen opens");
  ok(NF.INVALID_LINK.title === "This link isn't valid", "the message");

  console.log("-- A1: notifications error state");
  {
    const { React, mount } = H.makeReact();
    const { rn } = H.makeRN();
    let fail = true;
    const gets = [];
    const axios = {
      get: async (url) => {
        gets.push(url);
        if (fail) throw Object.assign(new Error("Network Error"), { response: undefined });
        if (url.includes("/unread-count")) return { data: { unreadCount: 0 } };
        return { data: [] };
      },
      put: async () => ({}), delete: async () => ({}), post: async () => ({ data: {} }),
    };
    const load = H.loader({
      react: React, "react-native": rn, axios,
      "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
      "@react-navigation/native": { useFocusEffect: (cb) => React.useEffect(cb, [cb]) },
      "../../theme/tokens": { color: { paper: "#fff" } },
      "../../context/AuthContext": { AuthContext: { _default: { token: "tok", user: { _id: "me2" }, setUser() {} } } },
      "../../components/notifications/NotifUI": { N: { dark: "#111" }, timeAgo: () => "now", withSections: (l) => l, NotifHeader: "NotifHeader", NotifFilters: "NotifFilters", NotifSection: "NotifSection", NotifRow: "NotifRow", NotifRequestActions: "NotifRequestActions", NotifSkeleton: "NotifSkeleton", NotifEmpty: "NotifEmpty" },
      "../../utils/plainError": { plainError: (e2, d) => d },
      "../../config/server": { SERVER_ORIGIN: "https://srv" },
      "../../notifications/socialNotifications": { isSocial: () => true, listUrl: (b) => `${b}/notifications?x`, fetchSocialUnread: async (ax, b, c) => { const r = await ax.get(`${b}/notifications/unread-count`, c); return r.data.unreadCount; }, mergeFirstPage: (p, n) => n, PAGE: 30, cursorOf: () => null, readAllUrl: (b) => b, clearAllUrl: (b) => b, confessionIdOf: () => null },
      "../../ui/LoadingRing": esm("LoadingRing"),
      [EMPTY]: esm("EmptyState"),
    });
    const Screen = load(path.join(H.SRC, "screens", "Social", "NotificationScreen.js")).default;
    const m = mount(React.createElement(Screen, { navigation: { navigate() {}, canGoBack: () => true, goBack() {} } }));
    await H.tick(20); m.rerender();
    const err = H.find(m.tree, (n) => n.type === "EmptyState");
    ok(!!err && /couldn't load your notifications/.test(err.props.title) && err.props.actionLabel === "try again", "offline: an error with try again", err && err.props.title);
    ok(!H.find(m.tree, (n) => n.type === "FlatList"), "not the empty \"all caught up\" list");
    fail = false;
    const before = gets.length;
    err.props.onAction();
    await H.tick(20); m.rerender();
    ok(gets.length > before, "try again loads again");
    const list = H.find(m.tree, (n) => n.type === "FlatList");
    ok(!!list && !H.find(m.tree, (n) => n.type === "EmptyState"), "back online: the list (its own empty state when there is nothing)");
    m.unmount();
  }
  const ns = H.read("app/src/screens/Social/NotificationScreen.js");
  ok(/if \(err\.response\?\.status === 401\) save\(\[\]\);\s*else setLoadError\(true\);/.test(ns) && /loadError && notifications\.length === 0/.test(ns), "a failed refresh over a shown list keeps the list; a 401 is still a signed-out empty list");

  console.log("-- A2: keyboard");
  const shell = H.read("app/src/components/AuthShell.js");
  ok(/import \{ KeyboardAwareScrollView \} from 'react-native-keyboard-controller';/.test(shell) && /<KeyboardAwareScrollView[\s\S]*?bottomOffset=\{keyboardOffset\}/.test(shell) && !/<KeyboardAvoidingView/.test(shell), "AuthShell: keyboard-aware scroll on iOS and Android (no iOS-only avoiding view)");
  ok(/keyboardShouldPersistTaps="handled"/.test(shell), "AuthShell: taps on the button work with the keyboard open");
  for (const f of ["SignupVerifyScreen.js", "VerifyOTPScreen.js"]) ok(/<AuthShell[\s\S]{0,200}keyboardOffset=\{120\}/.test(H.read(`app/src/screens/${f}`)), `${f}: the code boxes and the verify button stay above the keyboard`);
  {
    const { React, mount } = H.makeReact();
    const { rn } = H.makeRN();
    const load = H.loader({
      react: React, "react-native": rn,
      "react-native-safe-area-context": { SafeAreaView: "SafeAreaView" },
      "@expo/vector-icons": { Ionicons: "Ionicons" },
      "react-native-keyboard-controller": { KeyboardAwareScrollView: "KeyboardAwareScrollView" },
      "../theme/tokens": { color: new Proxy({}, { get: () => "#000" }), font: new Proxy({}, { get: () => "f" }), MAX_FONT_SCALE: 1.3 },
      "../ui/LoadingRing": esm("LoadingRing"),
    });
    const { AuthShell } = load(path.join(H.SRC, "components", "AuthShell.js"));
    const m = mount(React.createElement(AuthShell, { title: "check your email", keyboardOffset: 120 }, React.createElement("TextInput", {})));
    const sv = H.find(m.tree, (n) => n.type === "KeyboardAwareScrollView");
    ok(!!sv && sv.props.bottomOffset === 120 && !!H.find(sv, (n) => n.type === "TextInput"), "renders: the input inside the keyboard-aware scroll, offset 120");
    m.unmount();
    const m2 = mount(React.createElement(AuthShell, { title: "x" }));
    ok(H.find(m2.tree, (n) => n.type === "KeyboardAwareScrollView").props.bottomOffset === 24, "other auth screens: the default offset");
    m2.unmount();
  }
  const settings = H.read("app/src/screens/SettingScreen.js");
  ok(/<KeyboardAvoidingView style=\{styles\.modalOverlay\} behavior=\{Platform\.OS === "ios" \? "padding" : undefined\}>[\s\S]*?placeholder='Type "delete my account"'[\s\S]*?<\/KeyboardAvoidingView>\s*<\/Modal>/.test(settings), "Settings: the delete dialog (its input and buttons) lifts above the keyboard");
  const feed = H.read("app/src/screens/Social/FeedScreen.js");
  ok(/data=\{posts\}[\s\S]{0,900}keyboardShouldPersistTaps="handled"\s*keyboardDismissMode="on-drag"/.test(feed), "Feed: a post tap works with the search keyboard open; a scroll hides it");

  console.log("-- A4: new chat from outside Social");
  {
    const src = H.read("app/src/screens/Social/MessageScreen.js");
    ok(/label="new chat" onPress=\{openPeopleSearch\}/.test(src) && /onAction=\{!search && filter === 'all' \? openPeopleSearch : undefined\}/.test(src) && !/navigate\('Search'\)\}/.test(src), "both buttons use openPeopleSearch");
    // the function itself, run against both navigators
    const body = src.match(/const openPeopleSearch = useCallback\(\(\) => \{([\s\S]*?)\}, \[navigation\]\);/)[1];
    const run = (routeNames) => { const navs = []; const navigation = { getState: () => ({ routeNames }), navigate: (...a) => navs.push(a) }; new Function("navigation", body)(navigation); return navs[0]; };
    const inside = run(["Feed", "Search", "Messages", "Profile"]);
    ok(inside[0] === "Search" && inside.length === 1, "inside Social: the Search tab");
    const outside = run(["HomeTabs", "MessagesScreen", "Social", "ChatDetailScreen"]);
    ok(outside[0] === "Social" && outside[1].screen === "Search", "outside Social (main stack): Social at its Search tab", JSON.stringify(outside));
  }

  console.log("-- A5: lint (conditional hook)");
  const bar = H.read("app/src/screens/Resume/coach/ChatInputBar.js");
  ok(/const useInsets = typeof useSafeAreaInsets === "function" \? useSafeAreaInsets : \(\) => \(\{ bottom: 0 \}\);/.test(bar) && /const insets = useInsets\(\);/.test(bar) && !/useSafeAreaInsets \? useSafeAreaInsets\(\)/.test(bar), "the hook is called on every render");

  console.log("-- not-found screens");
  {
    // ListingDetail: a 404 (an INVALID_ID turned by the interceptor) → "listing not found." with go back
    const { React, mount } = H.makeReact();
    const { rn } = H.makeRN();
    const navs = [];
    let mode = "notfound";
    const api = {
      getListingById: async () => { if (mode === "notfound") throw NF.asNotFound(bad()); if (mode === "down") throw { response: { status: 500, data: {} } }; return { _id: "l1", type: "paid", status: "open", ownerId: "me" }; },
      startInquiry: async () => ({}), getInquiryForListing: async () => null, getMyMatches: async () => ({ data: [] }),
    };
    const load = H.loader({
      react: React, "react-native": rn,
      "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
      "@react-navigation/native": { useFocusEffect: (cb) => React.useEffect(cb, [cb]) },
      "@expo/vector-icons": { Ionicons: "Ionicons" },
      "../../api/api": api,
      "../../context/AuthContext": { AuthContext: { _default: { user: { _id: "me" }, token: "t", isGuest: false } } },
      "../../guest/GuestGate": { useGuestGate: () => ({ requireAccount() {} }) },
      "../../utils/goToAuth": { goToAuth() {} },
      "../../hooks/useMyProfessionalProfile": esm(() => ({ profile: null })),
      [EMPTY]: esm("EmptyState"),
      "../../ui/LoadingRing": esm("LoadingRing"),
      "../../ui/RemoteImage": esm("RemoteImage"),
      "../../ui/ScreenHeader": { __esModule: true, default: "ScreenHeader", HeaderIconButton: "HeaderIconButton" },
      "../../theme/tokens": { color: new Proxy({}, { get: () => "#000" }), font: new Proxy({}, { get: () => "f" }), MAX_FONT_SCALE: 1.3 },
    }, { fallback: () => new Proxy({}, { get: (t, k) => (k === "__esModule" ? true : k === "default" ? "Stub" : "Stub") }) });
    let Screen = null;
    try { Screen = load(path.join(H.SRC, "screens", "skillshare", "ListingDetailScreen.js")).default; } catch (x) { console.log("   (load)", x.message); }
    if (Screen) {
      const navigation = { navigate: (...a) => navs.push(a), goBack: () => navs.push(["back"]), canGoBack: () => true, setOptions() {} };
      const m = mount(React.createElement(Screen, { navigation, route: { params: { listingId: "abc" } } }));
      await H.tick(30); m.rerender();
      const es = H.find(m.tree, (n) => n.type === "EmptyState");
      ok(!!es && es.props.title === "listing not found." && es.props.actionLabel === "go back", "ListingDetail: a bad / old id → listing not found, go back", es && es.props.title);
      ok(!/status code 400/.test(H.textOf(m.tree)), "no \"Request failed with status code 400\"");
      m.unmount();
    } else ok(false, "ListingDetail loads in the harness");
  }
  const ld = H.read("app/src/screens/skillshare/ListingDetailScreen.js");
  ok(/if \(isNotFound\(err\)\) setNotFound\(true\);\s*else setError\(plainError\(err, "couldn't load this listing\."\)\);/.test(ld), "ListingDetail: other errors keep the error screen with try again (plain words)");
  const up = H.read("app/src/screens/Social/UserProfile.js");
  ok(/\} else if \(!hasProfileRef\.current && isNotFound\(err\)\) \{\s*setNotFound\(true\);/.test(up) && /if \(notFound && !profileData\) \{[\s\S]{0,500}title="profile not found\."[\s\S]{0,200}actionLabel="go back"/.test(up), "UserProfile: not found → \"profile not found.\" with go back (no alert, no blank profile)");
  const mc = H.read("app/src/screens/skillshare/MatchChatScreen.js");
  ok(/if \(isNotFound\(err\)\) setNotFound\(true\);\s*else setError\(plainError\(err, 'failed to load match'\)\);/.test(mc) && /if \(notFound\) \{[\s\S]{0,400}title="chat not found\."[\s\S]{0,200}actionLabel="go back"/.test(mc), "MatchChat: not found → \"chat not found.\" with go back");

  done();
})().catch((e) => { console.error("CRASH", e); process.exit(1); });
