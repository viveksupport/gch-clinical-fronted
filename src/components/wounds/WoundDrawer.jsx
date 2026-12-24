// WoundDrawer.jsx
// The side panel that slides in from the right when a wound row is clicked on the Wound Summary page.
// Same record layout as the accident / incident / service-user drawers: a status bar down the left edge,
// a header with a meta strip, numbered sections, and a source footer.
//
//   Header   "Wound record", resident and care home, status / recorded / duration / risk
//   Alerts   what needs attention now (reportable, deteriorating, overdue, suspended) — only when present
//   1 Wound        type, PI category, description
//   2 Assessment   status, progression, risk score, Waterlow
//   3 Origin       pre-existing, acquired outside service, new in period
//   4 Timeline     recorded, duration, closed, close reason, next review, next treatment
//   Footer   source (PCS)
//
// Props:
//   wound   = the wound to show (one row of the API's data), or null for no panel
//   onClose = call to close the panel (the X button, a click on the dimmed page, or the Esc key)

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CalendarClock, FileText, Minus, Stethoscope, TrendingDown, TrendingUp, TriangleAlert, X } from "lucide-react";
import {
  daysFromToday, fullName, initials, niceDate, niceDuration, progressionTone, reviewNote, waterlowBand,
} from "./woundFields";

// Risk band -> a record tone (drives the left bar and the status accents)
const BAND_TONE = { Critical: "bad", High: "warn", Medium: "mild", Routine: "good" };

// "Not recorded": PCS has no value (a record keeps this apart from a real "No")
const NotRecorded = () => <span className="rcd-nd">Not recorded</span>;
const Text = ({ value }) => (value ? <span className="rcd-val">{value}</span> : <NotRecorded />);
const DateVal = ({ value }) => (value && value !== "—" ? <span className="rcd-val">{niceDate(value)}</span> : <NotRecorded />);
const YesNo = ({ value }) => (value === null || value === undefined
  ? <NotRecorded />
  : <span className={`rcd-val ${value ? "rcd-val--flag" : ""}`}>{value ? "Yes" : "No"}</span>);

const Row = ({ label, children }) => (<div className="rcd-row"><dt>{label}</dt><dd>{children}</dd></div>);
const Section = ({ number, title, children }) => (
  <section className="rcd-sec">
    <h3><span className="rcd-sec__no">{number}</span>{title}</h3>
    <dl>{children}</dl>
  </section>
);

// Risk score as the list's split badge (reuses Wounds.css .wd-rscore)
function RiskScore({ wound }) {
  if (wound.risk_score == null || !wound.risk_band) return <NotRecorded />;
  return (
    <span className={`wd-rscore wd-rscore--${wound.risk_band.toLowerCase()}`}>
      <b>{wound.risk_score.toFixed(1)}%</b><em>{wound.risk_band}</em>
    </span>
  );
}

// Waterlow score, band and the four-step meter (reuses Wounds.css .wd-risk / .wd-meter)
function Waterlow({ score }) {
  const band = waterlowBand(score);
  if (!band) return <span className="rcd-nd">Not assessed</span>;
  return (
    <span className={`wd-risk wd-risk--${band.tone}`}>
      <b>{score}</b>
      <span className="wd-risk__text">{band.label}
        <span className="wd-meter" aria-hidden="true">{[1, 2, 3, 4].map((s) => <i key={s} className={s <= band.level ? "on" : undefined} />)}</span>
      </span>
    </span>
  );
}

// Progression with an arrow (reuses Wounds.css .wd-prog)
function Progression({ value }) {
  if (!value) return <NotRecorded />;
  const tone = progressionTone(value);
  const Arrow = tone === "good" ? TrendingUp : tone === "bad" ? TrendingDown : Minus;
  return <span className={`wd-prog wd-prog--${tone}`}><Arrow size={13} strokeWidth={2.25} aria-hidden="true" />{value}</span>;
}

// Next review / treatment: the date and "In 3 days" / "2 days overdue"; "—" when none due
function NextDate({ date, status }) {
  if (!status || !date) return <NotRecorded />;
  const days = daysFromToday(date);
  const tone = status === "overdue" ? "late" : days <= 7 ? "soon" : "ok";
  return (
    <span className={`wd-review wd-review--${tone} rcd-review`}>
      <span className="wd-main">{niceDate(date)}</span>
      <span className="wd-sub">{reviewNote(days)}</span>
    </span>
  );
}

