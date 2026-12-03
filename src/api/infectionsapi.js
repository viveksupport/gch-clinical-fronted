// infectionsapi.js
// Infections (PCS). Backend: api/clinical/routers/infections.py
//   POST /clinical/infections   body: { start_date, end_date, home_unique_ids: [...] }  (one home, several, or all)
//   returns: { status, message, count, data: [{ care_plan_id, care_home_name, first_name, last_name, infection_type,
//              description, date_started, date_cleared, is_open, next_review_date, antibiotics_start_date,
//              antibiotics_end_date, acquired_on_admission, needs_barrier_nursing, days_to_clear, is_new,
//              is_cleared_in_period, on_antibiotics_in_period, is_overdue_review }], kpi_count }
//   Only the infections open at some point in the period:
//     date_started <= end_date AND (date_cleared IS NULL OR date_cleared >= start_date)

import { postwithbody } from "./client";

export function getInfections(startDate, endDate, homeIds) {
  return postwithbody("/clinical/infections", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
