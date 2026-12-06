// useWoundOutcome.js
// The "Wound outcome & healing" tab's data (POST /clinical/wound_outcome).
//
//   useWoundOutcome(startDate, endDate, homeIds)
//     healing     = healing_time: [{ range, min_days, max_days, count }] ([] until it arrives)
//     progression = progression: [{ progression, count }] ([] until it arrives)
//     types       = wound_types: [{ key, wound_type, count }] ([] until it arrives)
//     byHome      = wound_type_by_home: [{ home_unique_id, care_home_name, total_wounds, <type key>: count, ... }]
//     plus loading / error, like every other data hook

import { getWoundOutcome } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWoundOutcome(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("woundOutcome", getWoundOutcome, startDate, endDate, homeIds);
  const data = query.data?.data;
  return {
    ...query,
    healing: data?.healing_time ?? [],
    progression: data?.progression ?? [],
    types: data?.wound_types ?? [],
    byHome: data?.wound_type_by_home ?? [],
  };
}
