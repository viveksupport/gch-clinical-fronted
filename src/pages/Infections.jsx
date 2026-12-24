// Infections.jsx
// The Infection Register page: the page header, the filter bar (date range + care homes), the KPI cards and the list
// of infections.
//
// How it is built (the same way as Wounds.jsx and Occupancy.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/infections (useInfections): the infections open at some point in the period, plus kpi_count.
//              POST /clinical/infection_breakdown (useInfectionBreakdown): open / closed per home and per type,
//              new / resolved per month, and the open infections' reviews due or upcoming.
//              POST /clinical/infection_kpi (useInfectionKpi): the same KPI counts for each home (the care home table).
//              POST /clinical/infection_risk (useInfectionRisk): the open infections by risk band.
//              POST /clinical/infection_outcome (useInfectionOutcome): days to resolve, admission origin, and types per
//              care home.
//   4. Body:   InfectionKpiCards on top, then InfectionTabs with two tabs:
//                Clinical overview      InfectionHomeKpiTable (the cards per care home), InfectionMovementChart,
//                                       InfectionRiskChart and InfectionReviewPanel side by side, then the two InfectionRankLists (homes, types)
//                Outcome & resolution   InfectionResolutionChart with InfectionAdmissionPanel beside it,
//                                       then InfectionTypeHeatmap
//              and InfectionTable (the list of infections) at the end of the page, under whichever tab is open.

import { useMemo, useState } from "react";
import { Building2, LayoutDashboard, Microscope, Timer } from "lucide-react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import InfectionAdmissionPanel from "../components/infections/InfectionAdmissionPanel";
import InfectionHomeKpiTable from "../components/infections/InfectionHomeKpiTable";
import InfectionKpiCards from "../components/infections/InfectionKpiCards";
import InfectionMovementChart from "../components/infections/InfectionMovementChart";
import InfectionRankList from "../components/infections/InfectionRankList";
import InfectionResolutionChart from "../components/infections/InfectionResolutionChart";
import InfectionReviewPanel from "../components/infections/InfectionReviewPanel";
import InfectionRiskChart from "../components/infections/InfectionRiskChart";
import InfectionTabs from "../components/infections/InfectionTabs";
import InfectionTypeHeatmap from "../components/infections/InfectionTypeHeatmap";
import InfectionTable from "../components/infections/InfectionTable";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
import { useInfectionBreakdown } from "../hooks/useInfectionBreakdown";
import { useInfectionKpi } from "../hooks/useInfectionKpi";
import { useInfectionOutcome } from "../hooks/useInfectionOutcome";
import { useInfectionRisk } from "../hooks/useInfectionRisk";
import { useInfections } from "../hooks/useInfections";
import { niceDate } from "../components/wounds/woundFields";
import "../css/Occupancy.css";    // the shared cards, list and table look
import "../css/Wounds.css";       // the shared list cells (resident, status, review...)
import "../css/Infections.css";

// Starts on the last 6 months and all care homes, like the other clinical pages.
const DEFAULT_FILTERS = startingFilters("3");

// The "Date range" choices: last 1, 3 or 6 months, or a custom From / To range.
const RANGE_CHOICES = ["today", "yesterday", "week", "1", "3", "6", "custom"];

// The tabs under the KPI cards
const INFECTION_TABS = [
  { id: "overview", title: "Clinical overview", note: "Homes, movement, reviews and types", icon: LayoutDashboard },
  { id: "outcome", title: "Outcome & resolution", note: "Time to resolve, admission origin and types by home", icon: Timer },
];

