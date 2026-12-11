// AccidentBreakdownPanels.jsx
// Three panels side by side under the Accidents KPI cards, from POST /clinical/accident_kpi (data):
//   Injury outcome                  injury_outcome:              major / minor / none
//   Fall classification             fall_classification:         unwitnessed / witnessed / controlled
//   Clinical & emergency response   clinical_emergency_response: hospital transfer / 999 / 111
// Each row has a count, its share of all accidents in the period and a bar. The rows use the
// "Wound origin" look (the .wd-org classes in Wounds.css) with the Accidents tones (.ac-tone--* in Accidents.css).
//
// Props:
//   kpi = the reply's data (see useAccidentKpi)
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under each title

import {
  Activity, Ambulance, Bandage, CircleCheck, EyeOff, Eye, HeartPulse, Hospital, PhoneCall, ShieldCheck,
  TriangleAlert,
} from "lucide-react";

// share of total as a whole percentage
function share(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

// One panel per object in the reply: the object's name, the title, its icon and its rows.
// Each row: the field in that object, the CSS tone, the icon and the words.
const PANELS = [
  {
    key: "injury_outcome", title: "Injury outcome", icon: Bandage, note: "How badly the resident was hurt",
    rows: [
      { field: "major_injury", tone: "bad", icon: TriangleAlert, name: "Major injury", hint: "Fracture, head wound, laceration…" },
      { field: "minor_injury", tone: "warn", icon: Bandage, name: "Minor injury", hint: "Bruise, skin tear, graze…" },
      { field: "no_injury", tone: "good", icon: CircleCheck, name: "No injury", hint: "No injury found" },
    ],
  },
  {
    key: "fall_classification", title: "Fall classification", icon: Activity, note: "Who saw the fall",
    rows: [
      { field: "unwitnessed_fall", tone: "warn", icon: EyeOff, name: "Unwitnessed fall", hint: "Found on the floor" },
      { field: "witnessed_fall", tone: "info", icon: Eye, name: "Witnessed fall", hint: "Staff saw it happen" },
      { field: "controlled_fall", tone: "good", icon: ShieldCheck, name: "Controlled fall", hint: "Lowered to the floor by staff" },
    ],
  },
  {
    key: "clinical_emergency_response", title: "Clinical & emergency response", icon: HeartPulse, note: "What was done after",
    rows: [
      { field: "hospital_transfer", tone: "bad", icon: Hospital, name: "Hospital transfer", hint: "Taken to hospital" },
      { field: "emergency_999", tone: "bad", icon: Ambulance, name: "999 call", hint: "Emergency services called" },
      { field: "emergency_111", tone: "warn", icon: PhoneCall, name: "111 call", hint: "NHS 111 called" },
    ],
  },
];

function BreakdownPanel({ panel, counts, total, periodText }) {
  const { title, icon: TitleIcon, note, rows } = panel;
  return (
    <section className="occ-card occ-list wd-org ac-bd" aria-label={title}>
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><TitleIcon size={16} aria-hidden="true" /> {title}</h2>
          <p>{note} · {periodText}</p>
        </div>
      </div>

      {total === 0 ? <p className="occ-none">No accidents in this period.</p> : (
        <div className="wd-org__body">
          <ul className="wd-org__rows">
            {rows.map(({ field, tone, icon: Icon, name, hint }) => {
              const count = counts?.[field] ?? 0;
              const percent = share(count, total);
              return (
                <li key={field} className={`wd-org__row ac-tone--${tone}`}
                  aria-label={`${name}: ${count.toLocaleString()} accidents, ${percent}%`}>
                  <span className="wd-org__icon" aria-hidden="true"><Icon size={15} /></span>
                  <span className="wd-org__name"><strong>{name}</strong><small>{hint}</small></span>
                  <span className="wd-org__count"><b>{count.toLocaleString()}</b><span>{percent}%</span></span>
                  <span className="wd-org__bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="occ-card-foot">
        <span>Share of all <strong>{total.toLocaleString()}</strong> accidents in the period.</span>
      </div>
    </section>
  );
}

export default function AccidentBreakdownPanels({ kpi, periodText }) {
  if (!kpi) return null;
  return (
    <div className="ac-bd-row">
      {PANELS.map((panel) => (
        <BreakdownPanel key={panel.key} panel={panel} counts={kpi[panel.key]} total={kpi.total_accidents}
          periodText={periodText} />
      ))}
    </div>
  );
}
