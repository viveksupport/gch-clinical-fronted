// Incidents.jsx
// The Incidents page: the page header, the filter bar (date range + care homes) and the list of incidents.
//
// How it is built (the same way as Accidents.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/incidents (useIncidents): the incidents logged in the period.
//              POST /clinical/incident_kpi (useIncidentKpi): the KPI cards' numbers.
//              POST /clinical/incident_weekly (useIncidentWeekly): incidents per week, and per day of the week and shift.
//              POST /clinical/incident_multidata (useIncidentMultidata): the care home and by-shift breakdowns.
//   4. Body:   IncidentKpiCards (six cards), then IncidentWeeklyChart and IncidentShiftHeatmap side by side
//              (as on the Accidents page), then the breakdowns (IncidentCrossTab: by care home, and type / location
//              by shift), then IncidentRepeatUsers, then IncidentTable (the list of incidents).
//              POST /clinical/incident_repeat_users (useIncidentRepeatUsers): the top 10 residents with 2+ incidents.
//   Cross filter: clicking a name in Repeat incidents puts it in the incident list's search box and scrolls to the list;
//   clicking it again, clearing or changing the search, or Reset shows everyone again.
//              Each loads on its own, so a slow list never holds up the cards (and the other way round).

import { useRef, useState } from "react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import IncidentTable from "../components/incidents/IncidentTable";
import IncidentKpiCards from "../components/incidents/IncidentKpiCards";
import IncidentWeeklyChart from "../components/incidents/IncidentWeeklyChart";
import IncidentShiftHeatmap from "../components/incidents/IncidentShiftHeatmap";
import IncidentCrossTab from "../components/incidents/IncidentCrossTab";
import IncidentRepeatUsers from "../components/incidents/IncidentRepeatUsers";
import { fullName, niceDate, niceLabel } from "../components/incidents/incidentFields";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
import { useIncidents } from "../hooks/useIncidents";
import { useIncidentKpi } from "../hooks/useIncidentKpi";
import { useIncidentWeekly } from "../hooks/useIncidentWeekly";
import { useIncidentMultidata } from "../hooks/useIncidentMultidata";
import { useIncidentRepeatUsers } from "../hooks/useIncidentRepeatUsers";
import { Building2, Clock } from "lucide-react";
import "../css/Occupancy.css";    // the shared cards, list and table look
import "../css/Wounds.css";       // the shared list cells (resident, status...)
import "../css/Infections.css";   // the sortable column headings (.in-sort)
import "../css/Accidents.css";   // the injury pill, yes / no cells and the details panel (shared with Accidents)
import "../css/Incidents.css";

// Starts on the last 3 months and all care homes.
const DEFAULT_FILTERS = startingFilters("3");

// The "Date range" choices: last 1, 3 or 6 months, or a custom From / To range.
const RANGE_CHOICES = ["today", "yesterday", "week", "1", "3", "6", "custom"];

// The breakdowns' tabs: which incident_multidata list each one shows, and which field is its columns
const homeName = (row) => row.home_name;
const homeViews = (data) => [
  { key: "type", label: "Incident type", rows: data?.homevstype ?? [], rowKey: "home_id", rowName: homeName, column: "incident_type" },
  { key: "location", label: "Location", rows: data?.homevslocation ?? [], rowKey: "home_id", rowName: homeName, column: "location" },
  { key: "injury", label: "Injury", rows: data?.homevsinjury ?? [], rowKey: "home_id", rowName: homeName, column: "injury" },
  { key: "shift", label: "Shift", rows: data?.homevsshift ?? [], rowKey: "home_id", rowName: homeName, column: "shift_type" },
  { key: "involved", label: "Involved", rows: data?.homevsinvolved ?? [], rowKey: "home_id", rowName: homeName, column: "involved" },
  { key: "escalation", label: "Escalation", rows: data?.homevsescalation ?? [], rowKey: "home_id", rowName: homeName, column: "escalation" },
];
const shiftViews = (data) => [
  { key: "type", label: "Incident type", rows: data?.typevsshift ?? [], rowKey: "incident_type",
    rowName: (row) => row.incident_type, column: "shift_type" },
  { key: "location", label: "Location", rows: data?.locationvsshift ?? [], rowKey: "location",
    rowName: (row) => niceLabel(row.location), column: "shift_type" },
];

