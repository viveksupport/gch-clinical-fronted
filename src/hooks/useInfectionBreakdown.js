// useInfectionBreakdown.js
// The Infection Register page's overview: POST /clinical/infection_breakdown.
//
//   useInfectionBreakdown(startDate, endDate, homeIds)
//     byHome   = the reply's infection_by_home ([] until it arrives)
//     byType   = the reply's infection_by_type ([] until it arrives)
//     byMonth  = the reply's infection_net_movement ([] until it arrives)
//     reviews  = the reply's review_count: { due_review, upcoming_review } (null until it arrives)
//     plus loading / error, like every other data hook

import { getInfectionBreakdown } from "../api/infectionsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useInfectionBreakdown(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("infectionBreakdown", getInfectionBreakdown, startDate, endDate, homeIds);
  return {
    ...query,
    byHome: query.data?.data?.infection_by_home ?? [],
    byType: query.data?.data?.infection_by_type ?? [],
    byMonth: query.data?.data?.infection_net_movement ?? [],
    reviews: query.data?.data?.review_count ?? null,
  };
}
