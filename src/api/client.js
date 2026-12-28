// client.js
// The one place that knows the API's address and how to talk to it.
// Every other file in src/api uses get() or postwithbody() from here, so the address, the headers
// and the error handling are set once (and a login token can be added here later, for every call).
//
// The API address: set VITE_API_URL in a .env file next to package.json to change it
// (for example VITE_API_URL=http://192.168.8.130:8080); otherwise http://localhost:8080 is used.

import { clearSession, getToken } from "../utils/session";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

// The headers for every call: JSON, plus the login token when there is one
//   Authorization: Bearer <access_token>   (the API decides from it who the user is)
function headers() {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// 401 = the login is no longer valid (expired, logged out, or a newer login elsewhere):
// forget it and go back to the sign-in page. The full page load also empties the API cache.
function signedOut() {
  clearSession();
  if (window.location.pathname !== "/") window.location.replace("/");
}

// Turns a failed reply into an Error with a clear message, using the API's own explanation when there is one.
//   FastAPI sends { "detail": "start_date must be on or before end_date" } (400) or a list of field problems (422).
async function errorFrom(response) {
  let detail = "";
  try {
    const body = await response.json();
    detail = typeof body?.detail === "string" ? body.detail
      : Array.isArray(body?.detail) ? body.detail.map((item) => item.msg).filter(Boolean).join("; ")
      : "";
  } catch {
    // the reply was not JSON: keep just the status code
  }
  return new Error(`Server replied ${response.status}${detail ? ": " + detail : ""}`);
}

// Sends a POST request with a JSON body, and returns the reply as a JavaScript object.
//   path = the part after the address, for example "/facebook_page_data"
//   body = the data to send, as a JavaScript object
export async function postwithbody(path, body) {
  const response = await fetch(BASE_URL + path, {
    method: "POST",
    headers: headers(),   // JSON, plus the login token
    body: JSON.stringify(body),                         // turns the object into JSON text
  });
  if (response.status === 401) signedOut();             // login expired or ended
  if (!response.ok) throw await errorFrom(response);    // for example 400, 404, 422 or 500
  return response.json();
}

// Sends a GET request (no body), and returns the reply as a JavaScript object.
export async function get(path) {
  const response = await fetch(BASE_URL + path, {
    method: "GET",
    headers: headers(),
  });
  if (response.status === 401) signedOut();             // login expired or ended
  if (!response.ok) throw await errorFrom(response);
  return response.json();
}

// Sends a POST in the background and ignores the reply: used by click tracking (utils/tracker.js).
// keepalive lets it finish even while the tab is closing. It never signs the user out and never throws,
// so tracking can never break a page.
// While developing (npm run dev) a failed send is shown in the browser console; staff never see it.
export function sendInBackground(path, body) {
  if (!getToken()) return;                              // not logged in: nothing to send
  fetch(BASE_URL + path, {
    method: "POST",
    keepalive: true,
    headers: headers(),                                 // JSON, plus the login token
    body: JSON.stringify(body),
  })
    .then(async (response) => {
      if (!response.ok && import.meta.env.DEV) console.warn(`${path} failed:`, (await errorFrom(response)).message);
    })
    .catch((error) => {
      if (import.meta.env.DEV) console.warn(`${path} failed:`, error.message);
    });
}
