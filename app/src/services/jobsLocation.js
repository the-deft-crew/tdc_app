// app/src/services/jobsLocation.js — where the student is, for the Jobs screen (feat/jobs-near-me).
// Privacy:
//   - the position is read on the phone and rounded here to 2 decimals (about 1 km) before anything else sees it
//   - it is kept in memory only (never AsyncStorage, never a log) and sent only as the jobs list's "near" query;
//     the server rounds it again and never stores or logs it
//   - the city is worked out on the phone (the phone's own reverse geocoding, else the nearest of the 20 cities)
//   - what is remembered on the phone is the student's choice: a city, all cities ("") or near me ("near")
// Permission: asked only when the student taps "near me" or "allow" on the Jobs screen's first-open card, with
// a plain reason (REASON). Denied → nothing blocks: the screen uses the profile city and offers "turn on location".
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";

export const NEAR = "near";
export const NEAR_KM = 40;
export const REASON = "to show jobs and deals near you";
const CHOICE_KEY = "tdc.jobs.place.v1";
const ASKED_KEY = "tdc.jobs.locationAsked.v1";
const CACHED_MAX_AGE_MS = 10 * 60 * 1000;
const MAX_ACCURACY_M = 2000; // a position less accurate than 2 km is never used
const POSITION_TIMEOUT_MS = 12000;

// the 20 cities' centres (same table as the server's services/jobs/jobGeo.js)
export const CITY_CENTRES = {
  karachi: [24.8607, 67.0011], lahore: [31.5204, 74.3587], islamabad: [33.6844, 73.0479], rawalpindi: [33.5651, 73.0169],
  faisalabad: [31.4504, 73.135], multan: [30.1575, 71.5249], peshawar: [34.0151, 71.5249], quetta: [30.1798, 66.975],
  sialkot: [32.4945, 74.5229], gujranwala: [32.1877, 74.1945], hyderabad: [25.396, 68.3578], abbottabad: [34.1688, 73.2215],
  sargodha: [32.074, 72.6861], bahawalpur: [29.3544, 71.6911], sukkur: [27.7052, 68.8574], larkana: [27.557, 68.2264],
  gujrat: [32.5731, 74.0789], sheikhupura: [31.7167, 73.985], jhelum: [32.9425, 73.7257], sahiwal: [30.6682, 73.1114],
};

export const round2 = (n) => Math.round(n * 100) / 100;
const rad = (d) => (d * Math.PI) / 180;
export function distanceKm(a, b) {
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** the nearest of the 20 cities within maxKm of a point, else "" */
export function nearestCity(pos, maxKm = 60) {
  let best = "";
  let bestKm = Infinity;
  for (const [slug, centre] of Object.entries(CITY_CENTRES)) {
    const km = distanceKm([pos.lat, pos.lng], centre);
    if (km < bestKm) { best = slug; bestKm = km; }
  }
  return bestKm <= maxKm ? best : "";
}

/** the phone's address → one of the supported city slugs, else "" (outside Pakistan: "") */
export function cityFromAddress(address, supported = Object.keys(CITY_CENTRES)) {
  if (!address || (address.isoCountryCode && address.isoCountryCode !== "PK")) return "";
  const norm = (s) => String(s || "").toLowerCase().replace(/\b(city|district|division|cantonment|cantt|capital territory)\b/g, "").replace(/[^a-z]+/g, " ").trim();
  for (const name of [address.city, address.subregion, address.district, address.region]) {
    const n = norm(name);
    const hit = supported.find((slug) => n === slug || n.split(" ").includes(slug));
    if (hit) return hit;
  }
  return "";
}

/** "6 km", "<1 km", or "~in Karachi" (the job's point is only its city) */
export function distanceLabel(job) {
  if (!job || job.distanceKm == null) return "";
  const city = String(job.nearCity || job.citySlug || "");
  if (job.distanceApprox) return city ? `~in ${city[0].toUpperCase()}${city.slice(1)}` : "";
  return job.distanceKm < 1 ? "<1 km" : `${Math.round(job.distanceKm)} km`;
}

export async function permissionStatus() {
  try { return (await Location.getForegroundPermissionsAsync())?.status || "undetermined"; } catch { return "denied"; }
}
export async function askPermission() {
  try { return (await Location.requestForegroundPermissionsAsync())?.status || "denied"; } catch { return "denied"; }
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
const usable = (pos, maxAgeMs) => {
  if (!pos?.coords) return null;
  const { latitude, longitude, accuracy } = pos.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (typeof accuracy === "number" && accuracy > MAX_ACCURACY_M) return null;
  if (maxAgeMs && typeof pos.timestamp === "number" && Date.now() - pos.timestamp > maxAgeMs) return null;
  return { lat: round2(latitude), lng: round2(longitude) };
};

/** the phone's position, rounded to ~1 km, or null (permission must already be granted) */
export async function readPosition() {
  try {
    const cached = usable(await Location.getLastKnownPositionAsync({ maxAge: CACHED_MAX_AGE_MS, requiredAccuracy: MAX_ACCURACY_M }), CACHED_MAX_AGE_MS);
    if (cached) return cached;
  } catch { /* fall through to a fresh position */ }
  try {
    return usable(await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), POSITION_TIMEOUT_MS));
  } catch {
    return null;
  }
}

/** { pos, city }: where the phone is and its city (one of supported, else the nearest within 60 km, else "") */
export async function phonePlace(supported) {
  const pos = await readPosition();
  if (!pos) return { pos: null, city: "" };
  let city = "";
  try {
    const [address] = await Location.reverseGeocodeAsync({ latitude: pos.lat, longitude: pos.lng });
    if (address?.isoCountryCode && address.isoCountryCode !== "PK") return { pos, city: "" };
    city = cityFromAddress(address, supported);
  } catch { /* the centres below */ }
  if (!city) city = nearestCity(pos);
  return { pos, city: supported && !supported.includes(city) ? "" : city };
}

/** the remembered choice: a city slug, "" (all cities), NEAR, or null (never chosen) */
export async function loadChoice() {
  try {
    const v = await AsyncStorage.getItem(CHOICE_KEY);
    return v == null ? null : v === NEAR || v === "" || /^[a-z]{2,30}$/.test(v) ? v : null;
  } catch { return null; }
}
export async function saveChoice(value) {
  try { await AsyncStorage.setItem(CHOICE_KEY, String(value ?? "")); } catch { /* not remembered: fine */ }
}
export async function wasAsked() {
  try { return (await AsyncStorage.getItem(ASKED_KEY)) === "1"; } catch { return true; }
}
export async function markAsked() {
  try { await AsyncStorage.setItem(ASKED_KEY, "1"); } catch { /* nothing to do */ }
}
