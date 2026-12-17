// ChristmasBanner.jsx
// A festive greeting with a little Santa, shown at the top of every dashboard page in December only.
// It turns itself on each December (any year) and off again in January: nothing to change in the code.
// It stays for the whole month (no close button).
// Shown by Layout.jsx above every page; the look is in Layout.css (.xmas-).

import { getSession } from "../../utils/session";

const DECEMBER = 11;   // JavaScript months count from 0: January = 0 ... December = 11

// A small Santa face (hat, face, beard), drawn in SVG so it needs no image file
function SantaIcon() {
  return (
    <svg className="xmas-santa" viewBox="0 0 64 64" aria-hidden="true">
      {/* hat: red cone, white bobble and white brim */}
      <path d="M14 26 C18 10 36 4 48 12 L54 22 L46 22 C42 16 30 16 26 26 Z" fill="#d6312b" />
      <circle cx="54" cy="23" r="4.5" fill="#fff" stroke="#e6e6e6" />
      <rect x="11" y="24" width="38" height="8" rx="4" fill="#fff" stroke="#e6e6e6" />
      {/* face */}
      <circle cx="30" cy="38" r="11" fill="#f6c9a6" />
      <circle cx="26" cy="36" r="1.6" fill="#3b2a24" />
      <circle cx="34" cy="36" r="1.6" fill="#3b2a24" />
      <circle cx="30" cy="40" r="2.2" fill="#e88a7a" />
      {/* beard and moustache */}
      <path d="M17 40 C18 56 42 56 43 40 C40 46 34 44 30 44 C26 44 20 46 17 40 Z" fill="#fff" stroke="#e6e6e6" />
      <path d="M24 44 C27 41 33 41 36 44 C33 46 27 46 24 44 Z" fill="#f4f4f4" stroke="#e0e0e0" />
    </svg>
  );
}

export default function ChristmasBanner() {
  const today = new Date();
  if (today.getMonth() !== DECEMBER) return null;   // only in December

  const year = today.getFullYear();
  const firstName = getSession()?.first_name;

  return (
    <div className="xmas" role="status">
      {/* falling snow in the background (decoration only) */}
      <span className="xmas-snow" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i }}>❄</i>)}
      </span>

      <SantaIcon />
      <div className="xmas-text">
        <strong>Merry Christmas{firstName ? `, ${firstName}` : ""}! 🎄</strong>
        <span>
          Thank you for everything you do for our residents this year. Wishing you and your loved ones
          a happy, healthy Christmas and a wonderful New Year {year + 1}.
        </span>
      </div>
    </div>
  );
}
