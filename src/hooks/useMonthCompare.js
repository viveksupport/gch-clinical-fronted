// useMonthCompare.js
// The month-on-month comparison's data: { data, loading, error }.
//
//   useMonthCompare(homeIds)
//     homeIds = the homes' ids (home_unique_ids)
//     data    = the whole API reply (null until it arrives): current_month, previous_month, data (rows)
//     The months are always this month and last month, so only the homes are in the cache key.

import { useQuery } from "@tanstack/react-query";
import { getServiceUserCompare } from "../api/serviceusersapi";

export function useMonthCompare(homeIds) {
  const idsText = homeIds.join(",");   // text: the same homes always give the same cache key
  const query = useQuery({
    queryKey: ["monthCompare", idsText],
    queryFn: () => getServiceUserCompare(homeIds),
    enabled: Boolean(idsText),         // nothing is asked for until there are homes
  });
  return {
    data: query.data ?? null,
    loading: query.isLoading,
    error: query.error?.message ?? "",
  };
}
