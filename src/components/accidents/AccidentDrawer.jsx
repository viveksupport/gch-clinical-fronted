// AccidentDrawer.jsx
// The side panel that slides in from the right when an accident's Injury is clicked in the list:
// the accident laid out like a clinical incident record.
//
//   Header        "Accident / incident record", the reference, the resident and care home, when it was logged
//   Alerts        the findings that need attention (major injury, head strike, 999 / 111, hospital), only when present
//   1 Incident          nature, fall type, location, time of fall
//   2 Injury assessment injury, head strike, pain, mobility after
//   3 Clinical response emergency call, hospital transfer, observations, PRN
//   4 Notifications     nurse / senior, GP, family (a checklist)
//   5 Contributing factors  equipment in use, behaviour
//   6 Narrative         events leading up, action taken, the carer's full note (folded)
//   Footer        logged / submitted / shift / recorded by, and the source (PCS)
//
// Props:
//   accident = the accident to show (one item of the API's data), or null for no panel
//   onClose  = call to close the panel (the X button, a click on the dimmed page, or the Esc key)
//
// It is drawn into <body> (createPortal) so it always sits above the page, whatever the list is inside.

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Ambulance, Check, FileText, Minus, Siren, TriangleAlert, X } from "lucide-react";
import { fullName, initials, niceDate, niceLabel, niceTime } from "./accidentFields";

// The injury's severity wording, as on a clinical form
const SEVERITY = {
  major: "Major injury",
  minor: "Minor injury",
  none: "No injury",
  unknown: "Injury not assessed",
};

// "Not documented": the note doesn't say (clinical records separate "no" from "not recorded")
function NotDocumented() {
  return <span className="acd-nd">Not documented</span>;
}

// Yes / No / Not documented. `alert` = a Yes that is a clinical concern (red); otherwise Yes is plain.
function Finding({ value, alert }) {
  if (value === null || value === undefined) return <NotDocumented />;
  if (!value) return <span className="acd-val acd-val--no">No</span>;
  return <span className={`acd-val ${alert ? "acd-val--alert" : "acd-val--yes"}`}>Yes</span>;
}

// A text value, or "Not documented" when empty / "not_recorded"
function Text({ value, label = true }) {
  if (!value || value === "not_recorded") return <NotDocumented />;
  return <span className="acd-val">{label ? niceLabel(value) : value}</span>;
}

