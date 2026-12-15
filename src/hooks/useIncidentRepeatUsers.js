// useIncidentRepeatUsers.js
// The Incidents page's "Repeat incidents" card, from POST /clinical/incident_repeat_users.
//
//   useIncidentRepeatUsers(startDate, endDate, homeIds)
//     residents = data: [{ user_id, first_name, last_name, home_unique_id, care_home_name, incidents }]
//                 the top 10 with 2 or more incidents, most first ([] until it arrives)
//     plus loading / error, like every other data hook

import { getIncidentRepeatUsers } from "../api/incidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useIncidentRepeatUsers(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("incidentRepeatUsers", getIncidentRepeatUsers, startDate, endDate, homeIds);
  return { ...query, residents: query.data?.data ?? [] };
}
