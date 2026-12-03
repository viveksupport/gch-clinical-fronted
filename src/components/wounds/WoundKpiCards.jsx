// WoundKpiCards.jsx
// The six cards at the top of the Wound Summary page, from the API's kpi_count.
// Same look as the Occupancy cards (the .occ-kpi classes in Occupancy.css).
//
// Props:
//   kpi = the reply's kpi_count: { active_wounds, new_wounds, closed_wounds, open_wounds, pressure_injuries,
//         acquired_in_home, avg_days_to_close, overdue_reviews }

import { AlarmClock, Bandage, CircleCheck, Hourglass, Layers, PlusCircle } from "lucide-react";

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
    ["New wounds", niceNumber(kpi.new_wounds), "Recorded in period", <PlusCircle size={17} />, "blue"],
    ["Closed wounds", niceNumber(kpi.closed_wounds), "Closed in period", <CircleCheck size={17} />, "green"],
    ["Pressure injuries", niceNumber(kpi.pressure_injuries), `${niceNumber(kpi.acquired_in_home)} acquired in home`, <Layers size={17} />, "amber"],
    ["Avg days to close", avgDays, "Wounds closed in period", <Hourglass size={17} />, "grey"],
    ["Overdue reviews", niceNumber(kpi.overdue_reviews), "Open wounds past review date", <AlarmClock size={17} />,
      kpi.overdue_reviews > 0 ? "red" : "green"],
  ];

  return (
    <section className="occ-kpis wd-kpis" aria-label="Wound figures">
      {cards.map(([label, value, note, icon, colour]) => (
        <KpiCard key={label} label={label} value={value} note={note} icon={icon} colour={colour} />
      ))}
    </section>
  );
}
