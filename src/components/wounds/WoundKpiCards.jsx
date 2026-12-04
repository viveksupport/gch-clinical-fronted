// WoundKpiCards.jsx
// The ten cards at the top of the Wound Summary page, from the API's kpi_count (two rows of five).
// Same look as the Occupancy cards (the .occ-kpi classes in Occupancy.css).
//
// Props:
//   kpi = the reply's kpi_count: { active_wounds, new_wounds, closed_wounds, open_wounds,
//         residents_with_open_wounds, open_pressure_injuries, reportable_pressure_injuries, reportable_overdue_reviews, avg_days_to_close, overdue_reviews }

import { AlarmClock, Bandage, CircleCheck, CircleDot, Hourglass, Layers, PlusCircle, TriangleAlert, Users } from "lucide-react";

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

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

export default function WoundKpiCards({ kpi }) {
  if (!kpi) return null;   // the API sent no kpi_count: show no cards rather than zeros

  const avgDays = kpi.avg_days_to_close == null ? "—" : `${kpi.avg_days_to_close.toFixed(1)} days`;

  // [label, value, note, icon, colour]
  const cards = [
    ["Wounds in period", niceNumber(kpi.active_wounds), `${niceNumber(kpi.open_wounds)} still open`, <Bandage size={17} />, "teal"],
    ["Open wounds", niceNumber(kpi.open_wounds), "Still open now", <CircleDot size={17} />, "red"],
    ["Residents with open wounds", niceNumber(kpi.residents_with_open_wounds), "At least one open wound", <Users size={17} />, "blue"],
    ["New wounds", niceNumber(kpi.new_wounds), "Recorded in period", <PlusCircle size={17} />, "blue"],
    ["Closed wounds", niceNumber(kpi.closed_wounds), "Closed in period", <CircleCheck size={17} />, "green"],
    ["Open pressure injuries", niceNumber(kpi.open_pressure_injuries), "Pressure injuries still open now", <Layers size={17} />,
      kpi.open_pressure_injuries > 0 ? "red" : "green"],
    ["Reportable pressure injuries", niceNumber(kpi.reportable_pressure_injuries), "Open: Category III, IV or Unstageable",
      <TriangleAlert size={17} />, kpi.reportable_pressure_injuries > 0 ? "red" : "green"],
    ["Reportable overdue reviews", niceNumber(kpi.reportable_overdue_reviews), "Open reportable, past review date",
      <AlarmClock size={17} />, kpi.reportable_overdue_reviews > 0 ? "red" : "green"],
    ["Avg days to close", avgDays, "Wounds closed in period", <Hourglass size={17} />, "grey"],
    ["Overdue reviews", niceNumber(kpi.overdue_reviews), "Open wounds past review date", <AlarmClock size={17} />,
      kpi.overdue_reviews > 0 ? "red" : "green"],
  ];

  return (
    <section className="occ-kpis wd-kpis wd-kpis--summary" aria-label="Wound figures">
      {cards.map(([label, value, note, icon, colour]) => (
        <KpiCard key={label} label={label} value={value} note={note} icon={icon} colour={colour} />
      ))}
    </section>
  );
}
