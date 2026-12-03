// infectionFields.js
// Small helpers for the Infection Register components (components/infections).
// The name, date and review helpers are the same as the wound list's, so they come from woundFields.
//
//   fullName, initials, niceDate, daysFromToday, reviewNote   (see components/wounds/woundFields.js)
//   niceDays(days)              15 -> "15 days", 1 -> "1 day"
//   antibioticsText(row)        "20 Sept – 27 Sept 2026", "From 20 Sept 2026" (no end yet), or null
//   courseDays(row)             the antibiotics course length in days, both ends counted (20–27 Sept -> 8), or null

export { daysFromToday, fullName, initials, niceDate, reviewNote } from "../wounds/woundFields";

export function niceDays(days) {
  if (days === null || days === undefined) return "—";
  return `${days.toLocaleString()} ${days === 1 ? "day" : "days"}`;
}

// "2026-09-20" -> "20 Sept" (no year), for the first half of a range
function shortDate(dateText) {
  return new Date(dateText.slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function antibioticsText(row) {
  const start = row.antibiotics_start_date;
  const end = row.antibiotics_end_date;
  if (!start) return null;
  const endText = end
    ? new Date(end + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : null;
  return endText ? `${shortDate(start)} – ${endText}` : `From ${shortDate(start)}`;
}

export function courseDays(row) {
  if (!row.antibiotics_start_date || !row.antibiotics_end_date) return null;
  const start = new Date(row.antibiotics_start_date + "T00:00:00");
  const end = new Date(row.antibiotics_end_date + "T00:00:00");
  return Math.round((end - start) / 86400000) + 1;
}
