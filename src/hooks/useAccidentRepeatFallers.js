// useAccidentRepeatFallers.js
// The Accidents page's "Repeat fallers" card, from POST /clinical/accident_repeat_fallers.
//
//   useAccidentRepeatFallers(startDate, endDate, homeIds)
//     residents = data: [{ user_id, first_name, last_name, home_unique_id, care_home_name, accidents }]
//                 the top 10 with 2 or more accidents, most first ([] until it arrives)
//     plus loading / error, like every other data hook

import { getAccidentRepeatFallers } from "../api/accidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useAccidentRepeatFallers(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("accidentRepeatFallers", getAccidentRepeatFallers, startDate, endDate, homeIds);
  return { ...query, residents: query.data?.data ?? [] };
}
