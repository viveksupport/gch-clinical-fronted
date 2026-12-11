// useAccidentKpi.js
// The Accidents page's KPI cards and breakdown panels, from their own API (POST /clinical/accident_kpi).
//
//   useAccidentKpi(startDate, endDate, homeIds)
//     kpi = the reply's data: { total_accidents, unwitnessed_falls, emergency_escalations, repeat_fallers,
//           injury_outcome, fall_classification, clinical_emergency_response } (null until it arrives)
//     plus loading / error, like every other data hook

import { getAccidentKpi } from "../api/accidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useAccidentKpi(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("accidentKpi", getAccidentKpi, startDate, endDate, homeIds);
  return {
    ...query,
    kpi: query.data?.data ?? null,
  };
}
