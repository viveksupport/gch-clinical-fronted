// woundsapi.js
// Wounds (PCS). Backend: api/clinical/routers/wounds.py
//   POST /clinical/wounds   body: { start_date, end_date, home_unique_ids: [...] }  (one home, several, or all)
//   returns: { status, message, count, data: [{ care_plan_id, care_home_name, first_name, last_name, wound_type,
//              category, description, is_open, wound_progression, waterlow_score, days_open, is_new, date_recorded,
//              date_closed, close_reason, next_review_date, is_closed_in_period, is_overdue_review, ... }], kpi_count }
//   Only the wounds open at some point in the period:
//     date_recorded <= end_date AND (date_closed IS NULL OR date_closed >= start_date)

import { postwithbody } from "./client";

export function getWounds(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wounds", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
