// WoundTypeHeatmap.jsx
// "Wound types by care home": a heat map, one row per home and one column per wound type (most common first),
// each cell shaded by its count on a 5-step teal scale (one hue, light → dark: a magnitude, not categories).
// The count is always written in the cell, so the shade only helps the eye find the hot spots.
// Built on the care home table (.occ-home-table: sticky headings and total row); the name column stays put
// while the 16 type columns scroll sideways.
//
// Props:
//   homes      = useWoundOutcome().byHome: [{ home_unique_id, care_home_name, total_wounds, <type key>: count, ... }]
//   types      = useWoundOutcome().types: [{ key, wound_type, count }] (the columns, in order; count = the total row)
//   periodText = "1 Jun 2026 – 5 Dec 2026"
//   loading, error
//   labels     = optional wording, for showing other columns (e.g. pressure injury categories) the same way:
//                { title, subtitle, columnTitle, columnNote, emptyText }; anything left out keeps the wound type wording

import { Grid3x3 } from "lucide-react";

const TYPE_LABELS = {
  title: "Wound types by care home",
  subtitle: "every wound in the period, by type; darker = more wounds",
  columnTitle: "Wound type",
  columnNote: (count) => `${count} types · most common first · count = wounds in the period`,
  emptyText: "No wounds in this period.",
};

const STEPS = 5;           // shades of the scale (Wounds.css .wd-heat--1 ... --5)
const FROZEN_WIDTH = 330;  // the name (240px) and total (90px) columns, which stay put (Wounds.css)
const TYPE_WIDTH = 112;    // each wound type column, so the longest names fit on one line

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// A count's shade, 0 (none) to STEPS (the busiest cell in the table)
function stepOf(value, max) {
  if (!value || !max) return 0;
  return Math.max(1, Math.ceil((value / max) * STEPS));
}

export default function WoundTypeHeatmap({ homes, types, periodText, loading, error, labels }) {
  const text = { ...TYPE_LABELS, ...labels };
  // the busiest single home × type cell sets the top of the scale
  const max = Math.max(0, ...homes.flatMap((home) => types.map((type) => home[type.key] ?? 0)));
  const total = types.reduce((sum, type) => sum + type.count, 0);

  let content;
  if (loading) content = <p className="occ-none">Loading {text.title.toLowerCase()}…</p>;
  else if (error) content = <p className="occ-none">Could not load {text.title.toLowerCase()} ({error}).</p>;
  else if (homes.length === 0 || types.length === 0) content = <p className="occ-none">{text.emptyText}</p>;
  else content = (
    <div className="occ-table-wrap">
      <table className="occ-table occ-home-table wd-heat" style={{ minWidth: `${FROZEN_WIDTH + types.length * TYPE_WIDTH}px` }}>
        <colgroup>
          <col className="wd-heat__col-home" />
          <col className="wd-heat__col-total" />
          {types.map((type) => <col key={type.key} />)}
        </colgroup>
        <thead>
          <tr className="occ-group-row">
            {/* Name and Total under one heading; both columns stay put while the types scroll */}
            <th colSpan={2} className="wd-heat__frozen-grp">
              <span className="occ-grp__title">Care home</span>
              <span className="occ-grp__note">{homes.length} {homes.length === 1 ? "home" : "homes"}</span>
            </th>
            {/* left-aligned, and its text slides along so it stays in view while the types scroll */}
            <th colSpan={types.length} className="grp wd-heat__types-grp">
              <span className="wd-heat__sticky">
                <span className="occ-grp__title">{text.columnTitle}</span>
                <span className="occ-grp__note">{text.columnNote(types.length)}</span>
              </span>
            </th>
          </tr>
          <tr className="occ-sub-row">
            <th className="wd-name-col">Name</th>
            <th className="num wd-total-col">
              <span className="wd-col__title">Total</span>
              <span className="wd-col__hint">{niceNumber(total)}</span>
            </th>
            {types.map((type, index) => (
              <th key={type.key} className={`num ${index === 0 ? "grp" : ""}`} title={`${type.wound_type}: ${niceNumber(type.count)} wounds`}>
                <span className="wd-col__title">{type.wound_type}</span>
                <span className="wd-col__hint">{niceNumber(type.count)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {homes.map((home) => (
            <tr key={home.home_unique_id}>
              <td className="occ-name wd-name-col">{home.care_home_name || home.home_unique_id}</td>
              <td className={`num wd-total-col occ-strong ${home.total_wounds ? "" : "occ-zero"}`}>{niceNumber(home.total_wounds)}</td>
              {types.map((type, index) => {
                const value = home[type.key] ?? 0;
                return (
                  <td key={type.key} className={`num wd-heat__cell ${index === 0 ? "grp" : ""}`}
                    title={`${home.care_home_name} · ${type.wound_type}: ${niceNumber(value)}`}>
                    <span className={`wd-heat__chip wd-heat--${stepOf(value, max)}`}>{value ? niceNumber(value) : "·"}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="wd-name-col">Portfolio total</td>
            <td className="num wd-total-col">{niceNumber(total)}</td>
            {types.map((type, index) => (
              <td key={type.key} className={`num ${index === 0 ? "grp" : ""}`}>{niceNumber(type.count)}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list occ-summary wd-heat-card" aria-label={text.title}>
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><Grid3x3 size={16} aria-hidden="true" /> {text.title}</h2>
          <p>{periodText} · {text.subtitle}</p>
        </div>
        {/* the scale: what each shade means */}
        {max > 0 && (
          <div className="wd-heat__legend" aria-label="Shade scale">
            <span>Fewer</span>
            {Array.from({ length: STEPS }, (_, index) => <i key={index} className={`wd-heat--${index + 1}`} />)}
            <span>More (up to {niceNumber(max)})</span>
          </div>
        )}
      </div>
      {content}
    </section>
  );
}
