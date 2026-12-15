// CqcKpiCards.jsx
// The cards at the top of the CQC page: how many homes are shown, then one card per overall rating.
// Inadequate is not shown (no home holds it); add ["Inadequate", "Inadequate", <CircleX size={17} />, "red"]
// back to RATING_CARDS below if that changes.
// Same cards as the other clinical pages (.occ-kpi in Occupancy.css).
//
// Props:
//   homes = the CQC records the filters left: [{ overall_rate, ... }]
//   total = how many homes there are in all (before the filters), for the "x of y" note

import { Building2, CircleCheck, CircleDashed, Star, TriangleAlert } from "lucide-react";
import { NOT_RATED, cleanRate, niceNumber, percentText } from "./cqcFields";

// Each card after the first: [the rating it counts, the card's title, its icon, its colour]
const RATING_CARDS = [
  ["Outstanding", "Outstanding", <Star size={17} />, "teal"],
  ["Good", "Good", <CircleCheck size={17} />, "green"],
  ["Requires improvement", "Requires improvement", <TriangleAlert size={17} />, "amber"],
  [NOT_RATED, "Not rated", <CircleDashed size={17} />, "grey"],
];

function KpiCard({ label, value, note, icon, colour }) {
  return (
    <div className={`occ-kpi occ-kpi--${colour}`}>
      <div className="occ-kpi__top">
        <span className="occ-kpi__label">{label}</span>
        <span className="occ-kpi__icon" aria-hidden="true">{icon}</span>
      </div>
      <div className="occ-kpi__value">{value}</div>
      <div className="occ-kpi__note">{note}</div>
    </div>
  );
}

export default function CqcKpiCards({ homes, total }) {
  // How many of the shown homes have each rating
  const counts = {};
  homes.forEach((home) => {
    const rate = cleanRate(home.overall_rate);
    counts[rate] = (counts[rate] ?? 0) + 1;
  });

  const shown = homes.length;

  return (
    <section className="occ-kpis cq-kpis" aria-label="CQC figures">
      <KpiCard
        label="Total homes"
        value={niceNumber(shown)}
        note={shown === total ? "100.0% of portfolio" : `${percentText(shown, total)} of ${niceNumber(total)} homes`}
        icon={<Building2 size={17} />}
        colour="blue"
      />

      {RATING_CARDS.map(([rate, label, icon, colour]) => (
        <KpiCard
          key={rate}
          label={label}
          value={niceNumber(counts[rate] ?? 0)}
          note={`${percentText(counts[rate] ?? 0, shown)} of homes shown`}
          icon={icon}
          // a rating with no homes is grey rather than shouting a colour for a zero
          colour={counts[rate] ? colour : "grey"}   // Not rated is already grey
        />
      ))}
    </section>
  );
}
