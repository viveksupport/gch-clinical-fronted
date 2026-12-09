// useAccidents.js
// The Accidents page's data: { data, loading, error }.
//
//   useAccidents(startDate, endDate, homeIds)
//     the accidents logged in these homes during the period (data = the list, [] until it arrives).

import { getAccidents } from "../api/accidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useAccidents(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("accidents", getAccidents, startDate, endDate, homeIds);
  return {
    ...query,
    data: query.data?.data ?? [],             // the reply's list ([] until it arrives)
  };
}
