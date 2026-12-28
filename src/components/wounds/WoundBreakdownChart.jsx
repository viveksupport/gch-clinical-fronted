// WoundBreakdownChart.jsx
// An animated "open and closed wounds by ..." chart: one horizontal bar per item in a scrolling list,
// with an Open / Closed / Stacked switch. The list is sorted high to low by what the switch shows:
// Open = open wounds, Closed = closed wounds, Stacked = open + closed.
// The Wound Summary page uses it twice, one above the other: by care home and by wound type.
// The counts come from POST /clinical/wound_breakdown (the same rules as the KPI cards):
//   open   = still open now
//   closed = closed inside the period
// Plain HTML bars with CSS transitions (no chart library).
//
// Props:
//   title        = "Open and closed wounds by care home"
//   nameHeading  = the first column's heading: "Care home", "Wound type"
//   unit         = ["home", "homes"]: words for one item and several
//   theme        = "indigo" or "teal": the chart's colour family (open = dark shade, closed = light shade),
//                  so the two charts side by side are easy to tell apart
//   items        = [{ id, name, open, closed }]
//   periodText   = "01 Jan 2026 – 04 Dec 2026", shown under the title

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChartBar, CircleCheck, CircleDot, Layers } from "lucide-react";

const ROW_DELAY_MS = 18;       // each row starts its animation this much after the one above
const LABEL_MIN_PERCENT = 6;   // a bar segment narrower than this (% of the track) shows no number inside

// The view switch: [value, text, icon]
const VIEWS = [["open", "Open", CircleDot], ["closed", "Closed", CircleCheck], ["stacked", "Stacked", Layers]];

// The number each view shows and sorts by
const COUNT_OF = {
  open: (item) => item.open,
  closed: (item) => item.closed,
  stacked: (item) => item.open + item.closed,
};

// High to low by the chosen view's count; the same count goes A to Z
function sortFor(view) {
  const count = COUNT_OF[view];
  return (a, b) => count(b) - count(a) || a.name.localeCompare(b.name);
}

export default function WoundBreakdownChart({ title, nameHeading, unit, theme = "indigo", items, periodText }) {
  const [view, setView] = useState("stacked");
  const scrollBox = useRef(null);
  const [one, many] = unit;

  // Open → most open first, Closed → most closed first, Stacked → most in total first
  const sorted = useMemo(() => [...items].sort(sortFor(view)), [items, view]);

  // Grow the bars in whenever the list is redrawn: new data, or a new view (which also re-sorts it).
  // Each drawing gets a new `drawing` object; the bars stay at 0 width until a frame later, when
  // grownFor catches up with it, so the browser sees 0 → full width and animates it.
  const drawing = useMemo(() => ({}), [items, view]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [grownFor, setGrownFor] = useState(null);
  const grown = grownFor === drawing;
  useEffect(() => {
    if (scrollBox.current) scrollBox.current.scrollTop = 0;
    let inner;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setGrownFor(drawing)); });
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
  }, [drawing]);

  // The longest bar in this view fills the track; the rest are in proportion
  const largest = Math.max(1, ...items.map(COUNT_OF[view]));
  const width = (value) => (grown ? (value / largest) * 100 : 0);

  if (items.length === 0) return null;

  return (
    <section className={`occ-card wd-hc wd-hc--${theme}`} aria-label={title}>
      <header className="wd-hc__head">
        <div className="wd-hc__title">
          <span className="wd-hc__icon" aria-hidden="true"><ChartBar size={18} /></span>
          <div>
            <h2>{title}</h2>
            <div className="wd-hc__meta">
              <span className="wd-hc__count">{items.length} {items.length === 1 ? one : many}</span>
              <span>Open now vs closed in period</span>
              {periodText && <span className="wd-hc__period"><CalendarDays size={13} aria-hidden="true" />{periodText}</span>}
            </div>
          </div>
        </div>
        <div className="wd-hc__seg" role="group" aria-label="Chart view">
          {VIEWS.map(([value, text, Icon]) => (
            <button key={value} type="button" className={view === value ? "on" : undefined}
              aria-pressed={view === value} data-track={`view_${value}`} onClick={() => setView(value)}>
              <Icon size={14} aria-hidden="true" />{text}
            </button>
          ))}
        </div>
      </header>

      <div className="wd-hc__body">
        <div className="wd-hc__scroll" ref={scrollBox}>
          <div className="wd-hc__row wd-hc__row--head">
            <span className="wd-hc__rank">#</span>
            <span>{nameHeading}</span>
            <span className="wd-hc__col-bars">
              <span>{view === "open" ? "Open wounds" : view === "closed" ? "Closed in period" : "Open + closed"}</span>
              <span className="wd-hc__keys" aria-hidden="true">
                {view !== "closed" && <span className="wd-hc__key"><i className="wd-hc__sw wd-hc__sw--open" />Open</span>}
                {view !== "open" && <span className="wd-hc__key"><i className="wd-hc__sw wd-hc__sw--closed" />Closed</span>}
              </span>
            </span>
          </div>

          {sorted.map((item, index) => {
            const openWidth = view === "closed" ? 0 : width(item.open);
            const closedWidth = view === "open" ? 0 : width(item.closed);
            const delay = { transitionDelay: grown ? `${index * ROW_DELAY_MS}ms` : "0ms" };
            return (
              <div key={item.id} className="wd-hc__row" style={{ "--row-delay": `${index * ROW_DELAY_MS}ms` }}>
                <span className={`wd-hc__rank${index < 3 ? " is-top" : ""}`}>{index + 1}</span>
                <span className="wd-hc__name">{item.name}</span>
                <span className="wd-hc__track">
                  <span className="wd-hc__seg-bar wd-hc__seg-bar--open" style={{ width: `${openWidth}%`, ...delay }}>
                    {openWidth > LABEL_MIN_PERCENT && <span className="wd-hc__val">{item.open.toLocaleString()}</span>}
                  </span>
                  <span className="wd-hc__seg-bar wd-hc__seg-bar--closed" style={{ width: `${closedWidth}%`, ...delay }}>
                    {closedWidth > LABEL_MIN_PERCENT && <span className="wd-hc__val">{item.closed.toLocaleString()}</span>}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