// One row of a section: the field name on the left, the finding on the right
function Row({ label, children }) {
  return (
    <div className="acd-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

// A numbered section, like a part of a paper incident form
function Section({ number, title, children }) {
  return (
    <section className="acd-sec">
      <h3><span className="acd-sec__no">{number}</span>{title}</h3>
      {children}
    </section>
  );
}

// One notification line: ✓ informed / ✕ not documented as informed
function Notified({ label, value }) {
  const Icon = value ? Check : Minus;
  return (
    <li className={value ? "is-done" : undefined}>
      <span className="acd-check" aria-hidden="true"><Icon size={12} strokeWidth={3} /></span>
      <span>{label}</span>
      <em>{value ? "Informed" : "Not documented"}</em>
    </li>
  );
}

// The findings that need attention, as a short list of alerts (none = no alerts strip)
function alertsFor(a) {
  const alerts = [];
  if (a.injury === "major") alerts.push({ key: "major", icon: TriangleAlert, text: "Major injury" });
  if (a.head_strike) alerts.push({ key: "head", icon: TriangleAlert, text: "Head strike reported" });
  if (a.emergency_call) alerts.push({ key: "call", icon: Siren, text: `${a.emergency_call} called` });
  if (a.hospital_transfer) alerts.push({ key: "hospital", icon: Ambulance, text: "Transferred to hospital" });
  return alerts;
}

export default function AccidentDrawer({ accident, onClose }) {
  const closeButton = useRef(null);

  // While open: Esc closes it, and the X button gets the keyboard focus
  useEffect(() => {
    if (!accident) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    closeButton.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [accident, onClose]);

  if (!accident) return null;
  const injury = accident.injury || "unknown";
  const alerts = alertsFor(accident);
  const reference = (accident.accident_id || "").slice(0, 8).toUpperCase();   // short reference: first part of the PCS id

  return createPortal(
    <div className="ac-drawer-host">
      {/* the dimmed page behind the panel: a click on it closes the panel */}
      <div className="ac-drawer__backdrop" onClick={onClose} aria-hidden="true" />

      <aside className={`ac-drawer acd acd--${injury}`} role="dialog" aria-modal="true" aria-labelledby="acd-title">
        {/* ---- Record header ---- */}
        <header className="acd-head">
          <div className="acd-head__top">
            <span className="acd-kicker"><FileText size={13} aria-hidden="true" />Accident / incident record</span>
            <button type="button" ref={closeButton} className="acd-close" data-track="close_record" onClick={onClose} aria-label="Close record">
              <X size={17} />
            </button>
          </div>

          <div className="acd-patient">
            <span className="acd-avatar" aria-hidden="true">{initials(accident)}</span>
            <div>
              <h2 id="acd-title">{fullName(accident)}</h2>
              <p>{accident.care_home_name || "—"}</p>
            </div>
          </div>

          <dl className="acd-meta">
            <div><dt>Date</dt><dd>{niceDate(accident.date_logged)}</dd></div>
            <div><dt>Time of fall</dt><dd>{accident.fall_time || "—"}</dd></div>
            <div><dt>Severity</dt><dd><span className={`acd-sev acd-sev--${injury}`}>{SEVERITY[injury] || niceLabel(injury)}</span></dd></div>
            <div><dt>Ref</dt><dd className="acd-mono">{reference || "—"}</dd></div>
          </dl>
        </header>

        <div className="acd-body">
          {/* ---- Alerts: only what needs attention ---- */}
          {alerts.length > 0 && (
            <ul className="acd-alerts" aria-label="Clinical alerts">
              {alerts.map(({ key, icon: Icon, text }) => (
                <li key={key}><Icon size={14} strokeWidth={2.25} aria-hidden="true" />{text}</li>
              ))}
            </ul>
          )}

          <Section number="1" title="Incident">
            <dl>
              <Row label="Nature"><Text value={accident.nature} label={false} /></Row>
              <Row label="Fall type"><Text value={accident.fall_type} /></Row>
              <Row label="Location"><Text value={accident.accident_location} /></Row>
              <Row label="Time of fall"><Text value={accident.fall_time} label={false} /></Row>
            </dl>
          </Section>

          <Section number="2" title="Injury assessment">
            <dl>
              <Row label="Injury"><span className={`acd-sev acd-sev--${injury}`}>{SEVERITY[injury] || niceLabel(injury)}</span></Row>
              <Row label="Head strike"><Finding value={accident.head_strike} alert /></Row>
              <Row label="Pain reported"><Finding value={accident.pain_reported} alert /></Row>
              <Row label="Mobility after fall"><Text value={accident.mobility_after} /></Row>
            </dl>
          </Section>

          <Section number="3" title="Clinical response">
            <dl>
              <Row label="Emergency call">
                {accident.emergency_call
                  ? <span className="acd-val acd-val--alert">{accident.emergency_call}</span>
                  : <span className="acd-val acd-val--no">None</span>}
              </Row>
              <Row label="Hospital transfer"><Finding value={accident.hospital_transfer} alert /></Row>
              <Row label="Observations taken">
                {accident.obs_taken === false
                  ? <span className="acd-val acd-val--warn">Declined</span>
                  : <Finding value={accident.obs_taken} />}
              </Row>
              <Row label="PRN analgesia">
                {accident.prn_given === false
                  ? <span className="acd-val acd-val--warn">Declined</span>
                  : <Finding value={accident.prn_given} />}
              </Row>
            </dl>
          </Section>

          <Section number="4" title="Notifications">
            <ul className="acd-notify">
              <Notified label="Nurse / senior" value={accident.nurse_informed} />
              <Notified label="GP" value={accident.gp_informed} />
              <Notified label="Family / NOK" value={accident.family_informed} />
            </ul>
          </Section>

          <Section number="5" title="Contributing factors">
            <dl>
              <Row label="Equipment in use">
                {accident.equipment?.length
                  ? <span className="acd-tags">{accident.equipment.map((v) => <span key={v}>{niceLabel(v)}</span>)}</span>
                  : <NotDocumented />}
              </Row>
              <Row label="Behaviour">
                {accident.behaviour_type?.length
                  ? <span className="acd-tags">{accident.behaviour_type.map((v) => <span key={v}>{niceLabel(v)}</span>)}</span>
                  : <NotDocumented />}
              </Row>
            </dl>
          </Section>

          <Section number="6" title="Narrative">
            <div className="acd-narr">
              <h4>Events leading up</h4>
              {accident.events_leading_up ? <p>{accident.events_leading_up}</p> : <p><NotDocumented /></p>}
              <h4>Action taken</h4>
              {accident.remedial_action ? <p>{accident.remedial_action}</p> : <p><NotDocumented /></p>}
              {accident.description && (
                <details className="acd-full">
                  <summary>Full care note (as recorded in PCS)</summary>
                  <p>{accident.description}</p>
                </details>
              )}
            </div>
          </Section>
        </div>

        {/* ---- Record footer: who recorded it and when ---- */}
        <footer className="acd-foot">
          <span>Recorded by <strong>{accident.worker_name || "—"}</strong></span>
          <span>Logged {niceDate(accident.date_logged)} {niceTime(accident.date_logged)}</span>
          {accident.date_submitted && <span>Submitted {niceDate(accident.date_submitted)} {niceTime(accident.date_submitted)}</span>}
          {accident.shift_type && <span>{niceLabel(accident.shift_type)} shift</span>}
          <span>Source: PCS</span>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
