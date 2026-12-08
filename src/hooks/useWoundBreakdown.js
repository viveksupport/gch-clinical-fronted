// useWoundBreakdown.js
// The Wound Summary page's two charts: open and closed wounds per care home and per wound type.
//
//   useWoundBreakdown(startDate, endDate, homeIds)
//     byHome = the reply's wound_by_home ([] until it arrives)
//     byType = the reply's wound_by_type ([] until it arrives)
//     byMonth = the reply's new_closed_wound_by_month ([] until it arrives)
//     actions = the reply's review_treatment_count: { due_review, upcoming_review, due_treatment, upcoming_treatment }
//               (null until it arrives)
//     origin  = the reply's wound_origin_count: { total_wounds, pre_existing, acquired_outside_service,
//               acquired_in_service } (null until it arrives)
//     plus loading / error, like every other data hook

import { getWoundBreakdown } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWoundBreakdown(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("woundBreakdown", getWoundBreakdown, startDate, endDate, homeIds);
  return {
    ...query,
    byHome: query.data?.data?.wound_by_home ?? [],
    byType: query.data?.data?.wound_by_type ?? [],
    byMonth: query.data?.data?.new_closed_wound_by_month ?? [],
    actions: query.data?.data?.review_treatment_count ?? null,
    origin: query.data?.data?.wound_origin_count ?? null,
  };
}
