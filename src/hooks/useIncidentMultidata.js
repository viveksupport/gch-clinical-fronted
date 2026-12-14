// useIncidentMultidata.js
// The Incidents page's care home and shift breakdowns, from POST /clinical/incident_multidata.
//
//   useIncidentMultidata(startDate, endDate, homeIds)
//     multidata = data: { homevstype, homevslocation, homevsinjury, homevsshift, homevsinvolved, homevsescalation,
//                         typevsshift, locationvsshift } (null until it arrives)
//     plus loading / error, like every other data hook

import { getIncidentMultidata } from "../api/incidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useIncidentMultidata(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("incidentMultidata", getIncidentMultidata, startDate, endDate, homeIds);
  return { ...query, multidata: query.data?.data ?? null };
}
