// IncidentDrawer.jsx
// The side panel that slides in from the right when an incident's Injury is clicked in the list:
// the incident laid out like a clinical incident record. Same look as AccidentDrawer (the .acd- classes in Accidents.css).
//
//   Header        "Incident record", the reference, the resident and care home, when it was logged
//   Alerts        the findings that need attention (serious type, major injury, 999 / 111, hospital, police,
//                 safeguarding), only when present
//   1 Incident          nature, type, location, who else was involved, behaviour
//   2 Injury & response injury, emergency call, hospital transfer
//   3 Escalation        police, safeguarding, CQC
//   4 Notifications     nurse / senior, GP, family (a checklist)
//   5 Narrative         events leading up, action taken, the carer's full note (folded)
//   Footer        logged / submitted / shift / recorded by, and the source (PCS)
//
// Props:
//   incident = the incident to show (one item of the API's data), or null for no panel
//   onClose  = call to close the panel (the X button, a click on the dimmed page, or the Esc key)
//
// It is drawn into <body> (createPortal) so it always sits above the page, whatever the list is inside.

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Ambulance, Check, FileText, Minus, ShieldAlert, Siren, TriangleAlert, X } from "lucide-react";
import { fullName, initials, niceDate, niceInvolved, niceLabel, niceTime, typeTone } from "./incidentFields";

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

// Yes / No / Not documented. `alert` = a Yes that is a concern (red); otherwise Yes is plain.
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

