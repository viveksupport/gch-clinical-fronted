// InfectionDrawer.jsx
// The side panel that slides in from the right when an infection row is clicked on the Infection Register page.
// Same record layout as the accident / incident / wound / service-user drawers.
//
//   Header   "Infection record", resident and care home, status / started / duration / risk
//   Alerts   what needs attention now (isolation, overdue review) — only when present
//   1 Infection   type, description, source
//   2 Care        status, risk score, barrier nursing, antibiotics
//   3 Timeline    started, duration, cleared, next review
//   Footer   source (PCS)
//
// Props:
//   infection = the infection to show (one row of the API's data), or null for no panel
//   onClose   = call to close the panel (the X button, a click on the dimmed page, or the Esc key)

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FileText, Home, LogIn, ShieldAlert, TriangleAlert, X } from "lucide-react";
import { antibioticsText, courseDays, daysFromToday, fullName, initials, niceDate, niceDays, reviewNote } from "./infectionFields";

// Risk band -> a record tone (drives the left bar and the status accents)
const BAND_TONE = { Critical: "bad", High: "warn", Medium: "mild", Routine: "good" };

const NotRecorded = () => <span className="rcd-nd">Not recorded</span>;
const Text = ({ value }) => (value ? <span className="rcd-val">{value}</span> : <NotRecorded />);
const DateVal = ({ value }) => (value && value !== "—" ? <span className="rcd-val">{niceDate(value)}</span> : <NotRecorded />);

const Row = ({ label, children }) => (<div className="rcd-row"><dt>{label}</dt><dd>{children}</dd></div>);
const Section = ({ number, title, children }) => (
  <section className="rcd-sec">
    <h3><span className="rcd-sec__no">{number}</span>{title}</h3>
    <dl>{children}</dl>
  </section>
);

// Risk score as the list's split badge (reuses Wounds.css .wd-rscore)
function RiskScore({ infection }) {
  if (infection.risk_score == null || !infection.risk_band) return <NotRecorded />;
  return (
    <span className={`wd-rscore wd-rscore--${infection.risk_band.toLowerCase()}`}>
      <b>{infection.risk_score.toFixed(1)}%</b><em>{infection.risk_band}</em>
    </span>
  );
}

// Where it was caught: home-acquired is the one the home answers for, so it carries the accent
function Source({ infection }) {
  if (infection.acquired_on_admission) return <span className="rcd-source"><LogIn size={13} strokeWidth={2} aria-hidden="true" />On admission</span>;
  return <span className="rcd-source rcd-source--home"><Home size={13} strokeWidth={2} aria-hidden="true" />Home-acquired</span>;
}

// Antibiotics course: the dates, then its length and whether it ran during the period
function Antibiotics({ infection }) {
  const text = antibioticsText(infection);
  if (!text) return <NotRecorded />;
  const days = courseDays(infection);
  return (
    <span className="rcd-course">
      <span className="rcd-val">{text}</span>
      <span className="rcd-course__meta">
        <i className={infection.on_antibiotics_in_period ? "is-active" : undefined} aria-hidden="true" />
        {days ? `${days}-day course · ` : "Ongoing · "}{infection.on_antibiotics_in_period ? "In period" : "Outside period"}
      </span>
    </span>
  );
}

// Next review: the date and "In 3 days" / "2 days overdue"; "—" when cleared or none due
function NextReview({ infection }) {
  if (!infection.is_open || !infection.next_review_date) return <NotRecorded />;
  const days = daysFromToday(infection.next_review_date);
  const tone = infection.is_overdue_review ? "late" : days <= 7 ? "soon" : "ok";
  return (
    <span className={`wd-review wd-review--${tone} rcd-review`}>
      <span className="wd-main">{niceDate(infection.next_review_date)}</span>
      <span className="wd-sub">{reviewNote(days)}</span>
    </span>
  );
}

function alertsFor(i) {
  const alerts = [];
  if (i.needs_barrier_nursing) alerts.push({ icon: ShieldAlert, text: "Barrier nursing / isolation" });
  if (i.is_open && i.is_overdue_review) alerts.push({ icon: TriangleAlert, text: "Review overdue" });
  if (!alerts.length) return null;
  return { tone: i.needs_barrier_nursing ? "bad" : "warn", items: alerts };
}

