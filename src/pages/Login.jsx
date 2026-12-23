// Login.jsx
// The sign-in page, in two steps when the API asks for an emailed code (OTP_ENABLED=true on the backend).
//
// HOW IT WORKS
//   1. Already logged in? Go straight to the dashboard.
//   2. Step "password": the user types a user name and password; validationLogin() checks them before sending.
//      login() calls POST /login. The reply is either:
//        - the logged-in user with an access token (OTP off): saveSession() and go to the page, as before
//        - a code step { otp_required, otp_token, email, expires_in, resend_after } (OTP on): show step "code"
//   3. Step "code": six boxes, one digit each (typing moves on, Backspace moves back, a pasted code fills them all).
//      When the 6th digit is in, the code is checked straight away: verifyOtp() calls POST /login/verify_otp,
//      whose reply is the logged-in user with the access token -> saveSession() and go to the page.
//      A countdown shows how long the code works; "Resend" (after a short wait) asks for a new code;
//      "Back" (top-left of the card) returns to step 1.
//   4. On failure, the API's message is shown ("Incorrect code. 3 attempts left."), or a connection message.
//      When the API says the sign-in is over (expired / too many tries), the page goes back to the password step.

import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, Eye, EyeOff, MailCheck, RotateCw } from "lucide-react";
import logo from "../assets/goldcare-logo.svg";
import "../css/Login.css";
import { validationLogin } from "../utils/validation";
import { login, resendOtp, verifyOtp } from "../api/loginapi";
import { getSession, saveSession } from "../utils/session";

const CODE_LENGTH = 6;

// The API's messages that mean "this sign-in is over, start again" (api/core/services/otp_service.py)
const START_AGAIN = ["expired", "sign in again"];
const mustStartAgain = (message) => START_AGAIN.some((words) => (message || "").toLowerCase().includes(words));

// A thrown error (no reply, or 4xx / 5xx) -> the message to show
function connectionMessage(err, whatFailed) {
  return err.message.includes("Server replied")
    ? `${whatFailed} failed. Please try again.`
    : "Cannot reach the server. Check the API is running.";
}

