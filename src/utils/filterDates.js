// filterDates.js
// Date helpers for the filter bar (FilterBar.jsx): the "Date range" choices, the From / To month lists,
// and the filters a page starts with. All dates are "YYYY-MM-DD" text; month keys are "YYYY-MM".

// Short month names in calendar order. MONTH_NAMES[0] is "Jan".
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Writes a number with two digits.   takes: 5   returns: "05"
function twoDigits(number) {
  return String(number).padStart(2, "0");
}

// Turns a JavaScript date into "YYYY-MM-DD" text.
function toDateText(date) {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

// The month part of a date.   takes: "2025-10-17"   returns: "2025-10" (a "month key")
export function monthKeyOf(dateText) {
  return dateText.slice(0, 7);
}

// This month as a month key.   returns: "2026-11"
export function thisMonth() {
  return monthKeyOf(toDateText(new Date()));
}

// takes: "2025-10"   returns: { year: 2025, month: 9, longLabel: "Oct 2025" }   (month 0 = January)
function monthInfo(monthKey) {
  const year = Number(monthKey.slice(0, 4));
  const month = Number(monthKey.slice(5, 7)) - 1;
  return { year, month, longLabel: MONTH_NAMES[month] + " " + year };
}

// Moves a month key forwards or backwards.   takes: ("2025-10", 3)   returns: "2026-01"
function addMonths(monthKey, count) {
  const { year, month } = monthInfo(monthKey);
  return monthKeyOf(toDateText(new Date(year, month + count, 1)));   // JavaScript rolls the year over for us
}

// takes: "2025-10"   returns: "2025-10-01"
export function firstDayOfMonth(monthKey) {
  return monthKey + "-01";
}

// The last day of a month, but never later than today.   takes: "2025-10"   returns: "2025-10-31"
export function lastDayOfMonth(monthKey) {
  const { year, month } = monthInfo(monthKey);
  const lastDay = toDateText(new Date(year, month + 1, 0));   // day 0 of the next month = the last day of this month
  const today = toDateText(new Date());
  return lastDay > today ? today : lastDay;                   // "YYYY-MM-DD" text sorts like a date
}

// Today as "YYYY-MM-DD".
export function today() {
  return toDateText(new Date());
}

// A day before or after today.   takes: -1   returns: yesterday's date
function dayOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateText(date);
}

// This week so far: Monday of this week up to today (UK weeks start Monday).
function thisWeekRange() {
  const now = new Date();
  const weekday = now.getDay();                           // 0 = Sun, 1 = Mon ... 6 = Sat
  const backToMonday = weekday === 0 ? 6 : weekday - 1;   // Sunday is the week's last day, so 6 days back
  const monday = new Date(now);
  monday.setDate(now.getDate() - backToMonday);
  return { startDate: toDateText(monday), endDate: today() };
}

// The last few months, including this one: from the 1st of the first month to today.
function lastMonths(count) {
  const thisMonth = monthKeyOf(toDateText(new Date()));
  return { startDate: firstDayOfMonth(addMonths(thisMonth, -(count - 1))), endDate: toDateText(new Date()) };
}

// The "Date range" choices, as [value, text shown].
export function presetOptions(rangeChoices) {
  // The text shown for any one choice (works whether or not the list is limited).
  const labelOf = (choice) => {
    if (choice === "today") return "Today";
    if (choice === "yesterday") return "Yesterday";
    if (choice === "week") return "This week";
    if (choice === "custom") return "Custom";
    if (choice === "1") return "Last 1 month";
    return `Last ${choice} months`;                  // "6" -> "Last 6 months"
  };
  // The default list (pages that pass no rangeChoices are unchanged); "today/yesterday/week" are opt-in per page.
  const all = ["6", "12", "24", "custom"];
  return (rangeChoices || all).map((choice) => [choice, labelOf(choice)]);
}

// The start and end date of a "Date range" choice, counted from today ("custom" has none: null).
export function presetDates(preset) {
  if (/^\d+$/.test(preset)) return lastMonths(Number(preset));
  if (preset === "today") return { startDate: today(), endDate: today() };
  if (preset === "yesterday") return { startDate: dayOffset(-1), endDate: dayOffset(-1) };
  if (preset === "week") return thisWeekRange();
  return null;
}

// The choices in the From / To month lists, oldest first, up to this month.
export function monthOptions(firstMonth) {
  const thisMonth = monthKeyOf(toDateText(new Date()));
  let monthKey = firstMonth || addMonths(thisMonth, -35);
  const options = [];
  while (monthKey <= thisMonth) {
    options.push([monthKey, monthInfo(monthKey).longLabel]);
    monthKey = addMonths(monthKey, 1);
  }
  return options;
}

// The filters a page starts with: a date range choice and all care homes.
//   takes: "6"   returns: { preset: "6", startDate: "2026-06-01", endDate: "2026-11-24", homeIds: [] }
export function startingFilters(preset = "6") {
  return { preset, ...presetDates(preset), homeIds: [] };   // homeIds [] = all care homes
}
