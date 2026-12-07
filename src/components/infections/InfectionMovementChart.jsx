// InfectionMovementChart.jsx
// "Infection movement": one column per month of the period on a shared scale, split by a centre line.
//   above the line = new infections (started that month), rose
//   below the line = resolved infections (cleared that month), teal
//   under each month = net movement (new − resolved): rose when infections grew, teal when they fell
// A scale on the left with light gridlines; hovering a month highlights it and shows its numbers beside it.
// The bars grow out from the centre line whenever the data changes (no animation for reduced-motion users).
// The totals for the whole period sit in the card's head.
// The numbers come from POST /clinical/infection_breakdown → infection_net_movement.
//
// Props:
//   months     = [{ month, month_label, new_infections, resolved_infections, net_movement }], oldest first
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

// "up" / "down" / "flat": colours the net figures (more infections = up, rose)
function netTone(value) {
  return value > 0 ? "up" : value < 0 ? "down" : "flat";
}

// A round top for the scale: 7 → 10, 23 → 25, 255 → 400, 359 → 400, 420 → 500
function niceMax(value) {
  if (value <= 5) return 5;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 4, 5, 10].find((s) => s * power >= value);
  return step * power;
}

export default function InfectionMovementChart({ months, periodText, loading, error }) {
  const [hovered, setHovered] = useState(null);   // the month key under the pointer

  const totalNew = months.reduce((sum, m) => sum + m.new_infections, 0);
  const totalResolved = months.reduce((sum, m) => sum + m.resolved_infections, 0);
  const totalNet = totalNew - totalResolved;

  // Both halves share one scale, so a new bar and a resolved bar of the same height mean the same count
  const top = niceMax(Math.max(1, ...months.map((m) => Math.max(m.new_infections, m.resolved_infections))));
  const ticks = [top, top / 2, 0, -top / 2, -top];   // the scale's labels, top to bottom
  const percent = (value) => `${(value / top) * 50}%`; // a count as a share of the plot's height (each half = 50%)

  // Grow the bars from the centre line whenever the data changes (two frames after drawing them at 0)
  const drawing = useMemo(() => ({}), [months]);   // eslint-disable-line react-hooks/exhaustive-deps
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
  else if (months.length === 0) content = <p className="occ-none">No months in this period.</p>;
  else content = (
    <div className="in-move__chart">
      {/* the scale: counts above the line are new, below are resolved */}
      <div className="in-move__axis" aria-hidden="true">
        {ticks.map((tick) => <span key={tick} style={{ top: `${50 - (tick / top) * 50}%` }}>{Math.abs(tick).toLocaleString()}</span>)}
      </div>

      <div className="in-move__plot" role="img"
        aria-label={`New and resolved infections per month: ${months.map((m) =>
          `${m.month_label} ${m.new_infections} new, ${m.resolved_infections} resolved`).join("; ")}`}>
        {ticks.map((tick) => (
          <span key={tick} className={`in-move__grid${tick === 0 ? " in-move__grid--zero" : ""}`}
            style={{ top: `${50 - (tick / top) * 50}%` }} aria-hidden="true" />
        ))}

        {months.map((m, index) => (
          <div key={m.month} className={`in-move__col${hovered === m.month ? " is-hover" : ""}${grown ? " is-in" : ""}`}
            style={{ "--i": index }}
            onMouseEnter={() => setHovered(m.month)} onMouseLeave={() => setHovered(null)}>
            <span className="in-move__bar in-move__bar--new" style={{ height: grown ? percent(m.new_infections) : 0 }}>
              {m.new_infections > 0 && <em>{m.new_infections.toLocaleString()}</em>}
            </span>
            <span className="in-move__bar in-move__bar--resolved" style={{ height: grown ? percent(m.resolved_infections) : 0 }}>
              {m.resolved_infections > 0 && <em>{m.resolved_infections.toLocaleString()}</em>}
            </span>

            {hovered === m.month && (
              <div className={`in-tip${index >= months.length / 2 ? " in-tip--left" : ""}`} role="tooltip">
                <b>{m.month_label}</b>
                <span><i className="in-key in-key--new" />New <em>{m.new_infections.toLocaleString()}</em></span>
                <span><i className="in-key in-key--resolved" />Resolved <em>{m.resolved_infections.toLocaleString()}</em></span>
                <span className={`in-tip__net in-move__net--${netTone(m.net_movement)}`}>Net <em>{signed(m.net_movement)}</em></span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* under the plot: each month's name and its net movement */}
      <div className="in-move__labels">
        {months.map((m) => (
          <div key={m.month} className={`in-move__label${hovered === m.month ? " is-hover" : ""}`}>
            <span className="in-move__month">{m.month_label}</span>
            <span className={`in-move__net in-move__net--${netTone(m.net_movement)}`}>{signed(m.net_movement)}</span>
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
          <p>New vs resolved infections each month · {periodText}</p>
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
        <span>Above the line: started that month. Below: cleared that month. Net = new − resolved.</span>
      </div>
    </section>
  );
}
