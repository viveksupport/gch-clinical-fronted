// Wounds.jsx
// The Wound Summary page: the page header, the filter bar (date range + care homes), the KPI cards and the list of wounds.
//
// How it is built (the same way as Occupancy.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/wounds (useWounds): the wounds open at some point in the period (the table).
//              POST /clinical/wound_kpi (useWoundKpi): the KPI cards' numbers (also the table's filter counts).
//              POST /clinical/wound_breakdown (useWoundBreakdown): new / closed per month, review / treatment
//              overdue vs upcoming, and open / closed per care home and per wound type.
//   4. Body:   WoundKpiCards on top, then WoundTabs (Executive clinical overview / Wound outcome & healing /
//              Pressure injuries & net movement). The outcome tab (POST /clinical/wound_outcome, useWoundOutcome):
//              WoundHealingChart and WoundProgressionChart side by side, then WoundTypeHeatmap. The overview tab holds:
//              WoundHomeKpiTable (the same counts per care home), then the two WoundBreakdownCharts (by home, then by type), then
//              (the care home one with WoundOriginPanel beside it: pre-existing / outside / in service; the wound type
//              one with WoundActionPanel beside it: reviews / treatments), then WoundMovementChart (new vs closed per
//              month) with WoundRiskChart beside it (POST /clinical/wound_risk, useWoundRisk: open wounds by risk band),
//              and the WoundTable (the list of wounds) last. The same WoundTable (woundList) also ends the other two tabs.
//   Repeat wounds (POST /clinical/wound_repeat_users, useWoundRepeatUsers): the top 10 residents with 2+ new wounds,
//   shown just above the wound list on every tab. Cross filter: clicking a name puts it in the wound list's search box
//   and scrolls to the list; clicking it again, clearing or changing the search, or Reset shows everyone again.

import { useMemo, useRef, useState } from "react";
import { HeartPulse, Layers, LayoutDashboard } from "lucide-react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import WoundActionPanel from "../components/wounds/WoundActionPanel";
import WoundBreakdownChart from "../components/wounds/WoundBreakdownChart";
import WoundCategoryChart from "../components/wounds/WoundCategoryChart";
import WoundHealingChart from "../components/wounds/WoundHealingChart";
import WoundHomeKpiTable from "../components/wounds/WoundHomeKpiTable";
import WoundProgressionChart from "../components/wounds/WoundProgressionChart";
import WoundTypeHeatmap from "../components/wounds/WoundTypeHeatmap";
import WoundKpiCards from "../components/wounds/WoundKpiCards";
import WoundMovementChart from "../components/wounds/WoundMovementChart";
import WoundNetMovementChart from "../components/wounds/WoundNetMovementChart";
import WoundOriginPanel from "../components/wounds/WoundOriginPanel";
import WoundRiskChart from "../components/wounds/WoundRiskChart";
import WoundRepeatUsers from "../components/wounds/WoundRepeatUsers";
import WoundTable from "../components/wounds/WoundTable";
import { WoundTabPlaceholder, WoundTabs } from "../components/wounds/WoundTabs";
import { fullName, niceDate } from "../components/wounds/woundFields";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
import { useWoundBreakdown } from "../hooks/useWoundBreakdown";
import { useWoundCategory } from "../hooks/useWoundCategory";
import { useWoundKpi } from "../hooks/useWoundKpi";
import { useWoundOutcome } from "../hooks/useWoundOutcome";
import { useWoundRisk } from "../hooks/useWoundRisk";
import { useWounds } from "../hooks/useWounds";
import { useWoundRepeatUsers } from "../hooks/useWoundRepeatUsers";
import "../css/Occupancy.css";   // the shared cards, list and table look
import "../css/Wounds.css";
import "../css/Accidents.css";  // the Repeat wounds card (.ac-rf) and its Export button (.ac-export), shared with Accidents

// Starts on the last 6 months and all care homes, like the Occupancy page.
const DEFAULT_FILTERS = startingFilters("3");

// The "Date range" choices: last 1, 3 or 6 months, or a custom From / To range.
const RANGE_CHOICES = ["today", "yesterday", "week", "1", "3", "6", "custom"];

