// WoundOriginPanel.jsx
// "Wound origin": where the wounds in the period came from, as three rows with a count, a share and a bar:
//   Pre-existing              pre_existing is true (the resident already had it)
//   Acquired outside service  acquired_outside_service is true (e.g. picked up in hospital)
//   Acquired in service       both are false (it started in the home)
// Sits between the Wound movement chart and Clinical actions on the Executive clinical overview tab.
// The numbers come from POST /clinical/wound_breakdown → wound_origin_count.
// A wound with both flags true counts in both Pre-existing and Acquired outside service, so the rows can add up to
// more than the total.
//
// Props:
//   counts = { total_wounds, pre_existing, acquired_outside_service, acquired_in_service }, or null while loading
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useWoundBreakdown

import { Building2, History, MapPinned, Route } from "lucide-react";

// share of total as a whole percentage
function share(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

// The three rows: the field in counts, the CSS tone, the icon and the words
const ORIGIN_ROWS = [
  { field: "pre_existing", tone: "pre", icon: History, name: "Pre-existing", note: "The resident already had it" },
  { field: "acquired_outside_service", tone: "out", icon: Route, name: "Acquired outside service", note: "e.g. in hospital" },
  { field: "acquired_in_service", tone: "in", icon: Building2, name: "Acquired in service", note: "Started in the home" },
];

export default function WoundOriginPanel({ counts, periodText, loading, error }) {
  let content;
  if (loading) content = <p className="occ-none">Loading wound origin…</p>;
  else if (error) content = <p className="occ-none">Could not load wound origin ({error}).</p>;
  else if (!counts || counts.total_wounds === 0) content = <p className="occ-none">No wounds in this period.</p>;
  else {
    const total = counts.total_wounds;
    content = (
      <div className="wd-org__body">
        <div className="wd-org__total">
          <span>Wounds in the period</span>
          <b>{total.toLocaleString()}</b>
        </div>

        <ul className="wd-org__rows">
          {ORIGIN_ROWS.map(({ field, tone, icon: Icon, name, note }) => {
            const count = counts[field];
            const percent = share(count, total);
            return (
              <li key={field} className={`wd-org__row wd-org__row--${tone}`}
                aria-label={`${name}: ${count.toLocaleString()} wounds, ${percent}%`}>
                <span className="wd-org__icon" aria-hidden="true"><Icon size={15} /></span>
                <span className="wd-org__name"><strong>{name}</strong><small>{note}</small></span>
                <span className="wd-org__count"><b>{count.toLocaleString()}</b><span>{percent}%</span></span>
                <span className="wd-org__bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <section className="occ-card occ-list wd-org" aria-label="Wound origin">
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><MapPinned size={16} aria-hidden="true" /> Wound origin</h2>
          <p>Pre-existing, acquired outside service or in service · {periodText}</p>
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>Every wound in the period. A wound can be both pre-existing and from outside service.</span>
      </div>
    </section>
  );
}
