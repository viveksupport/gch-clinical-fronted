// loginapi.js
// Login. Backend: APIs/routers/auth.py
//   POST /login   body: { "user_name": "...", "password": "..." }
//   returns: { status: true,  message: "Login successful", data: { user_name, first_name, last_name, role_ids, roles, features, access_token, expires_in } }

import { postwithbody } from "./client";

export function login(user_name, password) {
  return postwithbody("/login", {
    user_name: user_name.trim(),   // no spaces before or after the user name
    password: password,            // the password is sent exactly as typed
  });
}

// POST /logout (sends the token): ends this login on the server, so the token stops working at once.
// Never fails: signing out in the browser must work even if the API cannot be reached.
export async function logout() {
  try {
    await postwithbody("/logout", {});
  } catch {
    // the token is forgotten in the browser anyway
  }
}
