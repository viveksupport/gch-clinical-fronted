// Accidents.jsx
// The Accidents page: the page header, the filter bar (date range + care homes) and the list of accidents.
//
// How it is built (the same way as Infections.jsx and Wounds.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/accidents (useAccidents): the accidents logged in the period.
//              POST /clinical/accident_kpi (useAccidentKpi): the KPI cards' and panels' numbers.
//   4. Body:   AccidentKpiCards (four cards), then AccidentBreakdownPanels (injury outcome / fall classification /
//              clinical & emergency response), then AccidentWeeklyChart and AccidentShiftHeatmap side by side
//              (POST /clinical/accident_weekly, useAccidentWeekly), then the care home and location breakdowns
//              (AccidentCrossTab, POST /clinical/accident_multidata, useAccidentMultidata), then the top 10 repeat
//              fallers (AccidentRepeatFallers, POST /clinical/accident_repeat_fallers), then AccidentTable.
//   Every card except the KPI cards and panels has an Export button that downloads its data as a .csv file.
//   Cross filter: clicking a name in Repeat fallers puts it in the accident list's search box and scrolls to the list;
//   clicking it again, clearing or changing the search, or Reset shows everyone again.

import { useRef, useState } from "react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import AccidentTable from "../components/accidents/AccidentTable";
import AccidentKpiCards from "../components/accidents/AccidentKpiCards";
import AccidentBreakdownPanels from "../components/accidents/AccidentBreakdownPanels";
import AccidentWeeklyChart from "../components/accidents/AccidentWeeklyChart";
import AccidentShiftHeatmap from "../components/accidents/AccidentShiftHeatmap";
import AccidentCrossTab from "../components/accidents/AccidentCrossTab";
import AccidentRepeatFallers from "../components/accidents/AccidentRepeatFallers";
import { fullName, niceLabel } from "../components/accidents/accidentFields";
import { niceDate } from "../components/wounds/woundFields";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
import { useAccidents } from "../hooks/useAccidents";
import { useAccidentKpi } from "../hooks/useAccidentKpi";
import { useAccidentWeekly } from "../hooks/useAccidentWeekly";
import { useAccidentMultidata } from "../hooks/useAccidentMultidata";
import { useAccidentRepeatFallers } from "../hooks/useAccidentRepeatFallers";
import { Building2, MapPin } from "lucide-react";
import "../css/Occupancy.css";    // the shared cards, list and table look
import "../css/Wounds.css";       // the shared list cells (resident, status...)
import "../css/Infections.css";   // the sortable column headings (.in-sort)
import "../css/Accidents.css";

// Starts on the last 3 months and all care homes.
const DEFAULT_FILTERS = startingFilters("3");

// The "Date range" choices: last 1, 3 or 6 months, or a custom From / To range.
const RANGE_CHOICES = ["today", "yesterday", "week", "1", "3", "6", "custom"];

// The breakdowns' tabs: which accident_multidata list each one shows, and which field is its columns
const homeName = (row) => row.home_name;
const locationName = (row) => niceLabel(row.location);
const homeViews = (data) => [
  { key: "fall", label: "Fall type", rows: data?.homevsfall ?? [], rowKey: "home_id", rowName: homeName, column: "fall_type" },
  { key: "location", label: "Location", rows: data?.homevslocation ?? [], rowKey: "home_id", rowName: homeName, column: "location" },
  { key: "injury", label: "Injury", rows: data?.homevsinjury ?? [], rowKey: "home_id", rowName: homeName, column: "injury" },
  { key: "head", label: "Head strike", rows: data?.homevsheadstrike ?? [], rowKey: "home_id", rowName: homeName, column: "head_strike" },
  { key: "emergency", label: "Emergency", rows: data?.homevsemergency ?? [], rowKey: "home_id", rowName: homeName, column: "emergency_call" },
  { key: "mobility", label: "Mobility", rows: data?.homevsmobility ?? [], rowKey: "home_id", rowName: homeName, column: "mobility_after" },
  { key: "shift", label: "Shift", rows: data?.homevsshift ?? [], rowKey: "home_id", rowName: homeName, column: "shift_type" },
];
const locationViews = (data) => [
  { key: "injury", label: "Injury", rows: data?.locationvsinjury ?? [], rowKey: "location", rowName: locationName, column: "injury" },
  { key: "fall", label: "Fall type", rows: data?.locationvsfalltype ?? [], rowKey: "location", rowName: locationName, column: "fall_type" },
];

