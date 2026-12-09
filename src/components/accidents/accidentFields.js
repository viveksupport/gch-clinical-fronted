// accidentFields.js
// Small helpers for the Accidents components (components/accidents).
// The name and date helpers are the same as the wound list's, so they come from woundFields.
//
//   fullName, initials, niceDate     (see components/wounds/woundFields.js)
//   niceLabel(value)                 "dining_room" -> "Dining room", "not_recorded" -> "Not recorded", null -> "—"
//   niceTime(dateText)               "2026-12-08T17:29:29+00:00" -> "17:29" (UK time)
//   INJURY_ORDER                     the injury values, worst first

export { fullName, initials, niceDate } from "../wounds/woundFields";

export const INJURY_ORDER = ["major", "minor", "none", "unknown"];

export function niceLabel(value) {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value).replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function niceTime(dateText) {
  if (!dateText) return "";
  return new Date(dateText).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
}
