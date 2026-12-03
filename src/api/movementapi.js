// movementapi.js
// Admissions and discharges for a date range, split into months (the Resident movement chart).
// Backend: api/clinical/routers/service_user_movement.py
//   POST /clinical/service_user_movement   body: { start_date, end_date, home_unique_ids: [...] }
//   returns: { status, message, start_date, end_date (never after today),
//              months: [{ month: "2026-09", month_name: "Sep", year, start_date, end_date, is_partial,
//                         new_admission, recent_discharge, net_movement }, ...],
//              total: { new_admission, recent_discharge, net_movement } }
//   recent_discharge = files closed for any reason (deaths included): the Discharges.

import { postwithbody } from "./client";

export function getMovement(startDate, endDate, homeIds) {
  return postwithbody("/clinical/service_user_movement", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
