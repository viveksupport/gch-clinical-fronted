// useWounds.js
// The Wound Summary page's data: { data, kpi, loading, error }.
//
//   useWounds(startDate, endDate, homeIds)
//     the wounds in these homes during the period (data = the list, [] until it arrives)
//     and the KPI cards' numbers (kpi = the reply's kpi_count, null until it arrives).

import { getWounds } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWounds(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("wounds", getWounds, startDate, endDate, homeIds);
  return {
    ...query,
    data: query.data?.data ?? [],             // the reply's list ([] until it arrives)
    kpi: query.data?.kpi_count ?? null,       // the reply's kpi_count (null until it arrives)
  };
}
