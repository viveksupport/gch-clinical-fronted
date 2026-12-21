// useMasterData.js
// The care homes the logged-in user may see: loaded ONCE from /homes and shared by every page
// (TanStack Query cache). The backend already sends only this user's homes (from the login token).
//
// Every page gets the same three things:
//   homes   = [{ id, name }, ...] sorted A to Z   (id = home_unique_id, what the APIs need)
//   loading = true while waiting for the first reply
//   error   = the error message if the call failed ("" if it worked)

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMasterData } from "../api/masterdataapi";

// The API reply { status, message, count, data: [...] } → [{ id, name }, ...] sorted by name
function homesFromReply(masterReply) {
  const rows = Array.isArray(masterReply?.data) ? masterReply.data : [];
  return rows
    .filter((row) => row && row.care_home_name && row.home_unique_id)   // leave out rows without a name or an id
    .map((row) => ({ id: String(row.home_unique_id), name: String(row.care_home_name) }))
    .sort((first, second) => first.name.localeCompare(second.name));
}

export function useMasterData() {
  const query = useQuery({
    queryKey: ["homes"],          // the name of this data in the cache
    queryFn: getMasterData,       // the API call
    staleTime: Infinity,          // never reload during this visit (the homes list rarely changes)
  });

  // [{ id, name }, ...] A to Z; worked out again only when the reply changes
  const homes = useMemo(() => homesFromReply(query.data), [query.data]);

  return {
    homes,
    loading: query.isLoading,
    error: query.error?.message ?? "",
  };
}
