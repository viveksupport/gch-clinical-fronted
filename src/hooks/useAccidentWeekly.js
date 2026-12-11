// useAccidentWeekly.js
// The Accidents page's weekly trend chart and shift heat map, from POST /clinical/accident_weekly.
//
//   useAccidentWeekly(startDate, endDate, homeIds)
//     weeks   = data.weekly_trend: [{ week_start, week_end, week_label, is_partial, accidents }] ([] until it arrives)
//     heatmap = data.shift_heatmap: { shifts, days, max_count, unknown_shift } (null until it arrives)
//     plus loading / error, like every other data hook

import { getAccidentWeekly } from "../api/accidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useAccidentWeekly(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("accidentWeekly", getAccidentWeekly, startDate, endDate, homeIds);
  return {
    ...query,
    weeks: query.data?.data?.weekly_trend ?? [],
    heatmap: query.data?.data?.shift_heatmap ?? null,
  };
}