export default function Accidents() {
  // ---- 1. The filters ----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => { setFilters(DEFAULT_FILTERS); setResident(null); };

  // The resident picked in Repeat fallers: { user_id, name, at } puts their name in the accident list's search (null = none).
  // `at` makes every click a new object, so clicking the same name after editing the search puts it back.
  const [resident, setResident] = useState(null);
  const listRef = useRef(null);   // the accident list, scrolled into view when a resident is picked
  const pickResident = (picked) => {
    if (resident?.user_id === picked.user_id) { setResident(null); return; }   // the same name again: show everyone
    setResident({ user_id: picked.user_id, name: fullName(picked), at: Date.now() });
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ---- 2. The care homes: the picked ones, or all of them ----
  const master = useMasterData();   // { homes, loading, error }
  const homeIds = filters.homeIds.length > 0 ? filters.homeIds : master.homes.map((home) => home.id);

  // ---- 3. The data ----
  const accidents = useAccidents(filters.startDate, filters.endDate, homeIds);
  const accidentKpi = useAccidentKpi(filters.startDate, filters.endDate, homeIds);
  const weekly = useAccidentWeekly(filters.startDate, filters.endDate, homeIds);   // weekly trend + shift heat map
  const multi = useAccidentMultidata(filters.startDate, filters.endDate, homeIds);  // care home / location breakdowns
  const repeat = useAccidentRepeatFallers(filters.startDate, filters.endDate, homeIds);   // top 10 repeat fallers
  const periodText = `${niceDate(filters.startDate)} – ${niceDate(filters.endDate)}`;

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else body = (
    <>
      {/* the figures load on their own, so a slow list never holds up the cards (and the other way round) */}
      {accidentKpi.loading ? <Loader text="Loading accident figures…" />
        : accidentKpi.error ? <p className="empty">Could not load the accident figures ({accidentKpi.error}). Check the API is running.</p>
        : <>
            <AccidentKpiCards kpi={accidentKpi.kpi} />
            <AccidentBreakdownPanels kpi={accidentKpi.kpi} periodText={periodText} />
          </>}

      {/* the weekly trend and the shift heat map: each card shows its own loading / error */}
      <div className="ac-wk-row">
        <AccidentWeeklyChart weeks={weekly.weeks} periodText={periodText} loading={weekly.loading} error={weekly.error} />
        <AccidentShiftHeatmap heatmap={weekly.heatmap} periodText={periodText} loading={weekly.loading} error={weekly.error} />
      </div>

      {/* the care home and location breakdowns: each card shows its own loading / error */}
      <div className="ac-xt-row">
        <AccidentCrossTab title="Care home breakdown" icon={Building2} rowHeading="Care home"
          subtitle={`Each home's accidents by fall type, location, injury and more · ${periodText}`}
          views={homeViews(multi.multidata)} loading={multi.loading} error={multi.error} exportName="care-home-breakdown"
          foot="Homes with the most accidents first. Homes with no accidents in the period are not listed. Hover a cell for its share of the home's accidents." />
        <AccidentCrossTab title="Location breakdown" icon={MapPin} rowHeading="Location"
          subtitle={`Where accidents happened, by injury and fall type, all selected homes · ${periodText}`}
          views={locationViews(multi.multidata)} loading={multi.loading} error={multi.error} exportName="location-breakdown"
          foot="Locations with the most accidents first. Location and injury are read from the carer's note." />
      </div>

      <AccidentRepeatFallers residents={repeat.residents} totalRepeat={accidentKpi.kpi?.repeat_fallers ?? null}
        periodText={periodText} loading={repeat.loading} error={repeat.error}
        selectedId={resident?.user_id ?? null} onSelect={pickResident} />

      <div ref={listRef} className="ac-list-anchor">
        {accidents.loading ? <Loader text="Loading accidents…" />
          : accidents.error ? <p className="empty">Could not load accidents ({accidents.error}). Check the API is running.</p>
          : <AccidentTable accidents={accidents.data} resident={resident} onClearResident={() => setResident(null)} />}
      </div>
    </>
  );

  return (
    <main className="page">
      <PageHeader title="Accidents" subtitle="Every accident logged during the period, with injury, response and who was informed." />

      <FilterBar filters={filters} homes={master.homes} defaultFilters={DEFAULT_FILTERS} rangeChoices={RANGE_CHOICES}
        updateFilters={updateFilters} onReset={resetFilters} />

      <div className="occ">{body}</div>
    </main>
  );
}
