// loginapi.js
// Login. Backend: api/core/routers/auth.py
//   POST /login   body: { "user_name": "...", "password": "..." }
//     OTP off: { status: true, message: "Login successful", data: { user_name, first_name, last_name, role_ids, roles, features, access_token, expires_in } }
//     OTP on:  { status: true, message: "We sent a sign-in code to vi*****@...", data: { otp_required: true, otp_token, email, expires_in, resend_after } }
//   POST /login/verify_otp   body: { "otp_token": "...", "code": "048213" }   -> the same reply as an OTP-off login
//   POST /login/resend_otp   body: { "otp_token": "..." }                     -> a new code step (data like the OTP-on reply)
//   A wrong password or code: { status: false, message: "...", data: null }

import { postwithbody } from "./client";

export function login(user_name, password) {
  return postwithbody("/login", {
    user_name: user_name.trim(),   // no spaces before or after the user name
    password: password,            // the password is sent exactly as typed
  });
}

// The 6-digit code from the email, with the otp_token from login()
export function verifyOtp(otp_token, code) {
  return postwithbody("/login/verify_otp", { otp_token, code });
}

// A new code for the same sign-in (the API allows one a minute)
export function resendOtp(otp_token) {
  return postwithbody("/login/resend_otp", { otp_token });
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
