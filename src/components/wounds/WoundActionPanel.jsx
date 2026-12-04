// WoundActionPanel.jsx
// "Clinical actions": the open wounds' next review and next treatment, overdue vs upcoming.
// Four fixed numbers, so a status panel (two blocks: Reviews and Treatments) rather than a bar chart:
// each block shows Overdue and Upcoming as big numbers, and a split bar with the share that is overdue.
// Sits beside the Wound movement chart. The numbers come from POST /clinical/wound_breakdown → review_treatment_count:
//   overdue  = the date has passed (the same rule as the Overdue reviews card)
//   upcoming = the date is still to come
//   only open wounds count; a wound with no date counts in neither
//
// Props:
//   counts = { due_review, upcoming_review, due_treatment, upcoming_treatment }, or null while loading
//   loading, error = from useWoundBreakdown

import { AlarmClock, CalendarClock, ClipboardCheck, Stethoscope } from "lucide-react";

// One block: a title, the two numbers and the split bar
function ActionBlock({ title, icon, due, upcoming }) {
  const total = due + upcoming;
  const duePercent = total > 0 ? Math.round((due / total) * 100) : 0;
  return (
    <div className="wd-act__block">
      <div className="wd-act__block-head">
        <span className="wd-act__block-icon" aria-hidden="true">{icon}</span>
        <h3>{title}</h3>
        <span className="wd-act__total">{total.toLocaleString()} open wounds</span>
      </div>

      <div className="wd-act__figures">
        <div className="wd-act__figure wd-act__figure--due">
          <span className="wd-act__label"><AlarmClock size={13} aria-hidden="true" />Overdue</span>
          <b>{due.toLocaleString()}</b>
        </div>
        <div className="wd-act__figure wd-act__figure--upcoming">
          <span className="wd-act__label"><CalendarClock size={13} aria-hidden="true" />Upcoming</span>
          <b>{upcoming.toLocaleString()}</b>
        </div>
      </div>

      <div className="wd-act__meter" role="img" aria-label={`${duePercent}% overdue, ${100 - duePercent}% upcoming`}>
        <span className="wd-act__meter-due" style={{ width: `${duePercent}%` }} />
        <span className="wd-act__meter-upcoming" style={{ width: `${100 - duePercent}%` }} />
      </div>
      <p className="wd-act__note"><b>{duePercent}%</b> overdue</p>
    </div>
  );
}

export default function WoundActionPanel({ counts, loading, error }) {
  let content;
  if (loading) content = <p className="occ-none">Loading clinical actions…</p>;
  else if (error) content = <p className="occ-none">Could not load clinical actions ({error}).</p>;
  else if (!counts) content = <p className="occ-none">No open wounds to show.</p>;
  else content = (
    <div className="wd-act__blocks">
      <ActionBlock title="Reviews" icon={<ClipboardCheck size={16} />} due={counts.due_review} upcoming={counts.upcoming_review} />
      <ActionBlock title="Treatments" icon={<Stethoscope size={16} />} due={counts.due_treatment} upcoming={counts.upcoming_treatment} />
    </div>
  );

  return (
    <section className="occ-card occ-list wd-act" aria-label="Clinical actions for open wounds">
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><ClipboardCheck size={16} aria-hidden="true" /> Clinical actions</h2>
          <p>Open wounds by their next review and treatment date</p>
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>Overdue = the date has passed. Open wounds only.</span>
      </div>
    </section>
  );
}