export default function Infections() {
  // ---- 1. The filters ----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => setFilters(DEFAULT_FILTERS);
  const [tab, setTab] = useState(INFECTION_TABS[0].id);   // the tab under the KPI cards

  // ---- 2. The care homes: the picked ones, or all of them ----
  const master = useMasterData();   // { homes, loading, error }
  const homeIds = filters.homeIds.length > 0 ? filters.homeIds : master.homes.map((home) => home.id);

  // ---- 3. The data ----
  const infections = useInfections(filters.startDate, filters.endDate, homeIds);
  const breakdown = useInfectionBreakdown(filters.startDate, filters.endDate, homeIds);
  const homeKpi = useInfectionKpi(filters.startDate, filters.endDate, homeIds);   // the KPI counts per care home
  const outcome = useInfectionOutcome(filters.startDate, filters.endDate, homeIds); // the Outcome & resolution tab
  const risk = useInfectionRisk(filters.startDate, filters.endDate, homeIds);       // the Infection risk score card

  // The two ranked lists' items, in the list's own shape: { id, name, open, closed, all, group }
  const homeItems = useMemo(() => breakdown.byHome.map((row) => ({
    id: row.home_unique_id, name: row.care_home_name, group: null,
    open: row.open_infections, closed: row.closed_infections, all: row.all_infections,
  })), [breakdown.byHome]);
  const typeItems = useMemo(() => breakdown.byType.map((row) => ({
    id: row.infection_type, name: row.infection_type, group: row.infection_group,
    open: row.open_infections, closed: row.closed_infections, all: row.all_infections,
  })), [breakdown.byType]);

  const periodText = `${niceDate(filters.startDate)} – ${niceDate(filters.endDate)}`;

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else if (infections.loading) body = <Loader text="Loading infections…" />;
  else if (infections.error) body = <p className="empty">Could not load infections ({infections.error}). Check the API is running.</p>;
  else body = (
    <>
      <InfectionKpiCards kpi={infections.kpi} />

      <InfectionTabs tabs={INFECTION_TABS} active={tab} onChange={setTab} />

      {tab === "outcome" ? (
        <div role="tabpanel" id="in-panel-outcome" aria-labelledby="in-tab-outcome" className="in-ov wd-tab-panel">
          <div className="in-ov__row in-ov__row--outcome">
            <InfectionResolutionChart ranges={outcome.resolution} periodText={periodText}
              loading={outcome.loading} error={outcome.error} />
            <InfectionAdmissionPanel counts={outcome.admission} periodText={periodText}
              loading={outcome.loading} error={outcome.error} />
          </div>
          <InfectionTypeHeatmap types={outcome.types} homes={outcome.byHome} periodText={periodText}
            loading={outcome.loading} error={outcome.error} />
        </div>
      ) : (
        <div role="tabpanel" id="in-panel-overview" aria-labelledby="in-tab-overview" className="in-ov wd-tab-panel">
          <InfectionHomeKpiTable homes={homeKpi.byHome} total={homeKpi.kpi} periodText={periodText}
            loading={homeKpi.loading} error={homeKpi.error} />
          <div className="in-ov__row in-ov__row--three">
            <InfectionMovementChart months={breakdown.byMonth} periodText={periodText}
              loading={breakdown.loading} error={breakdown.error} />
            <InfectionRiskChart bands={risk.bands} total={risk.total} loading={risk.loading} error={risk.error} />
            <InfectionReviewPanel counts={breakdown.reviews} loading={breakdown.loading} error={breakdown.error} />
          </div>
          <div className="in-ov__row">
            <InfectionRankList title="Infections by care home" subtitle="Open now and cleared in the period, per home"
              icon={Building2} items={homeItems} unit={["home", "homes"]} loading={breakdown.loading} error={breakdown.error} />
            <InfectionRankList title="Infections by type" subtitle="Respiratory and UTI tagged, most common first"
              icon={Microscope} items={typeItems} unit={["type", "types"]} loading={breakdown.loading} error={breakdown.error} />
          </div>
        </div>
      )}

      {/* The list of infections: the end of the page, the same under both tabs (its filters stay when the tab changes) */}
      <InfectionTable infections={infections.data} />
    </>
  );

  return (
    <main className="page">
      <PageHeader title="Infection Register" subtitle="Every infection open during the period, with antibiotics, barrier nursing and reviews." />

      <FilterBar filters={filters} homes={master.homes} defaultFilters={DEFAULT_FILTERS} rangeChoices={RANGE_CHOICES}
        updateFilters={updateFilters} onReset={resetFilters} />

      <div className="occ">{body}</div>
    </main>
  );
}
