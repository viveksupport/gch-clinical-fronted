// InfectionMovementChart.jsx
// "Infection movement": one column per week (Monday to Sunday) of the period on a shared scale, split by a centre line.
//   above the line = new infections (started that week), rose
//   below the line = resolved infections (cleared that week), teal
//   under each week = net movement (new − resolved): rose when infections grew, teal when they fell
// A scale on the left with light gridlines; hovering a week highlights it and shows its dates and numbers beside it.
// The bars grow out from the centre line whenever the data changes (no animation for reduced-motion users).
// The totals for the whole period sit in the card's head.
// The numbers come from POST /clinical/infection_breakdown → infection_net_movement.
//
// Props:
//   weeks      = [{ week_start, week_end, week_label, is_partial, new_infections, resolved_infections,
//                 net_movement }], oldest first
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useInfectionBreakdown

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

// "+3", "−2", "0"
function signed(value) {
  if (value > 0) return `+${value.toLocaleString()}`;
  if (value < 0) return `−${Math.abs(value).toLocaleString()}`;
  return "0";
}

// "2026-10-05" → "5 Oct"
function shortDate(text) {
  return new Date(`${text}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// "5 Oct – 11 Oct", plus "(part week)" when the week is cut to the period
function weekText(week) {
  return `${shortDate(week.week_start)} – ${shortDate(week.week_end)}${week.is_partial ? " (part week)" : ""}`;
}

// "05 Oct" → "05" and "Oct" (the week's Monday)
const dayOf = (week) => week.week_label.split(" ")[0];
const monthOf = (week) => week.week_label.split(" ")[1];

// "up" / "down" / "flat": colours the net figures (more infections = up, rose)
function netTone(value) {
  return value > 0 ? "up" : value < 0 ? "down" : "flat";
}

// A round top for the scale, always even so the middle gridline is a whole number: 7 → 8, 11 → 12, 23 → 30, 255 → 300
function niceMax(value) {
  if (value <= 10) return Math.max(2, 2 * Math.ceil(value / 2));
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].find((s) => s * power >= value);
  return Math.round(step * power);
}

export default function InfectionMovementChart({ weeks, periodText, loading, error }) {
  const [hovered, setHovered] = useState(null);   // the week_start under the pointer

  const totalNew = weeks.reduce((sum, week) => sum + week.new_infections, 0);
  const totalResolved = weeks.reduce((sum, week) => sum + week.resolved_infections, 0);
  const totalNet = totalNew - totalResolved;

  // Both halves share one scale, so a new bar and a resolved bar of the same height mean the same count
  // (1.12 leaves room for the number at the end of the tallest bar, so it never sits on the axis line)
  const largest = Math.max(1, ...weeks.map((week) => Math.max(week.new_infections, week.resolved_infections)));
  const top = niceMax(largest * 1.12);
  const ticks = [top, top / 2, 0, -top / 2, -top];   // the scale's labels, top to bottom
  const percent = (value) => `${(value / top) * 50}%`; // a count as a share of the plot's height (each half = 50%)

  // The month's name goes under its first week only. On long periods a month with a single week at the start is
  // left out, so its name never runs into the next one.
  const startsMonth = (index) => {
    const isFirst = index === 0 || monthOf(weeks[index]) !== monthOf(weeks[index - 1]);
    const nextIsNew = index + 1 < weeks.length && monthOf(weeks[index + 1]) !== monthOf(weeks[index]);
    return isFirst && !(weeks.length > 16 && nextIsNew);
  };

  // Very long periods (over 30 weeks): only the month names; hovering a week still shows its dates and numbers
  const showNumbers = weeks.length <= 30;
  const delay = (index) => index * Math.min(1, 10 / weeks.length);   // the last bar never starts much later than the first

  // Grow the bars from the centre line whenever the data changes (two frames after drawing them at 0)
  const drawing = useMemo(() => ({}), [weeks]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [grownFor, setGrownFor] = useState(null);
  const grown = grownFor === drawing;
  useEffect(() => {
    let inner;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setGrownFor(drawing)); });
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
  }, [drawing]);

  let content;
  if (loading) content = <p className="occ-none">Loading infection movement…</p>;
  else if (error) content = <p className="occ-none">Could not load infection movement ({error}).</p>;
  else if (weeks.length === 0) content = <p className="occ-none">No weeks in this period.</p>;
  else content = (
    <div className="in-move__chart">
      {/* the scale: counts above the line are new, below are resolved */}
      <div className="in-move__axis" aria-hidden="true">
        {ticks.map((tick) => <span key={tick} style={{ top: `${50 - (tick / top) * 50}%` }}>{Math.abs(tick).toLocaleString()}</span>)}
      </div>

      <div className="in-move__plot" role="img"
        aria-label={`New and resolved infections per week: ${weeks.map((week) =>
          `${weekText(week)} ${week.new_infections} new, ${week.resolved_infections} resolved`).join("; ")}`}>
        {ticks.map((tick) => (
          <span key={tick} className={`in-move__grid${tick === 0 ? " in-move__grid--zero" : ""}`}
            style={{ top: `${50 - (tick / top) * 50}%` }} aria-hidden="true" />
        ))}

        {weeks.map((week, index) => (
          <div key={week.week_start} className={`in-move__col${hovered === week.week_start ? " is-hover" : ""}${grown ? " is-in" : ""}`}
            style={{ "--i": delay(index) }}
            onMouseEnter={() => setHovered(week.week_start)} onMouseLeave={() => setHovered(null)}>
            <span className="in-move__bar in-move__bar--new" style={{ height: grown ? percent(week.new_infections) : 0 }}>
              {showNumbers && week.new_infections > 0 && <em>{week.new_infections.toLocaleString()}</em>}
            </span>
            <span className="in-move__bar in-move__bar--resolved" style={{ height: grown ? percent(week.resolved_infections) : 0 }}>
              {showNumbers && week.resolved_infections > 0 && <em>{week.resolved_infections.toLocaleString()}</em>}
            </span>

            {hovered === week.week_start && (
              <div className={`in-tip${index >= weeks.length / 2 ? " in-tip--left" : ""}`} role="tooltip">
                <b>{weekText(week)}</b>
                <span><i className="in-key in-key--new" />New <em>{week.new_infections.toLocaleString()}</em></span>
                <span><i className="in-key in-key--resolved" />Resolved <em>{week.resolved_infections.toLocaleString()}</em></span>
                <span className={`in-tip__net in-move__net--${netTone(week.net_movement)}`}>Net <em>{signed(week.net_movement)}</em></span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* under the plot: each week's Monday (the day, with the month's name where it starts) and its net movement */}
      <div className="in-move__rowheads" aria-hidden="true">
        <span>{showNumbers ? "Week of" : "Month"}</span>
        {showNumbers && <span className="in-move__nethead">Net</span>}
      </div>
      <div className="in-move__labels">
        {weeks.map((week, index) => (
          <div key={week.week_start} className={`in-move__label${hovered === week.week_start ? " is-hover" : ""}`}>
            {showNumbers && <span className="in-move__day">{dayOf(week)}</span>}
            <span className="in-move__month">{startsMonth(index) ? monthOf(week) : "\u00a0"}</span>
            {showNumbers && (
              <span className={`in-move__net in-move__net--${netTone(week.net_movement)}`}>{signed(week.net_movement)}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const NetIcon = totalNet > 0 ? ArrowUpRight : totalNet < 0 ? ArrowDownRight : Minus;

  return (
    <section className="occ-card occ-list in-panel in-move" aria-label="Infection movement">
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title"><Activity size={16} aria-hidden="true" /> Infection movement</h2>
          <p>New vs resolved infections each week (Monday – Sunday) · {periodText}</p>
        </div>
        <div className="in-move__totals">
          <span className="in-move__total"><i className="in-key in-key--new" />New <b>{totalNew.toLocaleString()}</b></span>
          <span className="in-move__total"><i className="in-key in-key--resolved" />Resolved <b>{totalResolved.toLocaleString()}</b></span>
          <span className={`in-move__total in-move__total--net in-move__net--${netTone(totalNet)}`}>
            <NetIcon size={14} aria-hidden="true" />Net <b>{signed(totalNet)}</b>
          </span>
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>Above the line: started that week. Below: cleared that week. Net = new − resolved.</span>
      </div>
    </section>
  );
}
