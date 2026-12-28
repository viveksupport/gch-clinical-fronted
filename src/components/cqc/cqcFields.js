// cqcFields.js
// Small helpers for the CQC components (components/cqc): the ratings, how to clean and order them,
// how to count them, and the CSV export.
//
//   DOMAINS            the five CQC key questions and their cqc_reviews columns
//   RATE_ORDER         the ratings, best first
//   cleanRate(value)   one rating as it should be shown ("requires improvement" -> "Requires improvement")
//   rateTone(rate)     the colour band: "outstanding" | "good" | "warn" | "bad" | "none"
//   countByRate(rows, column)   how many homes have each rating for one column, best first
//   niceNumber(value)  1234 -> "1,234"
//   sharePercent(part, total)   24.3   (a number, for a bar's width)
//   percentText(part, total)    "24.3%" (for the text on screen, always 1 decimal place)
//   downloadCsv(fileName, columns, rows)   saves rows as a .csv file (opens in Excel)

// The five key questions: the cqc_reviews column, and the name to show. The same order as the backend
// (api/marketing/services/cqc_service.py KEY_QUESTIONS), so the page matches /cqc_category_rates.
export const DOMAINS = [
  { column: "safe_rate", label: "Safe" },
  { column: "effective_rate", label: "Effective" },
  { column: "caring_rate", label: "Caring" },
  { column: "res_rate", label: "Responsive" },
  { column: "well_led_rate", label: "Well-led" },
];

export const NOT_RATED = "Not rated";

// Best first. A rating not listed here keeps its own name and is shown after these; NOT_RATED is always last.
export const RATE_ORDER = ["Outstanding", "Good", "Requires improvement", "Inadequate", "No published rating"];

// CQC data holds the same rating written different ways ("Requires Improvement" / "requires improvement"),
// so a rating is matched in lower case and shown with the spelling here.
const RATE_LABELS = {
  "outstanding": "Outstanding",
  "good": "Good",
  "requires improvement": "Requires improvement",
  "inadequate": "Inadequate",
  "no published rating": "No published rating",
  "not rated": NOT_RATED,
};

// Which colour a rating gets. Anything unknown is grey.
const RATE_TONES = {
  "Outstanding": "outstanding",
  "Good": "good",
  "Requires improvement": "warn",
  "Inadequate": "bad",
};

// The ratings that count as "requiring attention" in the domain bars' note
export const ATTENTION_RATES = ["Requires improvement", "Inadequate"];

export function cleanRate(value) {
  const text = (value || "").trim();
  if (!text) return NOT_RATED;
  return RATE_LABELS[text.toLowerCase()] || text;   // an unknown rating is kept as it is
}

export function rateTone(rate) {
  return RATE_TONES[rate] || "none";
}

// Where a rating goes when sorting: the known ones first, then any other, then Not rated last.
export function ratePosition(rate) {
  if (rate === NOT_RATED) return RATE_ORDER.length + 1;
  const index = RATE_ORDER.indexOf(rate);
  return index === -1 ? RATE_ORDER.length : index;
}

// How many homes have each rating for one column: [{ rate, count, percent }], best first.
export function countByRate(rows, column) {
  const counts = new Map();
  rows.forEach((row) => {
    const rate = cleanRate(row[column]);
    counts.set(rate, (counts.get(rate) ?? 0) + 1);
  });

  return [...counts.entries()]
    .sort((first, second) => ratePosition(first[0]) - ratePosition(second[0]))
    .map(([rate, count]) => ({ rate, count, percent: sharePercent(count, rows.length) }));
}

export function niceNumber(value) {
  return (value ?? 0).toLocaleString("en-GB");
}

// part of total as a percentage to 1 decimal place (0 when there is no total). A number, so it can
// also be used for a bar's width.
export function sharePercent(part, total) {
  return total ? Math.round((part / total) * 1000) / 10 : 0;
}

// The same share as text, always with one decimal place: "63.3%", "0.0%", "100.0%"
export function percentText(part, total) {
  return `${sharePercent(part, total).toFixed(1)}%`;
}

// "2026-06-01" or "2026-06-01T00:00:00" -> "01 Jun 2026", nothing -> "—"
export function niceDate(dateText) {
  if (!dateText) return "—";
  return new Date(dateText.slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

// ---- Export ----

// One CSV cell: quoted when it holds a comma, quote or line break. Text starting with = + - @ gets a ' in front,
// so Excel shows it as text and never runs it as a formula.
function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// Saves rows as a .csv file the browser downloads. columns = [["Header", (row) => value], ...].
// The byte-order mark (\uFEFF) at the start tells Excel the file is UTF-8, so names like "Zoë" show correctly.
export function downloadCsv(fileName, columns, rows) {
  const lines = [
    columns.map(([header]) => csvCell(header)).join(","),
    ...rows.map((row) => columns.map(([, valueOf]) => csvCell(valueOf(row))).join(",")),
  ];
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Today as "2026-12-15", for the export's file name
export function todayText() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
