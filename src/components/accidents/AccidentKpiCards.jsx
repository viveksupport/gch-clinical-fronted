// AccidentKpiCards.jsx
// The four cards at the top of the Accidents page, from POST /clinical/accident_kpi (data).
// Same look as the Occupancy / Wound cards (the .occ-kpi classes in Occupancy.css).
//
// Props:
//   kpi = { total_accidents, unwitnessed_falls, emergency_escalations, repeat_fallers, ... }

import { Ambulance, EyeOff, Repeat, Siren } from "lucide-react";

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// share of total as a whole percentage, for the cards' notes
function share(part, total) {
  return total ? Math.round(((part ?? 0) / total) * 100) : 0;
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

export default function AccidentKpiCards({ kpi }) {
  if (!kpi) return null;   // no reply yet: show no cards rather than zeros

  const total = kpi.total_accidents;

  // [label, value, note, icon, colour]
  const cards = [
    ["Total accidents", niceNumber(total), "Logged in period", <Siren size={17} />, "teal"],
    ["Unwitnessed falls", niceNumber(kpi.unwitnessed_falls), `${share(kpi.unwitnessed_falls, total)}% of accidents`,
      <EyeOff size={17} />, kpi.unwitnessed_falls > 0 ? "amber" : "green"],
    ["Emergency escalations", niceNumber(kpi.emergency_escalations), "999 / 111 call or hospital transfer",
      <Ambulance size={17} />, kpi.emergency_escalations > 0 ? "red" : "green"],
    ["Repeat fallers", niceNumber(kpi.repeat_fallers), "Residents with more than one accident",
      <Repeat size={17} />, kpi.repeat_fallers > 0 ? "red" : "green"],
  ];

  return (
    <section className="occ-kpis ac-kpis" aria-label="Accident figures">
      {cards.map(([label, value, note, icon, colour]) => (
        <KpiCard key={label} label={label} value={value} note={note} icon={icon} colour={colour} />
      ))}
    </section>
  );
}
