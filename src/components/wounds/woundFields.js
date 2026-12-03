// woundFields.js
// Small helpers shared by the Wound Summary components (components/wounds).
//
//   fullName(row)            "Andrew Giller" (or the user ID when PCS sent no name); "DAVID WOOD" -> "David Wood"
//   initials(row)            "AG", for the small circle before the name
//   daysFromToday(text)      "2026-12-05" -> 3 (in 3 days), "2026-11-30" -> -2 (2 days ago)
//   reviewNote(days)         3 -> "In 3 days", 0 -> "Due today", -2 -> "2 days overdue"
//   niceDate(text)           "2026-06-01" -> "01 Jun 2026", nothing -> "—"
//   niceDuration(days)       12 -> "12 days", 1 -> "1 day"
//   waterlowBand(score)      the Waterlow risk band: { label, tone, level } (level 1–4 fills the small meter)
//   progressionTone(value)   "Deteriorated" -> "bad", "Improved" / "Healing" -> "good", else "plain"

// A name typed all in capitals (or all small) gets capitals at the start of each word; mixed case is left alone
function properCase(text) {
  if (!text || (text !== text.toUpperCase() && text !== text.toLowerCase())) return text;
  return text.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());
}

export function fullName(row) {
  return [row.first_name, row.last_name].filter(Boolean).map(properCase).join(" ") || row.user_id || "—";
}

export function initials(row) {
  const letters = [row.first_name, row.last_name].filter(Boolean).map((part) => part.trim().charAt(0).toUpperCase());
  return letters.join("") || "?";
}

// Whole days from today to a date: positive = still to come, negative = already passed
export function daysFromToday(dateText) {
  if (!dateText) return null;
  const day = new Date(dateText.slice(0, 10) + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((day - today) / 86400000);
}

export function reviewNote(days) {
  if (days === null) return "";
  if (days === 0) return "Due today";
  if (days > 0) return `In ${days} ${days === 1 ? "day" : "days"}`;
  return `${-days} ${days === -1 ? "day" : "days"} overdue`;
}

export function niceDate(dateText) {
  if (!dateText) return "—";
  return new Date(dateText.slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function niceDuration(days) {
  if (days === null || days === undefined) return "—";
  return `${days.toLocaleString()} ${days === 1 ? "day" : "days"}`;
}

// The Waterlow pressure ulcer risk bands: under 10 not at risk, 10-14 at risk, 15-19 high, 20+ very high
export function waterlowBand(score) {
  if (score === null || score === undefined) return null;
  if (score >= 20) return { label: "Very high risk", tone: "bad", level: 4 };
  if (score >= 15) return { label: "High risk", tone: "warn", level: 3 };
  if (score >= 10) return { label: "At risk", tone: "mild", level: 2 };
  return { label: "Not at risk", tone: "good", level: 1 };
}

// PCS's wound progression -> a colour
export function progressionTone(value) {
  const text = String(value ?? "").toLowerCase();
  if (text.includes("deteriorat") || text.includes("worse")) return "bad";
  if (text.includes("improv") || text.includes("heal")) return "good";
  return "plain";
}
