// useCqc.js
// The CQC page's data: { data, loading, error }, like every other hook in this folder.
//
//   useCqcReviews()   every home's CQC record (GET /cqc_reviews)
//
// There is no date range and no home list to send: CQC publishes one current rating per home, so the
// whole list is fetched once and the page filters it. It is kept for 10 minutes before refreshing,
// because CQC ratings change rarely (the data job refreshes them daily).

import { useQuery } from "@tanstack/react-query";
import { getCqcReviews } from "../api/cqcapi";

export function useCqcReviews() {
  const query = useQuery({
    queryKey: ["cqcReviews"],
    queryFn: getCqcReviews,
    staleTime: 10 * 60 * 1000,
  });

  return {
    data: query.data?.data ?? [],          // the reply's list ([] until it arrives)
    loading: query.isLoading,
    error: query.error?.message ?? "",
  };
}
