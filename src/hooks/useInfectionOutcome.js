// useInfectionOutcome.js
// The Infection Register's "Outcome & resolution" tab: POST /clinical/infection_outcome.
//
//   useInfectionOutcome(startDate, endDate, homeIds)
//     resolution = the reply's resolution_time: [{ range, min_days, max_days, count }] ([] until it arrives)
//     types      = the reply's infection_types: [{ key, infection_type, infection_group, count }] ([] until it arrives)
//     byHome     = the reply's infection_type_by_home: one row per home, a count per type key ([] until it arrives)
//     admission  = the reply's admission_origin: { present_on_admission, acquired_in_care } (null until it arrives)
//     plus loading / error, like every other data hook

import { getInfectionOutcome } from "../api/infectionsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useInfectionOutcome(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("infectionOutcome", getInfectionOutcome, startDate, endDate, homeIds);
  return {
    ...query,
    resolution: query.data?.data?.resolution_time ?? [],
    types: query.data?.data?.infection_types ?? [],
    byHome: query.data?.data?.infection_type_by_home ?? [],
    admission: query.data?.data?.admission_origin ?? null,
  };
}