export default function InfectionDrawer({ infection, onClose }) {
  const closeButton = useRef(null);

  useEffect(() => {
    if (!infection) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    closeButton.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [infection, onClose]);

  if (!infection) return null;

  const tone = !infection.is_open ? "closed" : (BAND_TONE[infection.risk_band] || "warn");
  const alerts = alertsFor(infection);

  return createPortal(
    <div className="rec-drawer-host">
      <div className="rec-drawer__backdrop" onClick={onClose} aria-hidden="true" />

      <aside className={`rec-drawer rcd rcd--${tone}`} role="dialog" aria-modal="true" aria-labelledby="rcd-title">
        <header className="rcd-head">
          <div className="rcd-head__top">
            <span className="rcd-kicker"><FileText size={13} aria-hidden="true" />Infection record</span>
            <button type="button" ref={closeButton} className="rcd-close" data-track="close_record" onClick={onClose} aria-label="Close record">
              <X size={17} />
            </button>
          </div>

          <div className="rcd-patient">
            <span className={`rcd-avatar rcd-avatar--${tone}`} aria-hidden="true">{initials(infection)}</span>
            <div className="rcd-patient__id">
              <h2 id="rcd-title">{fullName(infection)}</h2>
              <p>{infection.care_home_name || "—"}</p>
            </div>
          </div>

          <dl className="rcd-meta">
            <div>
              <dt>Status</dt>
              <dd><span className={`rcd-sev rcd-sev--${infection.is_open ? "open" : "done"}`}>{infection.is_open ? "Open" : "Cleared"}</span></dd>
            </div>
            <div><dt>Started</dt><dd>{niceDate(infection.date_started)}</dd></div>
            <div><dt>Duration</dt><dd>{niceDays(infection.days_to_clear)}{infection.is_open ? " so far" : ""}</dd></div>
            <div><dt>Risk</dt><dd>{infection.risk_band || "—"}</dd></div>
          </dl>
        </header>

        <div className="rcd-body">
          {alerts && (
            <ul className={`rcd-alerts rcd-alerts--${alerts.tone}`} aria-label="Record alerts">
              {alerts.items.map(({ icon: Icon, text }) => (
                <li key={text}><Icon size={14} strokeWidth={2.25} aria-hidden="true" />{text}</li>
              ))}
            </ul>
          )}

          <Section number="1" title="Infection">
            <Row label="Infection type"><Text value={infection.infection_type} /></Row>
            <Row label="Description"><Text value={infection.description} /></Row>
            <Row label="Source"><Source infection={infection} /></Row>
          </Section>

          <Section number="2" title="Care">
            <Row label="Status">
              <span className={`rcd-sev rcd-sev--${infection.is_open ? "open" : "done"}`}>{infection.is_open ? "Open" : "Cleared"}</span>
            </Row>
            <Row label="Risk score"><RiskScore infection={infection} /></Row>
            <Row label="Barrier nursing">
              {infection.needs_barrier_nursing
                ? <span className="rcd-sev rcd-sev--bad"><ShieldAlert size={12} strokeWidth={2.25} aria-hidden="true" />Isolation</span>
                : <span className="rcd-val">No</span>}
            </Row>
            <Row label="Antibiotics"><Antibiotics infection={infection} /></Row>
          </Section>

          <Section number="3" title="Timeline">
            <Row label="Started"><DateVal value={infection.date_started} /></Row>
            <Row label="Duration">
              <span className="rcd-val">{niceDays(infection.days_to_clear)}{infection.is_open ? " so far" : ""}</span>
            </Row>
            <Row label="Cleared"><DateVal value={infection.date_cleared} /></Row>
            <Row label="Next review"><NextReview infection={infection} /></Row>
          </Section>
        </div>

        <footer className="rcd-foot"><span>Source: PCS</span></footer>
      </aside>
    </div>,
    document.body,
  );
}
