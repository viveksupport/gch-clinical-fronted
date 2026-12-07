// InfectionKpiCards.jsx
// The ten cards at the top of the Infection Register page, from the API's kpi_count, in two full rows
// (the .occ-kpis grid in Occupancy.css, laid out by .in-kpis in Infections.css: six cards, then four a little wider):
//   row 1, how many:       Total in period · Active now · Resolved · Residents infected · Avg days to resolve ·
//                          Antibiotics (started a course: finished or still going)
//   row 2, what to act on: Overdue reviews · Barrier nursing · Prolonged (over 14 days) ·
//                          Respiratory & UTI (the two counts side by side in one card)
//
// Props:
//   kpi = the reply's kpi_count: { total_infections, active_infections, resolved_infections, residents_infected,
//         overdue_reviews, avg_days_to_resolve, barrier_nursing, respiratory_infections, uti_infections,
//         prolonged_infections, new_infections, acquired_in_home, antibiotic_infections }

import {
  AlarmClock, Bed, CircleCheck, Hourglass, Pill, ShieldAlert, ShieldPlus, Stethoscope, Timer, Users,
} from "lucide-react";

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// part of total as "34%" ("0%" when there is no total)
function share(part, total) {
  return total ? `${Math.round(((part ?? 0) / total) * 100)}%` : "0%";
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

// Respiratory & UTI: one card, the same size as the others. The two counts sit side by side, each with its share of all
// infections; the note gives the two together.
function RespiratoryUtiCard({ respiratory, uti, total }) {
  const both = (respiratory ?? 0) + (uti ?? 0);
  return (
    <div className="occ-kpi occ-kpi--blue">
      <div className="occ-kpi__top">
        <span className="occ-kpi__label">Respiratory &amp; UTI</span>
        <span className="occ-kpi__icon" aria-hidden="true"><Stethoscope size={17} /></span>
      </div>
      <div className="in-kpi-split__values">
        <div>
          <div className="occ-kpi__value">{niceNumber(respiratory)}</div>
          <div className="in-kpi-split__name">Respiratory <span>{share(respiratory, total)}</span></div>
        </div>
        <div>
          <div className="occ-kpi__value">{niceNumber(uti)}</div>
          <div className="in-kpi-split__name">UTI <span>{share(uti, total)}</span></div>
        </div>
      </div>
      <div className="occ-kpi__note">{niceNumber(both)} together · {share(both, total)} of infections</div>
    </div>
  );
}

export default function InfectionKpiCards({ kpi }) {
  if (!kpi) return null;   // the API sent no kpi_count: show no cards rather than zeros

  const total = kpi.total_infections ?? 0;
  const avgDays = kpi.avg_days_to_resolve == null ? "—" : `${kpi.avg_days_to_resolve.toFixed(1)} days`;

  // [label, value, note, icon, colour]
  const cards = [
    // ---- row 1: how many ----
    ["Total infections", niceNumber(total), `${niceNumber(kpi.new_infections)} new · ${niceNumber(kpi.acquired_in_home)} acquired in home`,
      <ShieldPlus size={17} />, "teal"],
    ["Active infections", niceNumber(kpi.active_infections), "Still open now", <Bed size={17} />,
      kpi.active_infections > 0 ? "amber" : "green"],
    ["Resolved", niceNumber(kpi.resolved_infections), "Cleared in period", <CircleCheck size={17} />, "green"],
    ["Residents infected", niceNumber(kpi.residents_infected), "With an active infection now", <Users size={17} />, "blue"],
    ["Avg days to resolve", avgDays, "Infections cleared in period", <Hourglass size={17} />, "grey"],
    ["Antibiotics", niceNumber(kpi.antibiotic_infections), `${share(kpi.antibiotic_infections, total)} of infections · finished or ongoing`,
      <Pill size={17} />, "amber"],
    // ---- row 2: what to act on ----
    ["Overdue reviews", niceNumber(kpi.overdue_reviews), "Active, past next review date", <AlarmClock size={17} />,
      kpi.overdue_reviews > 0 ? "red" : "green"],
    ["Barrier nursing", niceNumber(kpi.barrier_nursing), "Reportable · needed isolation", <ShieldAlert size={17} />,
      kpi.barrier_nursing > 0 ? "red" : "grey"],
    ["Prolonged", niceNumber(kpi.prolonged_infections), "Over 14 days to resolve", <Timer size={17} />,
      kpi.prolonged_infections > 0 ? "amber" : "green"],
  ];

  return (
    <section className="occ-kpis in-kpis" aria-label="Infection figures">
      {cards.map(([label, value, note, icon, colour]) => (
        <KpiCard key={label} label={label} value={value} note={note} icon={icon} colour={colour} />
      ))}
      <RespiratoryUtiCard respiratory={kpi.respiratory_infections} uti={kpi.uti_infections} total={total} />
    </section>
  );
}