// 299 -> "4:59"
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// ---------- The six code boxes ----------
// value = the digits typed so far ("0482"), always without gaps. onComplete(code) runs when the 6th digit is in.
function CodeBoxes({ value, onChange, onComplete, disabled, invalid }) {
  const boxes = useRef([]);
  // The newest code, updated at once on every key (fast typing can be quicker than React's next render,
  // so reading `value` alone could miss the digit typed a moment ago)
  const latest = useRef(value);
  latest.current = value;
  const digits = Array.from({ length: CODE_LENGTH }, (_, index) => value[index] || "");
  const focusBox = (index) => boxes.current[Math.max(0, Math.min(CODE_LENGTH - 1, index))]?.focus();

  // Change the code: remember it at once, then tell the page
  const setCode = (code) => {
    latest.current = code;
    onChange(code);
  };

  // An empty code (start, wrong code, new code): put the cursor in the first box
  useEffect(() => {
    if (!value && !disabled) focusBox(0);
  }, [value, disabled]);

  // Typed or pasted digits, starting at this box (or the first empty one, so there are never gaps)
  function fillFrom(index, text) {
    const clean = text.replace(/\D/g, "");
    if (!clean) return;
    const current = latest.current;
    const next = Array.from({ length: CODE_LENGTH }, (_, i) => current[i] || "");
    let at = Math.min(index, current.length);
    for (const digit of clean) {
      if (at >= CODE_LENGTH) break;
      next[at] = digit;
      at += 1;
    }
    const code = next.join("");
    setCode(code);
    focusBox(at);
    if (code.length === CODE_LENGTH) onComplete(code);
  }

  function onKeyDown(event, index) {
    const current = latest.current;
    if (event.key === "Backspace") {
      event.preventDefault();
      if (current[index]) setCode(current.slice(0, index) + current.slice(index + 1));      // clear this box
      else if (index > 0) {                                                                  // empty: clear the one before
        setCode(current.slice(0, index - 1) + current.slice(index));
        focusBox(index - 1);
      }
    } else if (event.key === "ArrowLeft") { event.preventDefault(); focusBox(index - 1); }
    else if (event.key === "ArrowRight") { event.preventDefault(); focusBox(index + 1); }
  }

  return (
    <div className={`gc-otp${invalid ? " gc-otp--invalid" : ""}`} role="group" aria-label="6-digit sign-in code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => { boxes.current[index] = element; }}
          className={`gc-otp__box${digit ? " gc-otp__box--filled" : ""}`}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={CODE_LENGTH}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${index + 1}`}
          onFocus={(event) => {
            const typed = latest.current.length;
            if (index > typed) focusBox(typed);                 // no gaps: jump back to the first empty box
            else event.target.select();
          }}
          onChange={(event) => {
            const old = latest.current[index] || "";
            fillFrom(index, old ? event.target.value.replace(old, "") : event.target.value);
          }}
          onKeyDown={(event) => onKeyDown(event, index)}
          onPaste={(event) => { event.preventDefault(); fillFrom(0, event.clipboardData.getData("text")); }}
        />
      ))}
    </div>
  );
}

export default function Login() {
  // ---- step "password" ----
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");

  // ---- step "code" ----
  const [step, setStep] = useState("password");   // "password" | "code"
  const [otpToken, setOtpToken] = useState("");    // from POST /login, sent back with the code
  const [maskedEmail, setMaskedEmail] = useState("");
  const [code, setCode] = useState("");
  const [resendIn, setResendIn] = useState(0);     // seconds until "Resend" can be pressed
  const [expiresIn, setExpiresIn] = useState(0);   // seconds the code still works

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");            // a friendly note, e.g. "We sent a new code"
  const [loading, setLoading] = useState(false);   // true while waiting for the API (stops double clicks)
  const navigate = useNavigate();
  const location = useLocation();

  // The page the user tried to open before being sent here (Layout.jsx passes it), otherwise the dashboard
  const nextPage = location.state?.from || "/dashboard";

  // One clock for the code step: both countdowns go down by one every second
  useEffect(() => {
    if (step !== "code") return undefined;
    const timer = setInterval(() => {
      setResendIn((seconds) => (seconds > 0 ? seconds - 1 : 0));
      setExpiresIn((seconds) => (seconds > 0 ? seconds - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  // 1. Already logged in: no need to sign in again
  if (getSession()) return <Navigate to={nextPage} replace />;

  const expired = step === "code" && expiresIn === 0;

  // Logged in (from either step): remember the user for this tab and open the page
  function finishLogin(user) {
    saveSession(user);
    setPassword("");
    setCode("");
    navigate(nextPage, { replace: true });   // replace: the Back button won't return to the login page
  }

  // Back to step 1 (a different account, or the sign-in expired)
  function backToPassword(message = "") {
    setStep("password");
    setOtpToken("");
    setCode("");
    setInfo("");
    setPassword("");
    setError(message);
  }

  // The code step's details from the API (after login or resend)
  function showCodeStep(data) {
    setOtpToken(data.otp_token);
    setMaskedEmail(data.email);
    setResendIn(data.resend_after || 60);
    setExpiresIn(data.expires_in || 300);
    setCode("");
  }

  // ---- 2. Step "password" ----
  async function handlePassword(event) {
    event.preventDefault();   // stops the browser reloading the page
    if (loading) return;

    const message = validationLogin(userName, password);
    if (message) {
      setError(message);
      return;
    }

    setError("");
    setLoading(true);
    try {
      const reply = await login(userName, password);
      const data = reply?.data;

      if (reply?.status && data?.otp_required) {         // OTP on: the code was emailed
        showCodeStep(data);
        setInfo("");
        setStep("code");
        setPassword("");                                  // not needed any more
        return;
      }
      if (reply?.status && data?.user_name) {            // OTP off: logged in straight away
        finishLogin(data);
        return;
      }
      setError(reply?.message || "Invalid username or password");
    } catch (err) {
      setError(connectionMessage(err, "Sign in"));
    } finally {
      setLoading(false);
    }
  }

  // ---- 3. Step "code" ----
  async function checkCode(fullCode) {
    if (loading || expired || fullCode.length !== CODE_LENGTH) return;

    setError("");
    setInfo("");
    setLoading(true);
    try {
      const reply = await verifyOtp(otpToken, fullCode);
      if (reply?.status && reply.data?.user_name) {
        finishLogin(reply.data);
        return;
      }
      const message = reply?.message || "Incorrect code";
      if (mustStartAgain(message)) backToPassword(message);   // expired or too many tries: sign in again
      else {
        setError(message);                                   // "Incorrect code. 3 attempts left."
        setCode("");
      }
    } catch (err) {
      setError(connectionMessage(err, "Checking the code"));
    } finally {
      setLoading(false);
    }
  }

  function handleCode(event) {
    event.preventDefault();
    if (expired) backToPassword();
    else checkCode(code);
  }

  async function handleResend() {
    if (loading || resendIn > 0) return;
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const reply = await resendOtp(otpToken);
      if (reply?.status && reply.data) {
        showCodeStep(reply.data);
        setInfo(`A new code is on its way to ${reply.data.email}.`);
        return;
      }
      const message = reply?.message || "Could not send a new code";
      if (mustStartAgain(message)) backToPassword(message);
      else setError(message);
    } catch (err) {
      setError(connectionMessage(err, "Sending a new code"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="gc-login">
      <div className="gc-login__card">
        <img className="gc-login__logo" src={logo} alt="Gold Care Homes" />

        {step === "password" ? (
          <>
            <h1 className="gc-login__title">Sign in</h1>
            <p className="gc-login__hint">Use your work credentials to open the dashboard.</p>

            <form className="gc-login__form" onSubmit={handlePassword} noValidate>
              <label className="gc-login__label" htmlFor="user_name">User name</label>
              <input
                className="gc-login__input"
                id="user_name"
                type="text"
                autoComplete="username"
                autoFocus
                maxLength={50}
                value={userName}
                onChange={(event) => { setUserName(event.target.value); setError(""); }}
                placeholder="Your user name"
                disabled={loading}
              />

              <label className="gc-login__label" htmlFor="password">Password</label>
              <div className="gc-login__password">
                <input
                  className="gc-login__input"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  maxLength={128}
                  value={password}
                  onChange={(event) => { setPassword(event.target.value); setError(""); }}
                  placeholder="••••••••"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="gc-login__eye"
                  onClick={() => setShowPassword((shown) => !shown)}
                  disabled={loading}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
                </button>
              </div>

              {error && <p className="gc-login__error" role="alert">{error}</p>}

              <button type="submit" className="gc-login__button" disabled={loading}>
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </>
        ) : (
          <>
            {/* back to the password step, in the card's top-left corner */}
            <button type="button" className="gc-otp__back" onClick={() => backToPassword()} disabled={loading}>
              <ArrowLeft size={14} strokeWidth={2.25} aria-hidden="true" />
              Back
            </button>
            <span className="gc-otp__icon" aria-hidden="true"><MailCheck size={22} strokeWidth={2} /></span>
            <h1 className="gc-login__title">Check your email</h1>
            <p className="gc-login__hint">Enter the 6-digit code we sent to</p>
            <p className="gc-otp__email">{maskedEmail}</p>

            <form className="gc-login__form gc-otp__form" onSubmit={handleCode} noValidate>
              <CodeBoxes
                value={code}
                onChange={(next) => { setCode(next); setError(""); }}
                onComplete={checkCode}
                disabled={loading || expired}
                invalid={Boolean(error)}
              />

              {/* how long the code still works; amber in the last minute */}
              <p className={`gc-otp__timer${expiresIn <= 60 ? " gc-otp__timer--soon" : ""}`} aria-live="polite">
                <Clock size={13} strokeWidth={2.25} aria-hidden="true" />
                {expired ? "This code has expired" : <>Code expires in <strong>{clock(expiresIn)}</strong></>}
              </p>

              {info && !error && <p className="gc-login__info" role="status">{info}</p>}
              {error && <p className="gc-login__error gc-otp__error" role="alert">{error}</p>}

              <button type="submit" className="gc-login__button"
                disabled={loading || (!expired && code.length !== CODE_LENGTH)}>
                {loading ? "Checking…" : expired ? "Sign in again" : "Verify and sign in"}
              </button>
            </form>

            {/* help panel: what to do if the email hasn't arrived, with the Resend button */}
            <div className="gc-otp__help">
              <div className="gc-otp__help-text">
                <strong>Didn't receive the code?</strong>
                <span>Check your Junk or Spam folder.</span>
              </div>
              <button type="button" className="gc-otp__resend" onClick={handleResend}
                disabled={loading || resendIn > 0 || expired}>
                <RotateCw size={13} strokeWidth={2.25} aria-hidden="true" />
                {resendIn > 0 && !expired ? `Resend in ${resendIn}s` : "Resend"}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
