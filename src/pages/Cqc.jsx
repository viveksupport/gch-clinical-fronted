// Cqc.jsx
// The CQC page: every care home's Care Quality Commission ratings.
//
// How it is built:
//   1. Homes:   the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   2. Data:    GET /cqc_reviews (useCqcReviews): one CQC record per home, with its overall rating
//               and its five key questions. There is no date range: CQC publishes one current rating.
//   3. Filters: care homes, and one dropdown per rating column. Everything is worked out from the
//               filtered list, so the figures follow the filters without asking the API again.
//   Cross filter: clicking a slice of the doughnut, a row beside it, or a part of a domain bar turns
//               that rating's filter on; clicking the same one again turns it off. A chart is never
//               narrowed by its OWN filter (only by the others), so picking "Good" highlights it
//               instead of collapsing the chart to a single slice.
//   4. Body:    CqcKpiCards (homes shown + one card per rating), then the rating doughnut and the
//               domain bars side by side, then CqcTable (every home and its ratings).

import { useMemo, useState } from "react";
import PageHeader from "../components/other/PageHeader";
import Loader from "../components/other/Loader";
import CqcFilters, { DEFAULT_FILTERS, FILTER_COLUMNS } from "../components/cqc/CqcFilters";
import CqcKpiCards from "../components/cqc/CqcKpiCards";
import CqcRatingDonut from "../components/cqc/CqcRatingDonut";
import CqcDomainBars from "../components/cqc/CqcDomainBars";
import CqcTable from "../components/cqc/CqcTable";
import { cleanRate, countByRate } from "../components/cqc/cqcFields";
import { useMasterData } from "../hooks/useMasterData";
import { useCqcReviews } from "../hooks/useCqc";
import "../css/Occupancy.css";    // the shared cards, panels, list and table look
import "../css/Infections.css";   // the sortable column headings (.in-sort)
import "../css/Cqc.css";

export default function Cqc() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const master = useMasterData();    // { homes, loading, error }
  const cqc = useCqcReviews();       // { data, loading, error }

  // Every home this user may see, with its CQC record. The API returns every home's record, so it is
  // narrowed here; a home with NO record at all still gets a row, with every rating "Not rated", so the
  // list and the figures cover the whole portfolio instead of quietly leaving those homes out.
  const allowed = useMemo(() => {
    const allowedIds = new Set(master.homes.map((home) => home.id));
    const withCqc = cqc.data.filter((row) => allowedIds.has(String(row.home_unique_id)));

    const rated = new Set(withCqc.map((row) => String(row.home_unique_id)));
    const missing = master.homes.filter((home) => !rated.has(home.id)).map((home) => ({
      location_id: `no-cqc-${home.id}`,   // the table needs a unique key, and there is no CQC location
      home_unique_id: home.id,
      care_home_name: home.name,
      has_cqc: false,                     // the table says "No CQC record" instead of a manager's name
      // every rating left empty, so cleanRate() shows them as "Not rated" everywhere on the page
      overall_rate: null, safe_rate: null, effective_rate: null,
      caring_rate: null, res_rate: null, well_led_rate: null,
      postal_code: null, bed: null, manager: null, report_date: null,
    }));

    return [...withCqc, ...missing];
  }, [cqc.data, master.homes]);

  // Picked homes, or all of them when none are ticked
  const byHome = filters.homeIds.length > 0
    ? allowed.filter((row) => filters.homeIds.includes(String(row.home_unique_id)))
    : allowed;

  // Then the rating dropdowns, one after another
  const shown = FILTER_COLUMNS.reduce(
    (rows, { column }) => (filters.rates[column] === "all"
      ? rows
      : rows.filter((row) => cleanRate(row[column]) === filters.rates[column])),
    byHome,
  );

  // For each rating column, the homes the OTHER filters leave. A dropdown's choices and the chart for
  // that column are both built from these, so a choice never offers an empty list and a chart is never
  // collapsed by its own filter.
  const othersByColumn = useMemo(() => Object.fromEntries(
    FILTER_COLUMNS.map(({ column }) => [column, FILTER_COLUMNS.reduce(
      (rows, other) => (other.column === column || filters.rates[other.column] === "all"
        ? rows
        : rows.filter((row) => cleanRate(row[other.column]) === filters.rates[other.column])),
      byHome,
    )]),
  ), [byHome, filters.rates]);

  const counts = useMemo(() => Object.fromEntries(
    FILTER_COLUMNS.map(({ column }) => [column, countByRate(othersByColumn[column], column)]),
  ), [othersByColumn]);

  // Cross filter: clicking a rating in a chart picks it, or clears it when it is already the one picked
  const toggleRate = (column, rate) => updateFilters({
    rates: { ...filters.rates, [column]: filters.rates[column] === rate ? "all" : rate },
  });

  let body;
  if (master.loading || cqc.loading) body = <Loader text="Loading CQC ratings…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (cqc.error) body = <p className="empty">Could not load CQC ratings ({cqc.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else body = (
    <>
      <CqcKpiCards homes={shown} total={allowed.length} />

      <div className="cq-row">
        <CqcRatingDonut homes={othersByColumn.overall_rate} selected={filters.rates.overall_rate}
          onSelect={(rate) => toggleRate("overall_rate", rate)} />
        <CqcDomainBars rowsByColumn={othersByColumn} rates={filters.rates} onSelect={toggleRate} />
      </div>

      <CqcTable homes={shown} />
    </>
  );

  return (
    <main className="page">
      <PageHeader title="Care Quality Commission"
        subtitle="Make certain that care meets fundamental standards of safety and dignity." />

      {!master.loading && !master.error && master.homes.length > 0 && (
        <CqcFilters homes={master.homes} filters={filters} counts={counts} shownCount={shown.length}
          onChange={updateFilters} onReset={resetFilters} />
      )}

      <div className="occ">{body}</div>
    </main>
  );
}
