// accidentFields.js
// Small helpers for the Accidents components (components/accidents).
// The name and date helpers are the same as the wound list's, so they come from woundFields.
//
//   fullName, initials, niceDate     (see components/wounds/woundFields.js)
//   niceLabel(value)                 "dining_room" -> "Dining room", "not_recorded" -> "Not recorded", null -> "—"
//   niceTime(dateText)               "2026-12-08T17:29:29+00:00" -> "17:29" (UK time)
//   INJURY_ORDER                     the injury values, worst first
//   csvText(value)                   a value as plain text for the export: null -> "", true / false -> "Yes" / "No"
//   downloadCsv(fileName, columns, rows)   saves rows as a .csv file (opens in Excel); columns = [["Header", (row) => value], ...]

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

// ---- Export ----

// A value as plain text for the export: empty -> "", true / false -> "Yes" / "No", "dining_room" stays as niceLabel shows it
export function csvText(value) {
  if (value === null || value === undefined || value === "") return "";
  if (value === true) return "Yes";
  if (value === false) return "No";
  return String(value);
}

// One CSV cell: quoted when it holds a comma, quote or line break. Text starting with = + - @ gets a ' in front,
// so Excel shows it as text and never runs it as a formula (free-text notes can start with these).
function csvCell(value) {
  let text = csvText(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// Saves rows as a .csv file the browser downloads. columns = [["Header", (row) => value], ...], in the file's column order.
// The \uFEFF at the start tells Excel the file is UTF-8, so names like "Zoë" show correctly.
export function downloadCsv(fileName, columns, rows) {
  const lines = [
    columns.map(([header]) => csvCell(header)).join(","),
    ...rows.map((row) => columns.map(([, valueOf]) => csvCell(valueOf(row))).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Today as "2026-12-10" (local time), for the export's file name
export function todayText() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
