// InfectionAdmissionPanel.jsx
// "Infection admission origin": the infections in the period split by where they were caught, laid out top to bottom:
//   1. the total infections in the period
//   2. two big count figures side by side: Present on admission and Acquired in care, each with its share
//   3. a split bar: the two counts as parts of one bar, in proportion
//   4. when any were acquired in care, a short note saying how many were caught in the home
// It sits beside InfectionResolutionChart on the "Outcome & resolution" tab. It uses its own colours (amber / teal)
// and big figures instead of a ring, so it is easy to tell apart from the Reviews panel (InfectionReviewPanel.jsx).
// The numbers come from POST /clinical/infection_outcome → admission_origin:
//   present_on_admission = acquired_on_admission is true  (the resident came in with it)
//   acquired_in_care     = acquired_on_admission is false (caught in the home)
//   the two add up to the Total infections card
//
// Props:
//   counts = { present_on_admission, acquired_in_care }, or null while loading
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useInfectionOutcome

import { Building2, Info, LogIn, MapPin } from "lucide-react";

// share of total as a whole percentage
function share(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

// One big count figure: icon, name, the count, its share and a short meaning
function Figure({ tone, icon: Icon, name, count, total, meaning }) {
  return (
    <div className={`in-adm__fig in-adm__fig--${tone}`}>
      <span className="in-adm__fig-name">
        <span className="in-adm__fig-icon" aria-hidden="true"><Icon size={15} /></span>
        {name}
      </span>
      <b className="in-adm__fig-count">{count.toLocaleString()}</b>
      <span className="in-adm__fig-foot">
        <span className="in-adm__pill">{share(count, total)}%</span>
        {meaning}
      </span>
    </div>
  );
}

export default function InfectionAdmissionPanel({ counts, periodText, loading, error }) {
  let content;
  if (loading) content = <p className="occ-none">Loading admission origin…</p>;
  else if (error) content = <p className="occ-none">Could not load admission origin ({error}).</p>;
  else if (!counts || counts.present_on_admission + counts.acquired_in_care === 0) {
    content = <p className="occ-none">No infections in this period.</p>;
  } else {
    const onAdmission = counts.present_on_admission;
    const inCare = counts.acquired_in_care;
    const total = onAdmission + inCare;
    content = (
      <div className="in-adm__body">
        <div className="in-adm__total">
          <span>Total infections</span>
          <b>{total.toLocaleString()}</b>
        </div>

        <div className="in-adm__figs">
          <Figure tone="poa" icon={LogIn} name="Present on admission" count={onAdmission} total={total}
            meaning="came in with it" />
          <Figure tone="care" icon={Building2} name="Acquired in care" count={inCare} total={total}
            meaning="caught in the home" />
        </div>

        <div className="in-adm__split" role="img"
          aria-label={`${onAdmission} present on admission and ${inCare} acquired in care, out of ${total}`}>
          {onAdmission > 0 && (
            <span className="in-adm__seg in-adm__seg--poa" style={{ flexGrow: onAdmission }} />
          )}
          {inCare > 0 && (
            <span className="in-adm__seg in-adm__seg--care" style={{ flexGrow: inCare }} />
          )}
        </div>
        <div className="in-adm__split-key">
          <span><i className="in-adm__key in-adm__key--poa" />On admission {share(onAdmission, total)}%</span>
          <span><i className="in-adm__key in-adm__key--care" />In care {share(inCare, total)}%</span>
        </div>

        {inCare > 0 && (
          <p className="in-adm__note">
            <Info size={14} aria-hidden="true" />
            {inCare.toLocaleString()} {inCare === 1 ? "infection was" : "infections were"} acquired in the home during this period.
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="occ-card occ-list in-panel in-adm" aria-label="Infection admission origin">
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title"><MapPin size={16} aria-hidden="true" /> Infection admission origin</h2>
          <p>Present on admission vs acquired in care · {periodText}</p>
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>Present on admission = the resident came in with it. Acquired in care = caught in the home.</span>
      </div>
    </section>
  );
}
