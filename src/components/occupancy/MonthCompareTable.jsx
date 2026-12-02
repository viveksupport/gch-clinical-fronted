// MonthCompareTable.jsx
// Month-on-month comparison on the Occupancy page: one row per care home, and for each figure this month
// (up to today) beside last month. The All homes row (home_unique_id "ALL") is the dark total row at the bottom.
//
// Props:
//   result = useMonthCompare(): { data: the API reply or null, loading, error }

import { ArrowLeftRight } from "lucide-react";

const ALL_HOMES_ID = "ALL";

// 96.04 → "96.0%", nothing → "—" (a home with no CQC beds)
const percent = (value) => (value == null ? "—" : `${value.toFixed(1)}%`);
// 1234 → "1,234"
const plain = (value) => (value ?? 0).toLocaleString();
// With its sign: 2 → "+2", -1 → "−1" (a real minus sign), 0 → "0"
const signed = (value) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0");
// Budget variance: 3.4 → "+3.4%", -2 → "−2.0%", nothing → "—" (no budget uploaded for that month)
const variance = (value) => {
  if (value == null) return "—";
  const text = `${Math.abs(value).toFixed(1)}%`;
  return value > 0 ? `+${text}` : value < 0 ? `−${text}` : text;
};

// Colours for this month's figure: occupancy by its RAG band, the signed figures by their sign
const occupancyColour = (value) => (value == null ? "" : value >= 95 ? "good" : value >= 90 ? "warn" : "bad");
const signColour = (value) => (value == null ? "" : value > 0 ? "good" : value < 0 ? "bad" : "");
const varianceColour = (value) => (value == null ? "" : value >= 0 ? "good" : "bad");
const noColour = () => "";

// The column groups, left to right: [field (without current_ / previous_), heading, format, colour, what it counts]
const GROUPS = [
  ["occupancy_rate", "Occupancy %", percent, occupancyColour, "Average beds in use ÷ CQC beds"],
  ["new_admission", "New admissions", plain, noColour, "Residents who moved in during the month"],
  ["recent_discharge", "Discharges", plain, noColour, "Files closed during the month, for any reason (deaths included)"],
  ["net_movement", "Net movement", signed, signColour, "New admissions − discharges"],
  ["recent_deaths", "Deaths", plain, noColour, "Files closed during the month as Deceased"],
  ["budget_variance", "Budget variance", variance, varianceColour, "(Avg occupied − budgeted occ.) ÷ CQC beds. 0% or more = budget met"],
];

// One figure's two cells: this month (bold, coloured) and last month (muted)
function FigureCells({ row, field, format, colour }) {
  const current = row[`current_${field}`];
  const previous = row[`previous_${field}`];
  return (
    <>
      <td className={`num grp occ-cmp__now ${colour(current) ? `occ-cmp--${colour(current)}` : ""}`}>{format(current)}</td>
      <td className="num occ-cmp__prev">{format(previous)}</td>
    </>
  );
}

function RowCells({ row }) {
  return GROUPS.map(([field, , format, colour]) => (
    <FigureCells key={field} row={row} field={field} format={format} colour={colour} />
  ));
}

export default function MonthCompareTable({ result }) {
  const reply = result.data;
  const homes = reply ? reply.data.filter((row) => row.home_unique_id !== ALL_HOMES_ID) : [];
  const allHomes = reply?.data.find((row) => row.home_unique_id === ALL_HOMES_ID);

  // "Dec 2026 (to 1 Dec) vs Nov 2026"
  const current = reply?.current_month;
  const previous = reply?.previous_month;

  let content;
  if (result.loading) content = <p className="occ-none">Loading the month-on-month comparison…</p>;
  else if (result.error) content = <p className="occ-none">Could not load the month-on-month comparison ({result.error}).</p>;
  else if (homes.length === 0) content = <p className="occ-none">No care homes to show.</p>;
  else content = (
    <div className="occ-table-wrap">
      <table className="occ-table occ-home-table occ-compare">
        <colgroup>
          <col className="occ-col-home" />
          {GROUPS.flatMap(([field]) => [<col key={`${field}-now`} />, <col key={`${field}-prev`} />])}
        </colgroup>
        <thead>
          <tr className="occ-group-row">
            <th rowSpan={2} className="occ-cmp__home">Care home</th>
            {GROUPS.map(([field, title, , , help], index) => (
              <th key={field} colSpan={2} title={help} className={`grp ${index === 0 ? "occ-cmp__lead" : ""}`}>
                <span className="occ-grp__title">{title}</span>
              </th>
            ))}
          </tr>
          <tr className="occ-sub-row">
            {GROUPS.flatMap(([field], index) => [
              <th key={`${field}-now`} className={`num grp ${index === 0 ? "occ-cmp__lead" : ""}`}>Current</th>,
              <th key={`${field}-prev`} className={`num ${index === 0 ? "occ-cmp__lead" : ""}`}>Last mo</th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {homes.map((row) => (
            <tr key={row.home_unique_id}>
              <td className="occ-name occ-cmp__home">{row.care_home_name || row.home_unique_id}</td>
              <RowCells row={row} />
            </tr>
          ))}
        </tbody>
        {allHomes && (
          <tfoot>
            <tr>
              <td className="occ-cmp__home">{allHomes.care_home_name}</td>
              <RowCells row={allHomes} />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list occ-summary" aria-label="Month-on-month comparison">
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><ArrowLeftRight size={16} aria-hidden="true" /> Month-on-month comparison (current vs. last month)</h2>
          <p>Occupancy %, admissions, discharges, net movement, deaths and budget variance, side by side</p>
        </div>
        {current && previous && (
          <span className="occ-cmp__months">
            {current.month_name}{current.is_partial ? " (to date)" : ""} vs {previous.month_name}
          </span>
        )}
      </div>

      {content}
    </section>
  );
}