// The tabs under the KPI cards. The overview holds everything built so far; the other two show what is coming.
const WOUND_TABS = [
  { id: "overview", title: "Executive clinical overview", icon: LayoutDashboard,
    note: "Homes, trends and wound list" },
  { id: "outcome", title: "Wound outcome & healing", icon: HeartPulse,
    note: "Healing time and progression" },
  { id: "pressure", title: "Pressure injuries & net movement", icon: Layers,
    note: "Categories and new vs closed" },
];

// The heat map's wording when it shows pressure injury categories per home (WoundTypeHeatmap labels)
const CATEGORY_LABELS = {
  title: "Pressure injury categories by care home",
  subtitle: "every pressure injury in the period, by category; darker = more",
  columnTitle: "Category",
  columnNote: (count) => `${count} categories · least to most severe`,
  emptyText: "No pressure injuries in this period.",
};

export default function Wounds() {
  // ---- 1. The filters ----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [tab, setTab] = useState(WOUND_TABS[0].id);   // the tab under the KPI cards
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => { setFilters(DEFAULT_FILTERS); setResident(null); };

  // The resident picked in Repeat wounds: { user_id, name, at } puts their name in the wound list's search (null = none).
  // `at` makes every click a new object, so clicking the same name after editing the search puts it back.
  const [resident, setResident] = useState(null);
  const listRef = useRef(null);   // the wound list, scrolled into view when a resident is picked
  const pickResident = (picked) => {
    if (resident?.user_id === picked.user_id) { setResident(null); return; }   // the same name again: show everyone
    setResident({ user_id: picked.user_id, name: fullName(picked), at: Date.now() });
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ---- 2. The care homes: the picked ones, or all of them ----
  const master = useMasterData();   // { homes, loading, error }
  const homeIds = filters.homeIds.length > 0 ? filters.homeIds : master.homes.map((home) => home.id);

  // ---- 3. The data ----
  const wounds = useWounds(filters.startDate, filters.endDate, homeIds);
  const woundKpi = useWoundKpi(filters.startDate, filters.endDate, homeIds);
  const breakdown = useWoundBreakdown(filters.startDate, filters.endDate, homeIds);
  const outcome = useWoundOutcome(filters.startDate, filters.endDate, homeIds);   // the Wound outcome & healing tab
  const risk = useWoundRisk(filters.startDate, filters.endDate, homeIds);         // the Wound risk score card
  const category = useWoundCategory(filters.startDate, filters.endDate, homeIds); // the Pressure injuries tab
  const repeat = useWoundRepeatUsers(filters.startDate, filters.endDate, homeIds);  // top 10 residents, 2+ new wounds

  // The categories per home in the heat map's shape: columns { key, wound_type, count }, rows with total_wounds
  const categoryColumns = useMemo(() => category.categories.map((row) => ({
    key: row.key, wound_type: row.category, count: row.count,
  })), [category.categories]);
  const categoryHomes = useMemo(() => category.byHome.map((home) => ({ ...home, total_wounds: home.total })),
    [category.byHome]);

  // The two charts' items, in the chart's own shape: { id, name, open, closed }
  const homeItems = useMemo(() => breakdown.byHome.map((row) => ({
    id: row.home_unique_id, name: row.care_home_name, open: row.open_wounds, closed: row.closed_wounds,
  })), [breakdown.byHome]);
  const typeItems = useMemo(() => breakdown.byType.map((row) => ({
    id: row.wound_type, name: row.wound_type, open: row.open_wounds, closed: row.closed_wounds,
  })), [breakdown.byType]);

  const periodText = `${niceDate(filters.startDate)} – ${niceDate(filters.endDate)}`;

  // The Repeat wounds card, then the list of wounds: the last things on every tab (the same list and filters on each)
  const woundList = (
    <>
      <WoundRepeatUsers residents={repeat.residents} periodText={periodText} loading={repeat.loading} error={repeat.error}
        selectedId={resident?.user_id ?? null} onSelect={pickResident} />
      <div ref={listRef} className="wd-table-last ac-list-anchor">
        {wounds.loading ? <Loader text="Loading wounds…" />
          : wounds.error ? <p className="empty">Could not load wounds ({wounds.error}). Check the API is running.</p>
          : <WoundTable wounds={wounds.data} kpi={woundKpi.kpi} actions={breakdown.actions}
              resident={resident} onClearResident={() => setResident(null)} />}
      </div>
    </>
  );

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else body = (
    <>
      {woundKpi.loading ? <Loader text="Loading wound figures…" />
        : woundKpi.error ? <p className="empty">Could not load the wound figures ({woundKpi.error}). Check the API is running.</p>
        : <WoundKpiCards kpi={woundKpi.kpi} />}
      <WoundTabs tabs={WOUND_TABS} active={tab} onChange={setTab} />

      {tab === "outcome" ? (
        <div role="tabpanel" id="wd-panel-outcome" aria-labelledby="wd-tab-outcome" className="wd-tab-panel">
          <div className="wd-out-row">
            <WoundHealingChart rows={outcome.healing} periodText={periodText} loading={outcome.loading} error={outcome.error} />
            <WoundProgressionChart rows={outcome.progression} periodText={periodText} loading={outcome.loading} error={outcome.error} />
          </div>
          <WoundTypeHeatmap homes={outcome.byHome} types={outcome.types} periodText={periodText}
            loading={outcome.loading} error={outcome.error} />
          {woundList}
        </div>
      ) : tab === "pressure" ? (
        <div role="tabpanel" id="wd-panel-pressure" aria-labelledby="wd-tab-pressure" className="wd-tab-panel">
          <div className="wd-out-row wd-pi-row">
            <WoundCategoryChart rows={category.categories} total={category.total} periodText={periodText}
              loading={category.loading} error={category.error} />
            <WoundNetMovementChart rows={category.movement} periodText={periodText}
              loading={category.loading} error={category.error} />
          </div>
          <WoundTypeHeatmap homes={categoryHomes} types={categoryColumns} periodText={periodText}
            loading={category.loading} error={category.error} labels={CATEGORY_LABELS} />
          {woundList}
        </div>
      ) : tab !== "overview" ? (
        <div role="tabpanel" id={`wd-panel-${tab}`} aria-labelledby={`wd-tab-${tab}`}>
          <WoundTabPlaceholder tab={WOUND_TABS.find((item) => item.id === tab)} />
        </div>
      ) : (
      <div role="tabpanel" id="wd-panel-overview" aria-labelledby="wd-tab-overview" className="wd-tab-panel">
      <WoundHomeKpiTable homes={woundKpi.byHome} total={woundKpi.kpi} periodText={periodText}
        loading={woundKpi.loading} error={woundKpi.error} />
      {breakdown.error ? (
        <p className="empty">Could not load the charts ({breakdown.error}). Check the API is running.</p>
      ) : (
        <div className="wd-hc-pair">
          <div className="wd-home-row">
            <WoundBreakdownChart title="Open and closed wounds by care home" nameHeading="Care home" unit={["home", "homes"]} theme="indigo"
              items={homeItems} periodText={periodText} />
            <WoundOriginPanel counts={breakdown.origin} periodText={periodText}
              loading={breakdown.loading} error={breakdown.error} />
          </div>
          <div className="wd-home-row">
            <WoundBreakdownChart title="Open and closed wounds by wound type" nameHeading="Wound type" unit={["type", "types"]} theme="teal"
              items={typeItems} periodText={periodText} />
            <WoundActionPanel counts={breakdown.actions} loading={breakdown.loading} error={breakdown.error} />
          </div>
          <div className="wd-move-row">
            <WoundMovementChart months={breakdown.byMonth} startDate={filters.startDate} endDate={filters.endDate}
              loading={breakdown.loading} error={breakdown.error} />
            <WoundRiskChart bands={risk.bands} total={risk.total} loading={risk.loading} error={risk.error} />
          </div>
        </div>
      )}
      {woundList}
      </div>
      )}
    </>
  );

  return (
    <main className="page">
      <PageHeader title="Wound Summary" subtitle="Every wound open during the period, with its status, progression and Waterlow score." />

      <FilterBar filters={filters} homes={master.homes} defaultFilters={DEFAULT_FILTERS} rangeChoices={RANGE_CHOICES}
        updateFilters={updateFilters} onReset={resetFilters} />

      <div className="occ">{body}</div>
    </main>
  );
}
