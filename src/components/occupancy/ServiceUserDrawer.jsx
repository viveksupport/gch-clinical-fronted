// ServiceUserDrawer.jsx
// The side panel that slides in from the right when a service user row is clicked on the Occupancy page.
// Laid out like the accident / incident record drawers: a status bar down the left edge, a header with
// the resident and a meta strip, numbered sections, and an audit footer.
//
//   Header   "Service user record", the resident and care home, file status / moved in / length of stay / ref
//   Alerts   what needs attention now (suspended, or file closed) — only when present
//   1 File        status, moved in, closed, length of stay, closed category, closed reason
//   2 DNACPR      whether a DNACPR is recorded in PCS
//   3 Suspension (current)   suspended now?, last changed, category, reason
//   Footer   the source (PCS)
//
// Props:
//   user    = the service user to show (one row of the API's data), or null for no panel
//   onClose = call to close the panel (the X button, a click on the dimmed page, or the Esc key)
//
// Drawn into <body> (createPortal) so it always sits above the page, like the other clinical drawers.

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, CirclePause, FileText, FileX2, X } from "lucide-react";

// "2026-06-01" -> "01 Jun 2026", nothing -> null
function niceDate(dateText) {
  if (!dateText) return null;
  return new Date(dateText + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const fullName = (user) => [user.first_name, user.last_name].filter(Boolean).join(" ") || "Unnamed resident";
const initials = (user) => [user.first_name, user.last_name].filter(Boolean).map((part) => part[0]).join("").toUpperCase() || "?";
const statusText = (fileStatus) => (fileStatus ? fileStatus.charAt(0).toUpperCase() + fileStatus.slice(1) : "—");

// How long the resident has been in the home: move-in to today, or to the close date for a closed file.
function lengthOfStay(moveIn, fileClosed) {
  if (!moveIn) return null;
  const start = new Date(moveIn + "T00:00:00");
  const end = fileClosed ? new Date(fileClosed + "T00:00:00") : new Date();
  const days = Math.max(0, Math.round((end - start) / 86_400_000));
  if (days < 31) return `${days} day${days === 1 ? "" : "s"}`;
  const months = Math.floor(days / 30.44);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest ? `${years} yr ${rest} mo` : `${years} year${years === 1 ? "" : "s"}`;
}

// The findings that need attention now, as a short list (none = no alerts strip).
// A closed file comes first: a resident who has left or died is not presented as "currently suspended".
function alertsFor(user) {
  if (user.file_status !== "open") {
    const detail = user.closed_category || niceDate(user.file_closed);
    return { tone: "muted", items: [{ icon: FileX2, text: detail ? `File closed · ${detail}` : "File closed" }] };
  }
  if (user.suspended_status) {
    const detail = user.suspended_category;
    return { tone: "warn", items: [{ icon: CirclePause, text: detail ? `Currently suspended · ${detail}` : "Currently suspended" }] };
  }
  return null;
}

// "Not recorded": PCS has no value (a record keeps this apart from a real "No")
const NotRecorded = () => <span className="sud-nd">Not recorded</span>;
const Text = ({ value }) => (value ? <span className="sud-val">{value}</span> : <NotRecorded />);
const DateVal = ({ value }) => { const t = niceDate(value); return t ? <span className="sud-val">{t}</span> : <NotRecorded />; };

// One row of a section: the field name on the left, the value on the right
const Row = ({ label, children }) => (
  <div className="sud-row"><dt>{label}</dt><dd>{children}</dd></div>
);

// A numbered section, like a part of a paper record (matches the accident / incident drawers)
const Section = ({ number, title, children }) => (
  <section className="sud-sec">
    <h3><span className="sud-sec__no">{number}</span>{title}</h3>
    <dl>{children}</dl>
  </section>
);

export default function ServiceUserDrawer({ user, onClose }) {
  const closeButton = useRef(null);

  // While open: Esc closes it, and the X button takes the keyboard focus.
  useEffect(() => {
    if (!user) return undefined;
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    closeButton.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [user, onClose]);

  if (!user) return null;

  const isOpen = user.file_status === "open";
  const tone = !isOpen ? "closed" : user.suspended_status ? "susp" : "open";   // left bar + avatar + badges
  const stay = lengthOfStay(user.move_in_date, user.file_closed);
  const alerts = alertsFor(user);
  const reference = (user.user_id || "").slice(0, 8).toUpperCase();

  return createPortal(
    <div className="su-drawer-host">
      {/* the dimmed page behind the panel: a click on it closes the panel */}
      <div className="su-drawer__backdrop" onClick={onClose} aria-hidden="true" />

      <aside className={`su-drawer sud sud--${tone}`} role="dialog" aria-modal="true" aria-labelledby="sud-title">
        {/* ---- record header ---- */}
        <header className="sud-head">
          <div className="sud-head__top">
            <span className="sud-kicker"><FileText size={13} aria-hidden="true" />Service user record</span>
            <button type="button" ref={closeButton} className="sud-close" data-track="close_record" onClick={onClose} aria-label="Close record">
              <X size={17} />
            </button>
          </div>

          <div className="sud-patient">
            <span className={`sud-avatar sud-avatar--${tone}`} aria-hidden="true">{initials(user)}</span>
            <div className="sud-patient__id">
              <h2 id="sud-title">{fullName(user)}</h2>
              <p>{user.care_home_name || "—"}</p>
            </div>
          </div>

          <dl className="sud-meta">
            <div>
              <dt>File status</dt>
              <dd><span className={`sud-sev sud-sev--${isOpen ? "open" : "closed"}`}>{statusText(user.file_status)}</span></dd>
            </div>
            <div><dt>Moved in</dt><dd>{niceDate(user.move_in_date) || "—"}</dd></div>
            <div><dt>Length of stay</dt><dd>{stay || "—"}</dd></div>
            <div><dt>Ref</dt><dd className="sud-mono">{reference || "—"}</dd></div>
          </dl>
        </header>

        <div className="sud-body">
          {/* ---- alerts: only what needs attention ---- */}
          {alerts && (
            <ul className={`sud-alerts sud-alerts--${alerts.tone}`} aria-label="Record alerts">
              {alerts.items.map(({ icon: Icon, text }) => (
                <li key={text}><Icon size={14} strokeWidth={2.25} aria-hidden="true" />{text}</li>
              ))}
            </ul>
          )}

          <Section number="1" title="File">
            <Row label="Status"><Text value={statusText(user.file_status)} /></Row>
            <Row label="Moved in"><DateVal value={user.move_in_date} /></Row>
            <Row label="Closed"><DateVal value={user.file_closed} /></Row>
            <Row label="Length of stay">{stay ? <span className="sud-val">{stay}</span> : <NotRecorded />}</Row>
            <Row label="Closed category"><Text value={user.closed_category} /></Row>
            <Row label="Closed reason"><Text value={user.closed_reason} /></Row>
          </Section>

          <Section number="2" title="DNACPR">
            <Row label="DNACPR recorded">
              {user.dna_cpr
                ? <span className="sud-val sud-val--flag">Yes &middot; {niceDate(user.dna_cpr)}</span>
                : <NotRecorded />}
            </Row>
          </Section>

          <Section number="3" title="Suspension (current)">
            <Row label="Suspended now">
              {user.suspended_status
                ? <span className="sud-sev sud-sev--susp"><CirclePause size={12} strokeWidth={2.5} aria-hidden="true" />Suspended</span>
                : <span className="sud-sev sud-sev--active"><CircleCheck size={12} strokeWidth={2.25} aria-hidden="true" />Not suspended</span>}
            </Row>
            <Row label="Last changed"><DateVal value={user.suspended_date} /></Row>
            <Row label="Category"><Text value={user.suspended_category} /></Row>
            <Row label="Reason"><Text value={user.suspended_reason} /></Row>
          </Section>
        </div>

        {/* ---- record footer ---- */}
        <footer className="sud-foot">
          <span>Source: PCS</span>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
