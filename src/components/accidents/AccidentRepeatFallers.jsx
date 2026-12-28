// AccidentRepeatFallers.jsx
// "Repeat fallers": the 10 residents with the most accidents (2 or more) in the selected homes and period.
// One ranked row each: rank, initials, name and home, then a bar of their accidents against the top resident.
// Two columns on wide screens (1–5 and 6–10), one on narrow ones.
// The list comes from POST /clinical/accident_repeat_fallers; the "of N" count is the KPI's repeat_fallers.
//
// Props:
//   residents  = [{ user_id, first_name, last_name, home_unique_id, care_home_name, accidents }], most first
//   totalRepeat = how many residents had 2 or more accidents (accident_kpi → repeat_fallers), or null
//   periodText = "01 Oct 2026 – 13 Dec 2026", shown under the title
//   loading, error = from useAccidentRepeatFallers
//   selectedId = the user_id the accident list is filtered to (that row is highlighted), or null
//   onSelect   = called with the resident when their name is clicked (the page puts the name in the accident list's
//                search; clicking the same name again clears it)
// Export saves the list (rank, resident, home, accidents) as a .csv file.

import { Repeat } from "lucide-react";
import AccidentExportButton from "./AccidentExportButton";
import { downloadCsv, fullName, initials, todayText } from "./accidentFields";

// The export's columns: [heading, (resident) => value]
const EXPORT_COLUMNS = [
  ["Rank", (r) => r.rank],
  ["Resident", (r) => fullName(r)],
  ["Care home", (r) => r.care_home_name ?? r.home_unique_id],
  ["Accidents", (r) => r.accidents],
];

export default function AccidentRepeatFallers({ residents, totalRepeat, periodText, loading, error, selectedId, onSelect }) {
  const top = residents[0]?.accidents ?? 0;   // the bars are measured against the first (highest) resident

  // Saves the list as repeat-fallers-YYYY-MM-DD.csv (each resident with their rank)
  const canExport = !loading && !error && residents.length > 0;
  const onExport = () => downloadCsv(`repeat-fallers-${todayText()}.csv`, EXPORT_COLUMNS,
    residents.map((r, index) => ({ ...r, rank: index + 1 })));

  let content;
  if (loading) content = <p className="occ-none">Loading repeat fallers…</p>;
  else if (error) content = <p className="occ-none">Could not load repeat fallers ({error}).</p>;
  else if (residents.length === 0) content = <p className="occ-none">No resident had more than one accident in this period.</p>;
  else content = (
    // --rows: the list fills down the first column, then the second (1–5 left, 6–10 right)
    <ol className="ac-rf__list" style={{ "--rows": Math.ceil(residents.length / 2) }}>
      {residents.map((resident, index) => {
        const rank = index + 1;
        const width = top ? Math.max(6, (resident.accidents / top) * 100) : 0;
        const isSelected = selectedId === resident.user_id;
        return (
          <li key={resident.user_id + resident.home_unique_id} className={`ac-rf__row${isSelected ? " is-selected" : ""}`} style={{ "--i": index }}>
            <span className={`ac-rf__rank${rank <= 3 ? " ac-rf__rank--top" : ""}`}>{rank}</span>
            <span className="ac-rf__avatar" aria-hidden="true">{initials(resident)}</span>
            {/* the name and home: a button that filters the accident list to this resident */}
            <button type="button" className="ac-rf__who" data-track="select_resident" onClick={() => onSelect?.(resident)} aria-pressed={isSelected}
              title={isSelected ? "Show every resident in the accident list" : `Show only ${fullName(resident)}'s accidents in the list`}>
              <b>{fullName(resident)}</b>
              <small>{resident.care_home_name ?? resident.home_unique_id}</small>
            </button>
            <span className="ac-rf__bar" aria-hidden="true"><i style={{ width: `${width}%` }} /></span>
            <span className="ac-rf__count"><b>{resident.accidents}</b> <small>accidents</small></span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <section className="occ-card occ-list ac-rf" aria-label="Repeat fallers">
      <div className="occ-list__head ac-panel__head">
        <div>
          <h2 className="occ-title"><Repeat size={16} aria-hidden="true" /> Repeat fallers</h2>
          <p>Residents with the most accidents, 2 or more · {periodText}</p>
        </div>
        <div className="ac-panel__side">
          {canExport && totalRepeat != null && (
            <div className="ac-panel__stats">
              <span>Showing top <b>{residents.length}</b> <small>of {totalRepeat.toLocaleString()} residents</small></span>
            </div>
          )}
          <AccidentExportButton name="repeat_fallers" onExport={onExport} disabled={!canExport}
            title="Download the repeat fallers as a CSV file (opens in Excel)" />
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>Each bar is measured against the resident with the most accidents. Accidents logged in the selected homes and period. Click a name to see only their accidents in the list below.</span>
      </div>
    </section>
  );
}
