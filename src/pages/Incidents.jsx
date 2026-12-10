// Incidents.jsx
// The Incidents page: the page header, the filter bar (date range + care homes) and the list of incidents.
//
// How it is built (the same way as Accidents.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/incidents (useIncidents): the incidents logged in the period.
//   4. Body:   IncidentTable (the list of incidents).

import { useState } from "react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import IncidentTable from "../components/incidents/IncidentTable";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
import { useIncidents } from "../hooks/useIncidents";
import "../css/Occupancy.css";    // the shared cards, list and table look
import "../css/Wounds.css";       // the shared list cells (resident, status...)
import "../css/Infections.css";   // the sortable column headings (.in-sort)
import "../css/Accidents.css";   // the injury pill, yes / no cells and the details panel (shared with Accidents)
import "../css/Incidents.css";

// Starts on the last 6 months and all care homes, like the other clinical pages.
const DEFAULT_FILTERS = startingFilters("6");

// The "Date range" choices: last 1, 3 or 6 months, or a custom From / To range.
const RANGE_CHOICES = ["1", "3", "6", "custom"];

export default function Incidents() {
  // ---- 1. The filters ----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  // ---- 2. The care homes: the picked ones, or all of them ----
  const master = useMasterData();   // { homes, loading, error }
  const homeIds = filters.homeIds.length > 0 ? filters.homeIds : master.homes.map((home) => home.id);

  // ---- 3. The data ----
  const incidents = useIncidents(filters.startDate, filters.endDate, homeIds);

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else if (incidents.loading) body = <Loader text="Loading incidents…" />;
  else if (incidents.error) body = <p className="empty">Could not load incidents ({incidents.error}). Check the API is running.</p>;
  else body = <IncidentTable incidents={incidents.data} />;

  return (
    <main className="page">
      <PageHeader title="Incidents" subtitle="Every incident logged during the period, with its type, injury, escalation and who was informed." />

      <FilterBar filters={filters} homes={master.homes} defaultFilters={DEFAULT_FILTERS} rangeChoices={RANGE_CHOICES}
        updateFilters={updateFilters} onReset={resetFilters} />

      <div className="occ">{body}</div>
    </main>
  );
}
