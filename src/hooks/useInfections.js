// useInfections.js
// The Infection Register page's data: { data, kpi, loading, error }.
//
//   useInfections(startDate, endDate, homeIds)
//     the infections in these homes during the period (data = the list, [] until it arrives)
//     and the KPI cards' numbers (kpi = the reply's kpi_count, null until it arrives).

import { getInfections } from "../api/infectionsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useInfections(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("infections", getInfections, startDate, endDate, homeIds);
  return {
    ...query,
    data: query.data?.data ?? [],             // the reply's list ([] until it arrives)
    kpi: query.data?.kpi_count ?? null,       // the reply's kpi_count (null until it arrives)
  };
}