// The findings that need attention now, as a short list (none = no alerts strip)
function alertsFor(w) {
  const alerts = [];
  if (w.is_reportable) alerts.push(`Reportable pressure injury${w.pressure_injury_category ? ` · ${w.pressure_injury_category}` : ""}`);
  if (progressionTone(w.wound_progression) === "bad") alerts.push("Wound deteriorating");
  if (w.review_status === "overdue") alerts.push("Review overdue");
  if (w.treatment_status === "overdue") alerts.push("Treatment overdue");
  if (w.suspended_status === true) alerts.push("Resident suspended");
  if (!alerts.length) return null;
  // reportable / deteriorating / overdue are clinical concerns (red); a suspension alone is a caution (amber)
  const tone = (w.is_reportable || progressionTone(w.wound_progression) === "bad"
    || w.review_status === "overdue" || w.treatment_status === "overdue") ? "bad" : "warn";
  return { tone, items: alerts };
}

export default function WoundDrawer({ wound, onClose }) {
  const closeButton = useRef(null);

  useEffect(() => {
    if (!wound) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    closeButton.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [wound, onClose]);

  if (!wound) return null;

  const tone = !wound.is_open ? "closed" : (BAND_TONE[wound.risk_band] || "warn");   // left bar + accents
  const alerts = alertsFor(wound);

  return createPortal(
    <div className="rec-drawer-host">
      <div className="rec-drawer__backdrop" onClick={onClose} aria-hidden="true" />

      <aside className={`rec-drawer rcd rcd--${tone}`} role="dialog" aria-modal="true" aria-labelledby="rcd-title">
        <header className="rcd-head">
          <div className="rcd-head__top">
            <span className="rcd-kicker"><FileText size={13} aria-hidden="true" />Wound record</span>
            <button type="button" ref={closeButton} className="rcd-close" onClick={onClose} aria-label="Close record">
              <X size={17} />
            </button>
          </div>

          <div className="rcd-patient">
            <span className={`rcd-avatar rcd-avatar--${tone}`} aria-hidden="true">{initials(wound)}</span>
            <div className="rcd-patient__id">
              <h2 id="rcd-title">{fullName(wound)}</h2>
              <p>{wound.care_home_name || "—"}</p>
            </div>
          </div>

          <dl className="rcd-meta">
            <div>
              <dt>Status</dt>
              <dd><span className={`rcd-sev rcd-sev--${wound.is_open ? "open" : "done"}`}>{wound.is_open ? "Open" : "Closed"}</span></dd>
            </div>
            <div><dt>Recorded</dt><dd>{niceDate(wound.date_recorded)}</dd></div>
            <div><dt>Duration</dt><dd>{niceDuration(wound.days_open)}</dd></div>
            <div><dt>Risk</dt><dd>{wound.risk_band || "—"}</dd></div>
          </dl>
        </header>

        <div className="rcd-body">
          {alerts && (
            <ul className={`rcd-alerts rcd-alerts--${alerts.tone}`} aria-label="Record alerts">
              {alerts.items.map((text) => (
                <li key={text}><TriangleAlert size={14} strokeWidth={2.25} aria-hidden="true" />{text}</li>
              ))}
            </ul>
          )}

          <Section number="1" title="Wound">
            <Row label="Wound type"><Text value={wound.wound_type} /></Row>
            <Row label="PI category">
              {wound.pressure_injury_category
                ? <span className={`rcd-val ${wound.is_reportable ? "rcd-val--bad" : ""}`}>{wound.pressure_injury_category}{wound.is_reportable ? " · reportable" : ""}</span>
                : <NotRecorded />}
            </Row>
            <Row label="Description"><Text value={wound.description} /></Row>
          </Section>

          <Section number="2" title="Assessment">
            <Row label="Status">
              <span className={`rcd-sev rcd-sev--${wound.is_open ? "open" : "done"}`}>{wound.is_open ? "Open" : "Closed"}</span>
            </Row>
            <Row label="Progression"><Progression value={wound.wound_progression} /></Row>
            <Row label="Risk score"><RiskScore wound={wound} /></Row>
            <Row label="Waterlow"><Waterlow score={wound.waterlow_score} /></Row>
          </Section>

          <Section number="3" title="Origin">
            <Row label="Pre-existing"><YesNo value={wound.pre_existing} /></Row>
            <Row label="Acquired outside service"><YesNo value={wound.acquired_outside_service} /></Row>
            <Row label="New in period"><YesNo value={wound.is_new} /></Row>
          </Section>

          <Section number="4" title="Timeline">
            <Row label="Recorded"><DateVal value={wound.date_recorded} /></Row>
            <Row label="Duration"><span className="rcd-val">{niceDuration(wound.days_open)}</span></Row>
            <Row label="Closed"><DateVal value={wound.date_closed} /></Row>
            <Row label="Close reason"><Text value={wound.close_reason} /></Row>
            <Row label="Next review"><NextDate date={wound.next_review_date} status={wound.review_status} /></Row>
            <Row label="Next treatment"><NextDate date={wound.next_treatment_date} status={wound.treatment_status} /></Row>
          </Section>
        </div>

        <footer className="rcd-foot"><span>Source: PCS</span></footer>
      </aside>
    </div>,
    document.body,
  );
}
