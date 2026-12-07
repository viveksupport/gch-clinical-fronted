// useInfectionKpi.js
// The Infection Register page's care home list: POST /clinical/infection_kpi.
//
//   useInfectionKpi(startDate, endDate, homeIds)
//     kpi    = the reply's data: the KPI counts for every selected home together (null until it arrives)
//     byHome = the reply's kpi_by_home: the same counts for each home, A to Z ([] until it arrives)
//     plus loading / error, like every other data hook

import { getInfectionKpi } from "../api/infectionsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useInfectionKpi(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("infectionKpi", getInfectionKpi, startDate, endDate, homeIds);
  return {
    ...query,
    kpi: query.data?.data ?? null,
    byHome: query.data?.kpi_by_home ?? [],
  };
}
