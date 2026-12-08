// useInfectionRisk.js
// The Infection risk score card on the Clinical overview tab (POST /clinical/infection_risk).
//
//   useInfectionRisk(startDate, endDate, homeIds)
//     bands = the reply's bands: [{ band, min_score, max_score, count, percentage, infections: [...] }]
//             (Critical, High, Medium, Routine; [] until it arrives)
//     total = the reply's total_open_infections (0 until it arrives)
//     plus loading / error, like every other data hook

import { getInfectionRisk } from "../api/infectionsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useInfectionRisk(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("infectionRisk", getInfectionRisk, startDate, endDate, homeIds);
  return {
    ...query,
    bands: query.data?.data?.bands ?? [],
    total: query.data?.data?.total_open_infections ?? 0,
  };
}
