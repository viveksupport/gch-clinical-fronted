// useWoundCategory.js
// The "Pressure injuries & net movement" tab's data (POST /clinical/wound_category).
//
//   useWoundCategory(startDate, endDate, homeIds)
//     categories  = categories: [{ key, category, count }] ([] until it arrives)
//     movement    = net_movement: [{ week_start, week_end, week_label, is_partial, new_wounds, closed_wounds,
//                  net_movement }]
//     byHome      = category_by_home: [{ home_unique_id, care_home_name, total, <category key>: count, ... }]
//     total       = every category added up (the pressure injuries in the period)
//     plus loading / error, like every other data hook

import { getWoundCategory } from "../api/woundsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useWoundCategory(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("woundCategory", getWoundCategory, startDate, endDate, homeIds);
  const data = query.data?.data;
  const categories = data?.categories ?? [];
  return {
    ...query,
    categories,
    movement: data?.net_movement ?? [],
    byHome: data?.category_by_home ?? [],
    total: categories.reduce((sum, row) => sum + row.count, 0),
  };
}
