// DateRangePicker.jsx
// A single pill that opens a calendar panel. The user clicks a start date then an end date; the range
// is highlighted. Used by FilterBar.jsx for the "Custom" range. Library-free, styled to match the filters.
//
// Props:
//   startDate, endDate = the current range, as "YYYY-MM-DD"
//   onChange(from, to) = called once both dates are picked (FilterBar stores them and sets preset "custom")
//   active             = true to tint the pill (a custom range is in use)
//   min, max           = earliest / latest pickable date ("YYYY-MM-DD"); days outside are greyed out
//   label              = the text shown before a range is chosen (default "Custom dates")

import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "./FilterIcon";

const DOW = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];       // Monday first (UK)
const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n) => String(n).padStart(2, "0");
const fmt = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const todayStr = () => fmt(new Date());

// "2026-12-24" -> "24 Dec 2026"
function pretty(dateText) {
  if (!dateText) return "";
  const [year, month, day] = dateText.split("-");
  return `${Number(day)} ${SHORT[Number(month) - 1]} ${year}`;
}

// The 42 day-cells (6 weeks) for a month, starting on the Monday that fills the first row.
function monthGrid(viewMonth) {
  const [year, month] = viewMonth.split("-").map(Number);
  const firstWeekday = new Date(year, month - 1, 1).getDay();   // 0 = Sun … 6 = Sat
  const lead = firstWeekday === 0 ? 6 : firstWeekday - 1;        // days back to Monday
  const start = new Date(year, month - 1, 1 - lead);
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return date;
  });
}

export default function DateRangePicker({ startDate, endDate, onChange, active = false, min, max, label = "Custom dates" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pending, setPending] = useState(null);                 // the start date, while waiting for the end
  const [view, setView] = useState((startDate || max || todayStr()).slice(0, 7));   // the month on show
  const boxRef = useRef(null);

  // Close on an outside click or Escape.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (event) => { if (!boxRef.current.contains(event.target)) setIsOpen(false); };
    const onKey = (event) => { if (event.key === "Escape") setIsOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  // When opening, show the month of the current start date and forget any half-made selection.
  useEffect(() => {
    if (isOpen) { setView((startDate || max || todayStr()).slice(0, 7)); setPending(null); }
  }, [isOpen, startDate, max]);

  const days = useMemo(() => monthGrid(view), [view]);
  const upper = max || todayStr();                               // never past this day
  const maxMonth = upper.slice(0, 7);
  const minMonth = min ? min.slice(0, 7) : null;

  // What to highlight: the half-made selection, or the stored range.
  const selStart = pending || startDate;
  const selEnd = pending ? null : endDate;

  const pick = (dateStr, disabled) => {
    if (disabled) return;
    if (!pending) { setPending(dateStr); return; }               // first click: start
    const from = dateStr < pending ? dateStr : pending;          // second click: end (swap if earlier)
    const to = dateStr < pending ? pending : dateStr;
    onChange(from, to);
    setPending(null);
    setIsOpen(false);
  };

  const shiftMonth = (delta) => {
    const [year, month] = view.split("-").map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    setView(`${date.getFullYear()}-${pad(date.getMonth() + 1)}`);
  };

  const text = active && startDate && endDate ? `${pretty(startDate)} \u2013 ${pretty(endDate)}` : label;

  return (
    <div className={`dd pill dr${isOpen ? " open" : ""}${active ? " active" : ""}`} ref={boxRef}>
      <button type="button" className="dd-btn" aria-haspopup="dialog" aria-expanded={isOpen} aria-label={label}
        data-track="filter_custom_dates"
        onClick={() => setIsOpen((open) => !open)}>
        <Icon name="calendar" />
        <span className="dd-val">{text}</span>
        <svg className="dd-arrow" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 6.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {isOpen && (
        <div className="dr-cal" role="dialog" aria-label="Choose a date range">
          {/* month header with prev / next */}
          <div className="dr-cal-head">
            <button type="button" className="dr-nav" aria-label="Previous month"
              disabled={minMonth && view <= minMonth} onClick={() => shiftMonth(-1)}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <span className="dr-cal-title">{MONTHS[Number(view.slice(5, 7)) - 1]} {view.slice(0, 4)}</span>
            <button type="button" className="dr-nav" aria-label="Next month"
              disabled={view >= maxMonth} onClick={() => shiftMonth(1)}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>

          {/* weekday row */}
          <div className="dr-grid dr-dow">
            {DOW.map((day) => <span key={day}>{day}</span>)}
          </div>

          {/* days */}
          <div className="dr-grid">
            {days.map((date) => {
              const ds = fmt(date);
              const thisMonth = ds.slice(0, 7) === view;
              const disabled = ds > upper || (min && ds < min);
              const isStart = ds === selStart;
              const isEnd = ds === selEnd;
              const inRange = selStart && selEnd && ds > selStart && ds < selEnd;
              const classes = ["dr-day"];
              if (!thisMonth) classes.push("muted");
              if (disabled) classes.push("disabled");
              if (ds === todayStr()) classes.push("today");
              if (inRange) classes.push("in-range");
              if (isStart || isEnd) classes.push("edge");
              if (isStart) classes.push("start");
              if (isEnd) classes.push("end");
              return (
                <button type="button" key={ds} className={classes.join(" ")} disabled={disabled}
                  aria-label={pretty(ds)} onClick={() => pick(ds, disabled)}>
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          {/* footer: the chosen range, or a prompt while picking */}
          <div className="dr-cal-foot">
            {pending
              ? <span className="dr-hint">Now choose the end date</span>
              : <span className="dr-range">{startDate && endDate ? `${pretty(startDate)} \u2013 ${pretty(endDate)}` : "Pick a start and end date"}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
