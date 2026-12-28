// tracker.js
// Click tracking: which buttons staff click, and on which page.
//
// HOW TO TRACK SOMETHING
//   Put  data-track="name"  on the element. That's all: one listener (startClickTracking, called in main.jsx)
//   catches every click in the app. Any readable name works: "Export table", "sort-admission", "tabOverview"
//   are all turned into safe names (export_table, sort_admission, tab_overview) by trackName() below.
//   For something that is not a click (e.g. arrow keys moving between tabs), call trackClick("name") yourself.
//
//   Shared components tag themselves from their label: Dropdown / MultiDropdown -> filter_<label>,
//   DateRangePicker -> filter_custom_dates. The value picked is never sent (no home or resident names).
//
// WHAT IS SENT
//   { project: "clinical", events: [ { event: "click", page: <navItems key, e.g. "wound">, target: <the name> }, ... ] }
//   in batches to POST /usage_events: every 10 seconds, as soon as 20 are waiting, or when the tab is hidden.
//   project tells the API which website the clicks came from (the marketing website sends "marketing").
//   The API adds WHO (from the login token) and WHEN. Never put names or other personal details in data-track.
//
// NAMES IN USE (the page is stored separately, so the same name is fine on several pages)
//   nav_<page key>, sign_out                       the sidebar
//   tab_<id>                                       Wound / Infection tabs
//   filter_<label>, filter_custom_dates, filter_reset, filters_clear
//   view_<id>, rank_by_<id>                        chart / table view switches (by care home, by location ...)
//   sort_<column>                                  table and heat map column headings
//   open_record, close_record, select_resident     tables, drawers, repeat lists
//   page_previous, page_next                       table pages
//   export_table, export_<card>                    Export buttons (cards: AccidentExportButton name="...";
//                                                  Occupancy: export_home_kpis, export_year_matrix, export_service_users)
//   cqc_rating_<rating>, cqc_domain_<question>     CQC donut, legend, strip and domain bars

import { sendInBackground } from "../api/client";
import { pageFor } from "./navItems";

const PROJECT = "clinical";   // this website, as the API knows it (usage_events.project)
const BATCH_SIZE = 20;
const SEND_AFTER_MS = 10000;
const MAX_NAME = 80;   // the API accepts names up to 80 characters

const queue = [];
let timer = null;

// Any text -> a safe tracking name: lower case letters, digits and underscores only (what the API accepts).
//   "Care homes" -> "care_homes", "fallsRisk" -> "falls_risk", "sort-admission.date" -> "sort_admission_date"
export function trackName(text) {
  return String(text ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")   // camelCase -> camel_Case
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")              // anything else -> _
    .replace(/^_+|_+$/g, "")                  // no _ at the start or end
    .slice(0, MAX_NAME);
}

// Records one click. Call it yourself only for things that are not clicks.
export function trackClick(name) {
  const target = trackName(name);
  if (!target) return;                                   // an empty name: nothing to record
  const page = trackName(pageFor(window.location.pathname)?.key) || null;
  queue.push({ event: "click", page, target });
  if (import.meta.env.DEV) console.debug("[track]", page, target);   // see each click while developing

  if (queue.length >= BATCH_SIZE) flush();
  else if (!timer) timer = setTimeout(flush, SEND_AFTER_MS);
}

// Sends everything that is waiting, now (e.g. just before signing out).
export function flush() {
  clearTimeout(timer);
  timer = null;
  if (queue.length === 0) return;
  sendInBackground("/usage_events", { project: PROJECT, events: queue.splice(0, queue.length) });
}

// Starts tracking. Call once, in main.jsx.
export function startClickTracking() {
  // capture phase (true): sees the click before any component can stop it with stopPropagation()
  document.addEventListener("click", (event) => {
    const element = event.target.closest?.("[data-track]");
    if (element) trackClick(element.dataset.track);
  }, true);

  // the tab is hidden, minimised or closing: send what's left
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}
