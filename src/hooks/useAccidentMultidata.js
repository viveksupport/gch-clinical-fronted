// useAccidentMultidata.js
// The Accidents page's care home and location breakdowns, from POST /clinical/accident_multidata.
//
//   useAccidentMultidata(startDate, endDate, homeIds)
//     multidata = data: { homevsfall, homevslocation, ..., locationvsinjury, locationvsfalltype } (null until it arrives)
//     plus loading / error, like every other data hook

import { getAccidentMultidata } from "../api/accidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useAccidentMultidata(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("accidentMultidata", getAccidentMultidata, startDate, endDate, homeIds);
  return { ...query, multidata: query.data?.data ?? null };
}
