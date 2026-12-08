// useWoundRisk.js
// The Wound risk score card on the Executive clinical overview tab (POST /clinical/wound_risk).
//
//   useWoundRisk(startDate, endDate, homeIds)
//     bands = the reply's bands: [{ band, min_score, max_score, count, percentage, wounds: [...] }]
//             (Critical, High, Medium, Routine; [] until it arrives)
//     total = the reply's total_open_wounds (0 until it arrives)
//     plus loading / error, like every other data hook

import { getWoundRisk } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWoundRisk(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("woundRisk", getWoundRisk, startDate, endDate, homeIds);
  return {
    ...query,
    bands: query.data?.data?.bands ?? [],
    total: query.data?.data?.total_open_wounds ?? 0,
  };
}
