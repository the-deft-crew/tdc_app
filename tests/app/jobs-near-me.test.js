// Jobs screen: tabs + auto city + near me (feat/jobs-near-me).
//   node tests/app/jobs-near-me.test.js
// The location helper (services/jobsLocation.js) runs for real with a fake phone (expo-location) and fake storage;
// the Jobs screen (components/Career.js) and app.json are checked by their source.
const path = require("path");
const fs = require("fs");
const Module = require("module");
const APP = require("../paths").APP;
const SRC = path.join(APP, "app/src");
const reqApp = Module.createRequire(path.join(APP, "package.json"));
const babel = reqApp("@babel/core");
let failed = 0, passed = 0;
const ok = (c, l, x = "") => { c ? passed++ : failed++; console.log(`${c ? "ok  " : "FAIL"}  ${l}${!c && x ? "  → " + String(x).slice(0, 400) : ""}`); };
const read = (rel) => fs.readFileSync(path.join(APP, rel), "utf8");

function loader(mocks) {
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const { code } = babel.transformSync(fs.readFileSync(file, "utf8"), {
      filename: file, babelrc: false, configFile: false,
      plugins: [reqApp.resolve("@babel/plugin-transform-modules-commonjs")],
    });
    const m = new Module(file); m.filename = file;
    m.require = (id) => (id in mocks ? mocks[id] : id.startsWith(".") ? load(require.resolve(path.resolve(path.dirname(file), id).replace(/(\.js)?$/, ".js"))) : reqApp(id));
    cache.set(file, m); m._compile(code, file);
    return m.exports;
  };
  return load;
}

