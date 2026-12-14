// useIncidentWeekly.js
// The Incidents page's weekly trend chart and shift heat map, from POST /clinical/incident_weekly.
//
//   useIncidentWeekly(startDate, endDate, homeIds)
//     weeks   = data.weekly_trend: [{ week_start, week_end, week_label, is_partial, count }] ([] until it arrives)
//     heatmap = data.shift_heatmap: { shifts, days, max_count, unknown_shift } (null until it arrives)
//     plus loading / error, like every other data hook

import { getIncidentWeekly } from "../api/incidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useIncidentWeekly(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("incidentWeekly", getIncidentWeekly, startDate, endDate, homeIds);
  return {
    ...query,
    weeks: query.data?.data?.weekly_trend ?? [],
    heatmap: query.data?.data?.shift_heatmap ?? null,
  };
}
