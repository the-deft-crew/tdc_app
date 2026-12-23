// app/src/api/notFound.js — fix/app-polish
// The server answers a malformed id (an old or mistyped deep link, e.g. /post/abc) with
// 400 { code: "INVALID_ID" } (server fix/api-hardening). For the app that is the same as "this doesn't exist":
//   installInvalidIdAsNotFound(instance)  an axios response interceptor that turns that 400 into a 404, so every
//                                         screen's existing "not found" path runs (not "Request failed with status 400")
//   isNotFound(err)                       a 404, or an INVALID_ID 400 that hasn't been turned yet
//   isObjectId(v) / INVALID_LINK          the deep-link check (App.js) and its message
export const INVALID_LINK = { title: "This link isn't valid", text: "It may be old or mistyped. Ask for a new link." };
export const NOT_FOUND_MESSAGE = "not found";

export const isObjectId = (v) => /^[0-9a-fA-F]{24}$/.test(String(v ?? ""));

const isInvalidId = (err) => err?.response?.status === 400 && err.response.data?.code === "INVALID_ID";

export const isNotFound = (err) => err?.response?.status === 404 || isInvalidId(err);

/** an INVALID_ID 400 → a 404 (in place; the code stays INVALID_ID) */
export function asNotFound(err) {
  if (!isInvalidId(err)) return err;
  err.response.status = 404;
  const data = err.response.data;
  if (data && typeof data === "object") {
    data.message = NOT_FOUND_MESSAGE;
    if (typeof data.error === "string") data.error = NOT_FOUND_MESSAGE;
  }
  err.message = "Not found";
  return err;
}

const installed = new WeakSet();
export function installInvalidIdAsNotFound(instance) {
  if (!instance?.interceptors?.response || installed.has(instance)) return;
  installed.add(instance);
  instance.interceptors.response.use((r) => r, (err) => Promise.reject(asNotFound(err)));
}
