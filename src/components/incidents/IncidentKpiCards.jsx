// IncidentKpiCards.jsx
// The six cards at the top of the Incidents page, from POST /clinical/incident_kpi (data).
// Same look as the Accidents / Occupancy cards (the .occ-kpi classes in Occupancy.css); six in a row (.ic-kpis).
//
// Props:
//   kpi = { total_incidents, behaviour_aggression, medical, staff_involved, external_escalations, hospital_transfers }

import { Ambulance, Brain, ShieldAlert, Siren, Stethoscope, UserRound } from "lucide-react";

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

export default function IncidentKpiCards({ kpi }) {
  if (!kpi) return null;   // no reply yet: show no cards rather than zeros

  const total = kpi.total_incidents;
  // a card turns `bad` (amber / red) when its count is above 0, green when it is 0
  const tone = (value, bad) => (value > 0 ? bad : "green");

  // [label, value, note, icon, colour]
  const cards = [
    ["Total incidents", niceNumber(total), "Logged in period", <Siren size={17} />, "teal"],
    ["Behaviour & aggression", niceNumber(kpi.behaviour_aggression), `${share(kpi.behaviour_aggression, total)}% · aggression, agitation, damage`,
      <Brain size={17} />, tone(kpi.behaviour_aggression, "amber")],
    ["Medical", niceNumber(kpi.medical), `${share(kpi.medical, total)}% · falls, skin damage, choking`,
      <Stethoscope size={17} />, tone(kpi.medical, "amber")],
    ["Staff involved", niceNumber(kpi.staff_involved), `${share(kpi.staff_involved, total)}% of incidents`,
      <UserRound size={17} />, tone(kpi.staff_involved, "amber")],
    ["External escalations", niceNumber(kpi.external_escalations), "Police, safeguarding or CQC",
      <ShieldAlert size={17} />, tone(kpi.external_escalations, "red")],
    ["Hospital transfers", niceNumber(kpi.hospital_transfers), `${share(kpi.hospital_transfers, total)}% of incidents`,
      <Ambulance size={17} />, tone(kpi.hospital_transfers, "red")],
  ];

  return (
    <section className="occ-kpis ic-kpis" aria-label="Incident figures">
      {cards.map(([label, value, note, icon, colour]) => (
        <KpiCard key={label} label={label} value={value} note={note} icon={icon} colour={colour} />
      ))}
    </section>
  );
}
