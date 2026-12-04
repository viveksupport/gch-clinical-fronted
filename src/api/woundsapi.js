// woundsapi.js
// Wounds (PCS). Backend: api/clinical/routers/wounds.py
//   POST /clinical/wounds   body: { start_date, end_date, home_unique_ids: [...] }  (one home, several, or all)
//   returns: { status, message, count, data: [{ care_plan_id, care_home_name, first_name, last_name, wound_type,
//              category, description, is_open, wound_progression, waterlow_score, days_open, is_new, date_recorded,
//              date_closed, close_reason, next_review_date, is_closed_in_period, is_overdue_review, ... }], kpi_count }
//   Only the wounds open at some point in the period:
//     date_recorded <= end_date AND (date_closed IS NULL OR date_closed >= start_date)

import { postwithbody } from "./client";

// POST /clinical/wound_kpi   the same body as /clinical/wounds
//   returns: { status, message, data: { active_wounds, new_wounds, closed_wounds, open_wounds,
//     residents_with_open_wounds, open_pressure_injuries, reportable_pressure_injuries,
//     reportable_overdue_reviews, avg_days_to_close, overdue_reviews } }   (the KPI cards; the same as /wounds kpi_count)
export function getWoundKpi(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wound_kpi", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/wound_breakdown   the same body as /clinical/wounds
//   returns: { status, message, data: {
//     wound_by_home: [{ home_unique_id, care_home_name, open_wounds, closed_wounds }],   every selected home, A to Z
//     wound_by_type: [{ wound_type, open_wounds, closed_wounds }],                       most wounds first
//     new_closed_wound_by_month: [{ month, month_label, new_wounds, closed_wounds }],   every month, oldest first
//     review_treatment_count: { due_review, upcoming_review, due_treatment, upcoming_treatment } } }   open wounds only
//   open_wounds = still open now, closed_wounds = closed inside the period (the same rules as the KPI cards);
//   per month: new_wounds = recorded in the month, closed_wounds = closed in the month
export function getWoundBreakdown(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wound_breakdown", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

export function getWounds(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wounds", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
