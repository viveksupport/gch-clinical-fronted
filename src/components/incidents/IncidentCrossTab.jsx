// IncidentCrossTab.jsx
// The same card as AccidentCrossTab (the .ac-xt classes in Accidents.css), for POST /clinical/incident_multidata.
// Its lists come as flat rows: [{ home_id, home_name, incident_type, count }, ...]. The rows become a grid: one
// table row per home (or incident type / location), one column per value (type, injury, shift...). Each cell is
// shaded against the busiest cell. Tabs switch between the lists. Hover a cell for its share of the row.
// Rows are sorted with the most incidents first.
// Involved and Escalation: one incident can count in more than one column (e.g. staff AND resident involved),
// so a row's Total there is the number of ticks, not of incidents.
//
// Props:
//   title, subtitle, icon   the card's head
//   rowHeading              the first column's heading: "Care home" / "Location"
//   views = [{ key, label, rows, rowKey: "home_id", rowName: (row) => text, column: "fall_type" }]   one per tab
//   loading, error          from useIncidentMultidata
//   foot                    the note under the table
//   exportName              the export file name's start, e.g. "care-home-breakdown"
// Export saves the open tab's table (rows, a column per value, and a Total column) as a .csv file,
// e.g. care-home-breakdown-injury-YYYY-MM-DD.csv.

import { useLayoutEffect, useRef, useState } from "react";
import AccidentExportButton from "../accidents/AccidentExportButton";
import { INJURY_ORDER, downloadCsv, niceLabel, todayText } from "./incidentFields";

const STEPS = 5;   // Accidents.css .ac-heat__cell--1 … --5

// The columns' order when the values are known; anything else goes by count, "not recorded" last
const ORDERS = {
  location: ["bedroom", "lounge", "corridor", "bathroom", "dining_room", "community", "not_recorded"],
  injury: INJURY_ORDER,
  shift_type: ["morning", "afternoon", "evening", "night", "null"],
  involved: ["staff", "resident", "visitor", "none"],
  escalation: ["police", "safeguarding", "cqc"],
};
// incident_type has no fixed order: most incidents first, with "Other" last (it counts as "not recorded" below)

// Headings that niceLabel can't make from the value itself
const LABELS = {
  shift_type: { null: "No time" },
  involved: { staff: "Staff", resident: "Another resident", visitor: "Visitor", none: "No one else" },
  escalation: { police: "Police informed", safeguarding: "Safeguarding raised", cqc: "CQC notified" },
};

// The values shown last and in grey
const isNotRecorded = (value) => value === "null" || value === "not_recorded" || value === "unknown"
  || value === "none" || value === "Other";

// incident types are already readable ("Infection control"), so they keep their own wording
function columnLabel(column, value) {
  if (column === "incident_type") return value;
  return LABELS[column]?.[value] ?? niceLabel(value);
}

function step(value, max) {
  if (!value || !max) return 0;
  return Math.max(1, Math.ceil((value / max) * STEPS));
}

const percent = (count, total) => (total ? Math.round((count / total) * 100) : 0);