// A list of tags, or "Not documented" when empty
function Tags({ values }) {
  if (!values?.length) return <NotDocumented />;
  return <span className="acd-tags">{values.map((v) => <span key={v}>{niceLabel(v)}</span>)}</span>;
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

// One notification line: ✓ informed / – not documented as informed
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
function alertsFor(i) {
  const alerts = [];
  if (typeTone(i.incident_type) === "bad") alerts.push({ key: "type", icon: TriangleAlert, text: i.incident_type });
  if (i.injury === "major") alerts.push({ key: "major", icon: TriangleAlert, text: "Major injury" });
  if (i.emergency_call) alerts.push({ key: "call", icon: Siren, text: `${i.emergency_call} called` });
  if (i.hospital_transfer) alerts.push({ key: "hospital", icon: Ambulance, text: "Transferred to hospital" });
  if (i.police_informed) alerts.push({ key: "police", icon: ShieldAlert, text: "Police informed" });
  if (i.safeguarding_raised) alerts.push({ key: "sg", icon: ShieldAlert, text: "Safeguarding raised" });
  return alerts;
}

export default function IncidentDrawer({ incident, onClose }) {
  const closeButton = useRef(null);

  // While open: Esc closes it, and the X button gets the keyboard focus
  useEffect(() => {
    if (!incident) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    closeButton.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [incident, onClose]);

  if (!incident) return null;
  const injury = incident.injury || "unknown";
  const alerts = alertsFor(incident);
  const reference = (incident.incident_id || "").slice(0, 8).toUpperCase();   // short reference: first part of the PCS id

  return createPortal(
    <div className="ac-drawer-host">
      {/* the dimmed page behind the panel: a click on it closes the panel */}
      <div className="ac-drawer__backdrop" onClick={onClose} aria-hidden="true" />

      <aside className={`ac-drawer acd acd--${injury}`} role="dialog" aria-modal="true" aria-labelledby="icd-title">
        {/* ---- Record header ---- */}
        <header className="acd-head">
          <div className="acd-head__top">
            <span className="acd-kicker"><FileText size={13} aria-hidden="true" />Incident record</span>
            <button type="button" ref={closeButton} className="acd-close" data-track="close_record" onClick={onClose} aria-label="Close record">
              <X size={17} />
            </button>
          </div>

          <div className="acd-patient">
            <span className="acd-avatar" aria-hidden="true">{initials(incident)}</span>
            <div>
              <h2 id="icd-title">{fullName(incident)}</h2>
              <p>{incident.care_home_name || "—"}</p>
            </div>
          </div>

          <dl className="acd-meta">
            <div><dt>Date</dt><dd>{niceDate(incident.date_logged)}</dd></div>
            <div><dt>Time</dt><dd>{niceTime(incident.date_logged) || "—"}</dd></div>
            <div><dt>Severity</dt><dd><span className={`acd-sev acd-sev--${injury}`}>{SEVERITY[injury] || niceLabel(injury)}</span></dd></div>
            <div><dt>Ref</dt><dd className="acd-mono">{reference || "—"}</dd></div>
          </dl>
        </header>

        <div className="acd-body">
          {/* ---- Alerts: only what needs attention ---- */}
          {alerts.length > 0 && (
            <ul className="acd-alerts" aria-label="Alerts">
              {alerts.map(({ key, icon: Icon, text }) => (
                <li key={key}><Icon size={14} strokeWidth={2.25} aria-hidden="true" />{text}</li>
              ))}
            </ul>
          )}

          <Section number="1" title="Incident">
            <dl>
              <Row label="Nature"><Text value={incident.nature} label={false} /></Row>
              <Row label="Type">
                {incident.incident_type
                  ? <span className={`ic-type ic-type--${typeTone(incident.incident_type)}`}>{incident.incident_type}</span>
                  : <NotDocumented />}
              </Row>
              <Row label="Location"><Text value={incident.incident_location} /></Row>
              <Row label="Others involved">
                {incident.involved?.length ? <span className="acd-val">{niceInvolved(incident.involved)}</span> : <NotDocumented />}
              </Row>
              <Row label="Behaviour"><Tags values={incident.behaviour_type} /></Row>
            </dl>
          </Section>

          <Section number="2" title="Injury & response">
            <dl>
              <Row label="Injury"><span className={`acd-sev acd-sev--${injury}`}>{SEVERITY[injury] || niceLabel(injury)}</span></Row>
              <Row label="Emergency call">
                {incident.emergency_call
                  ? <span className="acd-val acd-val--alert">{incident.emergency_call}</span>
                  : <span className="acd-val acd-val--no">None</span>}
              </Row>
              <Row label="Hospital transfer"><Finding value={incident.hospital_transfer} alert /></Row>
            </dl>
          </Section>

          <Section number="3" title="Escalation">
            <dl>
              <Row label="Police informed"><Finding value={incident.police_informed} alert /></Row>
              <Row label="Safeguarding raised"><Finding value={incident.safeguarding_raised} alert /></Row>
              <Row label="CQC notified"><Finding value={incident.cqc_notified} /></Row>
            </dl>
          </Section>

          <Section number="4" title="Notifications">
            <ul className="acd-notify">
              <Notified label="Nurse / senior" value={incident.nurse_informed} />
              <Notified label="GP" value={incident.gp_informed} />
              <Notified label="Family / NOK" value={incident.family_informed} />
            </ul>
          </Section>

          <Section number="5" title="Narrative">
            <div className="acd-narr">
              <h4>Events leading up</h4>
              {incident.events_leading_up ? <p>{incident.events_leading_up}</p> : <p><NotDocumented /></p>}
              <h4>Action taken</h4>
              {incident.remedial_action ? <p>{incident.remedial_action}</p> : <p><NotDocumented /></p>}
              {incident.description && (
                <details className="acd-full">
                  <summary>Full care note (as recorded in PCS)</summary>
                  <p>{incident.description}</p>
                </details>
              )}
            </div>
          </Section>
        </div>

        {/* ---- Record footer: who recorded it and when ---- */}
        <footer className="acd-foot">
          <span>Recorded by <strong>{incident.worker_name || "—"}</strong></span>
          <span>Logged {niceDate(incident.date_logged)} {niceTime(incident.date_logged)}</span>
          {incident.date_submitted && <span>Submitted {niceDate(incident.date_submitted)} {niceTime(incident.date_submitted)}</span>}
          {incident.shift_type && <span>{niceLabel(incident.shift_type)} shift</span>}
          <span>Source: PCS</span>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
