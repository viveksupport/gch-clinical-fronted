// InfectionKpiCards.jsx
// The six cards at the top of the Infection Register page, from the API's kpi_count.
// Same look as the Occupancy and Wound cards (the .occ-kpi classes in Occupancy.css).
//
// Props:
//   kpi = the reply's kpi_count: { active_infections, new_infections, cleared_infections, open_infections,
//         acquired_in_home, on_antibiotics, barrier_nursing, avg_days_to_clear, overdue_reviews }

import { AlarmClock, CircleCheck, Pill, PlusCircle, ShieldAlert, ShieldPlus } from "lucide-react";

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

export default function InfectionKpiCards({ kpi }) {
  if (!kpi) return null;   // the API sent no kpi_count: show no cards rather than zeros

  const avgDays = kpi.avg_days_to_clear == null ? "No infections cleared" : `Avg ${kpi.avg_days_to_clear.toFixed(1)} days to clear`;

  // [label, value, note, icon, colour]
  const cards = [
    ["Infections in period", niceNumber(kpi.active_infections), `${niceNumber(kpi.open_infections)} still open`, <ShieldPlus size={17} />, "teal"],
    ["New infections", niceNumber(kpi.new_infections), `${niceNumber(kpi.acquired_in_home)} acquired in home`, <PlusCircle size={17} />, "blue"],
    ["Cleared", niceNumber(kpi.cleared_infections), avgDays, <CircleCheck size={17} />, "green"],
    ["On antibiotics", niceNumber(kpi.on_antibiotics), "Antibiotics during period", <Pill size={17} />, "amber"],
    ["Barrier nursing", niceNumber(kpi.barrier_nursing), "Open infections · isolation", <ShieldAlert size={17} />,
      kpi.barrier_nursing > 0 ? "red" : "grey"],
    ["Overdue reviews", niceNumber(kpi.overdue_reviews), "Open infections past review date", <AlarmClock size={17} />,
      kpi.overdue_reviews > 0 ? "red" : "green"],
  ];

  return (
    <section className="occ-kpis wd-kpis" aria-label="Infection figures">
      {cards.map(([label, value, note, icon, colour]) => (
        <KpiCard key={label} label={label} value={value} note={note} icon={icon} colour={colour} />
      ))}
    </section>
  );
}