// Flat rows -> { columns: ["unwitnessed", ...], lines: [{ key, name, cells: { unwitnessed: 28 }, total }] }
// (totals = each column's incidents, only used to order the columns; line.total orders the rows)
function buildGrid(view) {
  const lines = new Map();
  const totals = {};
  view.rows.forEach((row) => {
    const key = row[view.rowKey];
    const value = String(row[view.column]);   // null / true / false become "null" / "true" / "false"
    if (!lines.has(key)) lines.set(key, { key, name: view.rowName(row), cells: {}, total: 0 });
    const line = lines.get(key);
    line.cells[value] = (line.cells[value] ?? 0) + row.count;
    line.total += row.count;
    totals[value] = (totals[value] ?? 0) + row.count;
  });

  const order = ORDERS[view.column] ?? [];
  const rank = (value) => (order.includes(value) ? order.indexOf(value) : isNotRecorded(value) ? 999 : 100);
  const columns = Object.keys(totals).sort((a, b) => rank(a) - rank(b) || totals[b] - totals[a]);
  const sorted = [...lines.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return { columns, lines: sorted };
}

export default function IncidentCrossTab({ title, subtitle, icon: Icon, rowHeading, views, loading, error, foot, exportName }) {
  const [viewKey, setViewKey] = useState(views[0].key);
  const view = views.find((v) => v.key === viewKey) ?? views[0];
  const grid = buildGrid(view);

  // The tab underline: one bar that glides to the picked tab and takes its width (and follows it when the
  // bar resizes). It is moved through its style, not state, so a tab click re-renders the table only once.
  const tabsRef = useRef(null);
  const inkRef = useRef(null);
  useLayoutEffect(() => {
    const bar = tabsRef.current;
    const ink = inkRef.current;
    if (!bar || !ink) return undefined;
    const place = () => {
      const on = bar.querySelector("button.is-on");
      if (!on) return;
      ink.style.width = `${on.offsetWidth}px`;
      ink.style.transform = `translateX(${on.offsetLeft - bar.scrollLeft}px)`;
    };
    place();
    const watcher = new ResizeObserver(place);
    watcher.observe(bar);
    bar.addEventListener("scroll", place);
    return () => { watcher.disconnect(); bar.removeEventListener("scroll", place); };
  }, [view.key]);

  const total = grid.lines.reduce((sum, line) => sum + line.total, 0);

  const max = Math.max(0, ...grid.lines.flatMap((line) => Object.values(line.cells)));   // the busiest cell

  // Saves the open tab as it shows: the row names, a column per value, then each row's total
  const canExport = !loading && !error && total > 0;
  const onExport = () => downloadCsv(`${exportName ?? "breakdown"}-${view.key}-${todayText()}.csv`, [
    [rowHeading, (line) => line.name],
    ...grid.columns.map((value) => [columnLabel(view.column, value), (line) => line.cells[value] ?? 0]),
    ["Total", (line) => line.total],
  ], grid.lines);

  let content;
  if (loading) content = <p className="occ-none">Loading {title.toLowerCase()}…</p>;
  else if (error) content = <p className="occ-none">Could not load {title.toLowerCase()} ({error}).</p>;
  else if (total === 0) content = <p className="occ-none">No incidents in this period.</p>;
  else content = (
    <div className="ac-xt__wrap" key={view.key}>   {/* a new key per tab: the table plays its entrance */}
      <table className="ac-xt__table">
        <thead>
          <tr>
            <th className="ac-xt__name" scope="col">{rowHeading}</th>
            {grid.columns.map((value) => (
              <th key={value} scope="col" className={isNotRecorded(value) ? "ac-xt__muted" : undefined}>
                {columnLabel(view.column, value)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.lines.map((line, index) => (
            <tr key={line.key} style={{ "--i": Math.min(index, 12) }}>
              <th scope="row" className="ac-xt__name" title={line.name}>{line.name}</th>
              {grid.columns.map((value) => {
                const count = line.cells[value] ?? 0;
                return (
                  <td key={value}>
                    <span className={`ac-heat__cell ac-xt__cell ac-heat__cell--${step(count, max)}`}
                      title={`${line.name} · ${columnLabel(view.column, value)}: ${count} of ${line.total} (${percent(count, line.total)}%)`}>
                      {count || "·"}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list ac-xt" aria-label={title}>
      <div className="occ-list__head ac-xt__head">
        <div className="ac-xt__top">
          <div>
            <h2 className="occ-title">{Icon && <Icon size={16} aria-hidden="true" />} {title}</h2>
            <p>{subtitle}</p>
          </div>
          <AccidentExportButton name="cross_tab" onExport={onExport} disabled={!canExport}
            title={`Download the ${view.label.toLowerCase()} table as a CSV file (opens in Excel)`} />
        </div>
        <div className="ac-xt__tools">
          <div className="ac-xt__tabs" role="group" aria-label={`${title}: show`} ref={tabsRef}>
            {views.map((v) => (
              <button key={v.key} type="button" className={v.key === view.key ? "is-on" : undefined}
                aria-pressed={v.key === view.key} data-track={`view_${v.key}`} onClick={() => setViewKey(v.key)}>{v.label}</button>
            ))}
            <span className="ac-xt__ink" ref={inkRef} aria-hidden="true" />
          </div>
          <span className="ac-xt__key" aria-hidden="true">
            Fewer {Array.from({ length: STEPS }, (_, index) => <i key={index} className={`ac-heat__cell--${index + 1}`} />)} More
          </span>
        </div>
      </div>
      {content}
      <div className="occ-card-foot"><span>{foot}</span></div>
    </section>
  );
}
