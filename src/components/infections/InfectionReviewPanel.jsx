// InfectionReviewPanel.jsx
// "Reviews": the open infections' next review, overdue vs upcoming, laid out top to bottom:
//   1. a ring split overdue / upcoming, with the review compliance in the middle
//      (compliance = the share of reviews NOT overdue, i.e. upcoming ÷ all with a review date)
//   2. two legend rows: Overdue and Upcoming, each with its count and share
//   3. when any are overdue, a short note saying how many need reviewing now
// The numbers come from POST /clinical/infection_breakdown → review_count:
//   overdue  = the review date has passed (the same rule as the Overdue reviews card)
//   upcoming = the review date is still to come
//   only open infections count; one with no review date counts in neither
//
// Props:
//   counts = { due_review, upcoming_review }, or null while loading
//   loading, error = from useInfectionBreakdown

import { AlarmClock, CalendarClock, ClipboardList, TriangleAlert } from "lucide-react";

const SIZE = 180;                          // the ring's box (viewBox), centre at SIZE / 2
const RADIUS = 76;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = STROKE + 6;                    // the space between the two arcs (round ends reach STROKE / 2 past each end)

// share of total as a whole percentage
function share(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

// The ring: overdue arc first (from 12 o'clock, clockwise), then upcoming, with rounded ends and a clear gap.
// In the middle: the compliance percentage.
function Ring({ due, upcoming }) {
  const total = due + upcoming;
  const both = due > 0 && upcoming > 0;
  const dueLength = total ? (due / total) * CIRCUMFERENCE : 0;
  const upLength = total ? CIRCUMFERENCE - dueLength : 0;
  // Each arc is drawn GAP shorter (when both show) and starts GAP / 2 in, so the gaps sit evenly between them
  const arc = (length) => Math.max(0.01, length - (both ? GAP : 0));
  const start = both ? GAP / 2 : 0;
  const centre = SIZE / 2;
  return (
    <svg className="in-ring" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img"
      aria-label={`${due} overdue and ${upcoming} upcoming reviews; ${share(upcoming, total)}% on time`}>
      <circle className="in-ring__track" cx={centre} cy={centre} r={RADIUS} />
      {due > 0 && (
        <circle className="in-ring__arc in-ring__arc--due" cx={centre} cy={centre} r={RADIUS}
          strokeDasharray={`${arc(dueLength)} ${CIRCUMFERENCE}`} strokeDashoffset={-start} />
      )}
      {upcoming > 0 && (
        <circle className="in-ring__arc in-ring__arc--up" cx={centre} cy={centre} r={RADIUS}
          strokeDasharray={`${arc(upLength)} ${CIRCUMFERENCE}`} strokeDashoffset={-(dueLength + start)} />
      )}
      <text x={centre} y={centre + 4} className="in-ring__value">{share(upcoming, total)}%</text>
      <text x={centre} y={centre + 24} className="in-ring__label">ON TIME</text>
    </svg>
  );
}

export default function InfectionReviewPanel({ counts, loading, error }) {
  let content;
  if (loading) content = <p className="occ-none">Loading reviews…</p>;
  else if (error) content = <p className="occ-none">Could not load reviews ({error}).</p>;
  else if (!counts || counts.due_review + counts.upcoming_review === 0) {
    content = <p className="occ-none">No open infections with a review date.</p>;
  } else {
    const due = counts.due_review;
    const upcoming = counts.upcoming_review;
    const total = due + upcoming;
    content = (
      <div className="in-rev__body">
        <Ring due={due} upcoming={upcoming} />

        <div className="in-rev__summary">
          <b>{total.toLocaleString()}</b> open infections have a review date
        </div>

        <ul className="in-rev__legend">
          <li className="in-rev__item in-rev__item--due">
            <span className="in-rev__name"><i aria-hidden="true" /><AlarmClock size={14} aria-hidden="true" />Overdue</span>
            <b>{due.toLocaleString()}</b>
            <span className="in-rev__share">{share(due, total)}%</span>
          </li>
          <li className="in-rev__item in-rev__item--up">
            <span className="in-rev__name"><i aria-hidden="true" /><CalendarClock size={14} aria-hidden="true" />Upcoming</span>
            <b>{upcoming.toLocaleString()}</b>
            <span className="in-rev__share">{share(upcoming, total)}%</span>
          </li>
        </ul>

        {due > 0 && (
          <p className="in-rev__note">
            <TriangleAlert size={14} aria-hidden="true" />
            {due.toLocaleString()} {due === 1 ? "infection is" : "infections are"} past the review date and need reviewing now.
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="occ-card occ-list in-panel in-rev" aria-label="Reviews of open infections">
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title"><ClipboardList size={16} aria-hidden="true" /> Reviews</h2>
          <p>Open infections by their next review date</p>
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>On time = review date not yet passed. Open infections only.</span>
      </div>
    </section>
  );
}
