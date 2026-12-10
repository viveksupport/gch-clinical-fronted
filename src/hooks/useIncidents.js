// useIncidents.js
// The Incidents page's data: { data, loading, error }.
//
//   useIncidents(startDate, endDate, homeIds)
//     the incidents logged in these homes during the period (data = the list, [] until it arrives).

import { getIncidents } from "../api/incidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useIncidents(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("incidents", getIncidents, startDate, endDate, homeIds);
  return {
    ...query,
    data: query.data?.data ?? [],             // the reply's list ([] until it arrives)
  };
}
