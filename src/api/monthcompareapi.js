// monthcompareapi.js
// This month vs last month, per care home. Backend: api/clinical/routers/service_user_compare.py
//   POST /clinical/service_user_compare   body: { home_unique_ids: [...] }
//   returns: { status, message, data_until,
//              current_month:  { month: "2026-12", month_name: "December 2026", days, is_partial },
//              previous_month: { month: "2026-11", month_name: "November 2026", days, is_partial },
//              count,
//              data: [{ home_unique_id, care_home_name,
//                       current_occupancy_rate, previous_occupancy_rate,
//                       current_new_admission, previous_new_admission,
//                       current_recent_discharge, previous_recent_discharge,
//                       current_net_movement, previous_net_movement,
//                       current_recent_deaths, previous_recent_deaths,
//                       current_budget_variance, previous_budget_variance }, ...] }
//   The last row of data is all homes together: home_unique_id "ALL", care_home_name "All homes".

import { postwithbody } from "./client";

export function getMonthCompare(homeIds) {
  return postwithbody("/clinical/service_user_compare", { home_unique_ids: homeIds });
}