export default function Incidents() {
  // ---- 1. The filters ----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => { setFilters(DEFAULT_FILTERS); setResident(null); };

  // The resident picked in Repeat incidents: { user_id, name, at } puts their name in the incident list's search (null = none).
  // `at` makes every click a new object, so clicking the same name after editing the search puts it back.
  const [resident, setResident] = useState(null);
  const listRef = useRef(null);   // the incident list, scrolled into view when a resident is picked
  const pickResident = (picked) => {
    if (resident?.user_id === picked.user_id) { setResident(null); return; }   // the same name again: show everyone
    setResident({ user_id: picked.user_id, name: fullName(picked), at: Date.now() });
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ---- 2. The care homes: the picked ones, or all of them ----
  const master = useMasterData();   // { homes, loading, error }
  const homeIds = filters.homeIds.length > 0 ? filters.homeIds : master.homes.map((home) => home.id);

  // ---- 3. The data ----
  const incidents = useIncidents(filters.startDate, filters.endDate, homeIds);
  const incidentKpi = useIncidentKpi(filters.startDate, filters.endDate, homeIds);
  const weekly = useIncidentWeekly(filters.startDate, filters.endDate, homeIds);   // weekly trend + shift heat map
  const multi = useIncidentMultidata(filters.startDate, filters.endDate, homeIds);  // the breakdowns
  const repeat = useIncidentRepeatUsers(filters.startDate, filters.endDate, homeIds);   // top 10 residents, 2+ incidents

  // "01 Sep 2026 – 14 Dec 2026", shown under the charts' titles
  const periodText = `${niceDate(filters.startDate)} – ${niceDate(filters.endDate)}`;

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else body = (
    <>
      {incidentKpi.loading ? <Loader text="Loading incident figures…" />
        : incidentKpi.error ? <p className="empty">Could not load the incident figures ({incidentKpi.error}). Check the API is running.</p>
        : <IncidentKpiCards kpi={incidentKpi.kpi} />}

      {/* the weekly trend and the shift heat map, side by side (the Accidents page's .ac-wk-row layout) */}
      <div className="ac-wk-row">
        <IncidentWeeklyChart weeks={weekly.weeks} periodText={periodText} loading={weekly.loading} error={weekly.error} />
        <IncidentShiftHeatmap heatmap={weekly.heatmap} periodText={periodText} loading={weekly.loading} error={weekly.error} />
      </div>

      {/* the care home and by-shift breakdowns, side by side: each card shows its own loading / error */}
      <div className="ac-xt-row">
        <IncidentCrossTab title="Care home breakdown" icon={Building2} rowHeading="Care home"
          subtitle={`Each home's incidents by type, location, injury, shift, who was involved and escalation · ${periodText}`}
          views={homeViews(multi.multidata)} loading={multi.loading} error={multi.error} exportName="incident-home-breakdown"
          foot="Homes with the most incidents first. Involved and Escalation: an incident can count in more than one column (e.g. police and safeguarding). Hover a cell for its share of the home's row." />
        <IncidentCrossTab title="Shift breakdown" icon={Clock} rowHeading="Type / location"
          subtitle={`Which shift incidents happen on, by incident type and by location, all selected homes · ${periodText}`}
          views={shiftViews(multi.multidata)} loading={multi.loading} error={multi.error} exportName="incident-shift-breakdown"
          foot="Most incidents first. Shifts by the time the incident was logged (UK time); location is read from the carer's note." />
      </div>

      <IncidentRepeatUsers residents={repeat.residents} periodText={periodText} loading={repeat.loading} error={repeat.error}
        selectedId={resident?.user_id ?? null} onSelect={pickResident} />

      <div ref={listRef} className="ac-list-anchor">
        {incidents.loading ? <Loader text="Loading incidents…" />
          : incidents.error ? <p className="empty">Could not load incidents ({incidents.error}). Check the API is running.</p>
          : <IncidentTable incidents={incidents.data} resident={resident} onClearResident={() => setResident(null)} />}
      </div>
    </>
  );

  return (
    <main className="page">
      <PageHeader title="Incidents" subtitle="Every incident logged during the period, with its type, injury, escalation and who was informed." />

      <FilterBar filters={filters} homes={master.homes} defaultFilters={DEFAULT_FILTERS} rangeChoices={RANGE_CHOICES}
        updateFilters={updateFilters} onReset={resetFilters} />

      <div className="occ">{body}</div>
    </main>
  );
}
