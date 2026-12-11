// useMovement.js
// The Resident movement chart's data: { data, loading, error }.
//
//   useMovement(startDate, endDate, homeIds)
//     startDate, endDate = the filter bar's period, "2026-09-01" .. "2026-12-31"
//     homeIds            = the homes' ids (home_unique_ids)
//     data               = the whole API reply (null until it arrives): months and total
//     Each period / set of homes is cached on its own.

import { useQuery } from "@tanstack/react-query";
import { getServiceUserMovement } from "../api/serviceusersapi";

export function useMovement(startDate, endDate, homeIds) {
  const idsText = homeIds.join(",");   // text: the same homes always give the same cache key
  const query = useQuery({
    queryKey: ["movement", startDate, endDate, idsText],
    queryFn: () => getServiceUserMovement(startDate, endDate, homeIds),
    enabled: Boolean(startDate && endDate && idsText),   // nothing is asked for until there are homes
  });
  return {
    data: query.data ?? null,
    loading: query.isLoading,
    error: query.error?.message ?? "",
  };
}
