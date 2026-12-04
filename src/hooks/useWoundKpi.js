// useWoundKpi.js
// The Wound Summary page's KPI cards, from their own API (POST /clinical/wound_kpi).
//
//   useWoundKpi(startDate, endDate, homeIds)
//     kpi = the reply's data: { active_wounds, new_wounds, closed_wounds, open_wounds, ... } (null until it arrives)
//     byHome = the reply's kpi_by_home: the same counts per care home, A to Z ([] until it arrives)
//     plus loading / error, like every other data hook

import { getWoundKpi } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWoundKpi(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("woundKpi", getWoundKpi, startDate, endDate, homeIds);
  return {
    ...query,
    kpi: query.data?.data ?? null,
    byHome: query.data?.kpi_by_home ?? [],
  };
}
