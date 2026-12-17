// useWoundRepeatUsers.js
// The Wound Summary page's "Repeat wounds" card, from POST /clinical/wound_repeat_users.
//
//   useWoundRepeatUsers(startDate, endDate, homeIds)
//     residents = data: [{ user_id, first_name, last_name, home_unique_id, care_home_name, wounds }]
//                 the top 10 with 2 or more wounds recorded in the period, most first ([] until it arrives)
//     plus loading / error, like every other data hook

import { getWoundRepeatUsers } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWoundRepeatUsers(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("woundRepeatUsers", getWoundRepeatUsers, startDate, endDate, homeIds);
  return { ...query, residents: query.data?.data ?? [] };
}
