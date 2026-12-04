// useWounds.js
// The Wound Summary page's list of wounds: { data, loading, error }.
//
//   useWounds(startDate, endDate, homeIds)
//     the wounds in these homes during the period (data = the list, [] until it arrives).
//     The KPI cards' numbers come from their own API: useWoundKpi.js (POST /clinical/wound_kpi).

import { getWounds } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWounds(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("wounds", getWounds, startDate, endDate, homeIds);
  return {
    ...query,
    data: query.data?.data ?? [],             // the reply's list ([] until it arrives)
  };
}