(async () => {
  // ── the fake phone ──
  const store = {};
  const phone = { status: "undetermined", afterAsk: "granted", last: null, current: null, address: null, asked: 0, reverse: [] };
  const Location = {
    Accuracy: { Balanced: 3 },
    getForegroundPermissionsAsync: async () => ({ status: phone.status }),
    requestForegroundPermissionsAsync: async () => { phone.asked++; phone.status = phone.afterAsk; return { status: phone.status }; },
    getLastKnownPositionAsync: async () => phone.last,
    getCurrentPositionAsync: async () => { if (!phone.current) throw new Error("no fix"); return phone.current; },
    reverseGeocodeAsync: async (p) => { phone.reverse.push(p); return phone.address ? [phone.address] : []; },
  };
  const AsyncStorage = { getItem: async (k) => (k in store ? store[k] : null), setItem: async (k, v) => { store[k] = String(v); } };
  const L = loader({ "expo-location": Location, "@react-native-async-storage/async-storage": AsyncStorage })(path.join(SRC, "services/jobsLocation.js"));

  // pure parts
  ok(L.NEAR_KM === 40 && L.REASON === "to show jobs and deals near you", "40 km, and the plain reason");
  ok(L.distanceLabel({ distanceKm: 6.2, distanceApprox: false }) === "6 km" && L.distanceLabel({ distanceKm: 0.4, distanceApprox: false }) === "<1 km", "a real point → \"6 km\", \"<1 km\"");
  ok(L.distanceLabel({ distanceKm: 3, distanceApprox: true, nearCity: "karachi" }) === "~in Karachi", "only the job's city known → \"~in Karachi\" (never a km number)");
  ok(L.distanceLabel({ title: "no near me" }) === "", "no distance (not near me) → nothing");
  ok(L.nearestCity({ lat: 24.9, lng: 67.1 }) === "karachi" && L.nearestCity({ lat: 33.7, lng: 73.06 }) === "islamabad" && L.nearestCity({ lat: 28.0, lng: 64.0 }) === "", "nearest city within 60 km (Karachi, Islamabad), else none");
  ok(L.cityFromAddress({ isoCountryCode: "PK", city: "Islamabad Capital Territory" }) === "islamabad" && L.cityFromAddress({ isoCountryCode: "PK", city: "", subregion: "Karachi Division" }) === "karachi", "the phone's address → the city slug");
  ok(L.cityFromAddress({ isoCountryCode: "AE", city: "Karachi" }) === "", "outside Pakistan → no city");

  // permission: nothing is asked by reading the status; asked only by askPermission (a tap)
  ok(await L.permissionStatus() === "undetermined" && phone.asked === 0, "reading the permission never asks");
  ok(await L.askPermission() === "granted" && phone.asked === 1, "askPermission asks once");

  // position: rounded to 2 decimals (~1 km) before anything sees it; a fuzzy one (> 2 km) is never used
  phone.last = { coords: { latitude: 24.861234, longitude: 67.004567, accuracy: 30 }, timestamp: Date.now() };
  phone.address = { isoCountryCode: "PK", city: "Karachi" };
  const place = await L.phonePlace();
  ok(place.pos.lat === 24.86 && place.pos.lng === 67 && place.city === "karachi", "phone place: rounded to ~1 km, city Karachi", JSON.stringify(place));
  ok(phone.reverse[0].latitude === 24.86, "even the phone's own address lookup gets the rounded position");
  phone.last = { coords: { latitude: 24.86, longitude: 67.0, accuracy: 5000 }, timestamp: Date.now() };
  phone.current = { coords: { latitude: 24.86, longitude: 67.0, accuracy: 4000 } };
  ok(await L.readPosition() === null, "accuracy worse than 2 km → no position");
  phone.last = null; phone.current = null;
  ok(await L.readPosition() === null, "no fix → null, never an error");
  phone.address = null;
  phone.last = { coords: { latitude: 33.69, longitude: 73.05, accuracy: 50 }, timestamp: Date.now() };
  ok((await L.phonePlace()).city === "islamabad", "no address from the phone → the nearest of the 20 cities");

  // remembered: only the choice; never a position
  ok(await L.loadChoice() === null, "never chosen → null (auto: phone city → profile city → all cities)");
  await L.saveChoice("lahore"); ok(await L.loadChoice() === "lahore", "a city choice is remembered");
  await L.saveChoice(""); ok(await L.loadChoice() === "", "all cities is remembered");
  await L.saveChoice(L.NEAR); ok(await L.loadChoice() === "near", "near me is remembered");
  store["tdc.jobs.place.v1"] = "<script>"; ok(await L.loadChoice() === null, "a broken stored value is ignored");
  await L.markAsked(); ok(await L.wasAsked() === true, "the first-open card is shown once");
  const stored = JSON.stringify(store);
  ok(!/24\.86|67\.0|33\.69|73\.05|lat|lng/.test(stored), "nothing about the position is stored on the phone", stored);

  // ── the Jobs screen (source) ──
  const c = read("app/src/components/Career.js");
  ok(/\["all", "all jobs", counts\?\.all\], \["easy", "easy apply", counts\?\.easyApply\]/.test(c) && /accessibilityRole="tab"/.test(c), "tabs: all jobs | easy apply, each with its count");
  ok(/typeof n === "number" \? ` \(\$\{n\}\)` : ""/.test(c), "a count shows only when the server sent it (an older server: plain tab names)");
  ok(/queryString \+= `&counts=1`/.test(c) && /if \(filters\.isTdc\) queryString \+= `&isExternal=false&easyApply=1`/.test(c), "asks for counts; easy apply also sends isExternal=false (works on an older server)");
  ok(/const requestUrl = `\$\{API_URL\}\/public\/all\?\$\{queryString\}`/.test(c) && !/public\/tdc/.test(c), "both tabs read /public/all");
  ok(/if \(nearKey\) queryString \+= `&near=\$\{nearKey\}`;[^\n]*\s*else if \(city\) queryString \+= `&city=/.test(c), "near me sends the rounded position instead of a city");
  ok(/if \(remote\) queryString \+= `&remote=1`/.test(c) && /accessibilityLabel="remote jobs"/.test(c), "the remote chip adds remote=1 (off by default: not mixed into near me)");
  ok(/useState\(false\); \/\/ first open|const \[remote, setRemote\] = useState\(false\)/.test(c), "remote chip starts off");
  ok(/const city = choice === NEAR \? \(nearOn \? "" : profileCity\) : choice == null \? autoCity : supportedCity\(choice\)/.test(c)
    && /const autoCity = supportedCity\(phone\.city\) \|\| supportedCity\(deviceCity\) \|\| profileCity/.test(c), "the place: remembered choice, else phone city → profile city → all cities; near me without a position → the profile city");
  ok(/saveChoice\(value\)/.test(c) && /loadChoice\(\)/.test(c) && !/setManualCity/.test(c), "the choice is remembered (no more per-visit manual city)");
  ok(/if \(!ready\) return undefined;/.test(c), "the first list waits for the remembered place (one load, not two)");
  ok(/Location is off: showing/.test(c) && /turn on location/.test(c), "denied: says what it shows instead, with a turn-on-location link");
  ok(/Linking\.openSettings\(\)/.test(c) && /if \(before === "denied"\)/.test(c), "refused before: the link opens the phone's settings");
  ok(/Use your location \{REASON\}\?/.test(c) && /\{askCard && !showCities &&/.test(c) && /else if \(status === "undetermined" && !asked\) setAskCard\(true\)/.test(c), "first open: a card with the reason, never a blocking prompt; only when never asked");
  ok((c.match(/askPermission\(\)/g) || []).length === 1 && /const turnOnLocation = async/.test(c), "the permission is asked only from a tap (allow / near me / turn on location)");
  ok(/value: NEAR, label: `near me \(\$\{NEAR_KM\} km\)`/.test(c), "\"near me (40 km)\" in the place picker");
  ok(/distanceLabel\(item\)/.test(c) && /within \$\{NEAR_KM\} km, nearest first/.test(c), "cards show the distance; the list says nearest first");
  ok(/"apply on company site"/.test(c), "company-site jobs: \"apply on company site\"");
  ok(!/console\.(log|warn|error)\([^)]*(phone\.pos|nearKey|pos\.lat)/.test(c) && !/AsyncStorage\.setItem\([^)]*pos/.test(c), "the position is never logged or stored by the screen");

  // ── iOS text (native: next build) ──
  const appJson = read("app.json");
  ok((appJson.match(/tdc uses your location to show deals and jobs near you\./g) || []).length === 2 && !/show deals near you\./.test(appJson), "iOS location text: \"…deals and jobs near you.\" (Info.plist and the expo-location plugin)");

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log("CRASH", e?.stack || e); process.exit(1); });
