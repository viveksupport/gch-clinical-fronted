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

// POST /clinical/wound_outcome   the same body as /clinical/wounds   (backend: routers/wound_outcome.py)
//   returns: { status, message, data: {
//     healing_time: [{ range, min_days, max_days, count }],   closed in the period, by days open (0-7 ... 90+)
//     progression: [{ progression, count }],                   Improved / Neutral / Deteriorated / Not recorded
//     wound_types: [{ key, wound_type, count }],               the types in the period, most wounds first
//     wound_type_by_home: [{ home_unique_id, care_home_name, total_wounds, bruise, skin_tear, ... }] } }
export function getWoundOutcome(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wound_outcome", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/wound_category   the same body as /clinical/wounds   (backend: routers/wound_category.py)
//   returns: { status, message, data: {
//     categories: [{ key, category, count }],                    pressure injuries in the period by category
//     net_movement: [{ week_start, week_end, week_label, is_partial, new_wounds, closed_wounds, net_movement }],   every week, oldest first
//     category_by_home: [{ home_unique_id, care_home_name, total, category_i, category_ii, ... }] } }
export function getWoundCategory(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wound_category", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/wound_breakdown   the same body as /clinical/wounds
//   returns: { status, message, data: {
//     wound_by_home: [{ home_unique_id, care_home_name, open_wounds, closed_wounds }],   every selected home, A to Z
//     wound_by_type: [{ wound_type, open_wounds, closed_wounds }],                       most wounds first
//     new_closed_wound_by_week: [{ week_start, week_end, week_label, is_partial, new_wounds, closed_wounds }],   every week, oldest first
//     review_treatment_count: { due_review, upcoming_review, due_treatment, upcoming_treatment } } }   open wounds only
//   open_wounds = still open now, closed_wounds = closed inside the period (the same rules as the KPI cards);
//   per week (Monday to Sunday): new_wounds = recorded in the week, closed_wounds = closed in the week
export function getWoundBreakdown(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wound_breakdown", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/wound_risk   the same body as /clinical/wounds   (backend: routers/wound_risk.py)
//   returns: { status, message, data: { total_open_wounds,
//     bands: [{ band, min_score, max_score, count, percentage, wounds: [{ care_plan_id, care_home_name, first_name,
//       last_name, wound_type, pressure_injury_category, severity_score, progression_score, review_score,
//       treatment_score, age_score, risk_score, band, ... }] }] } }   open wounds only, Critical first
export function getWoundRisk(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wound_risk", {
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

// POST /clinical/wound_repeat_users   the same body as /clinical/wounds   (backend: routers/wounds.py)
//   returns: { status, message, count, data: [{ user_id, first_name, last_name, home_unique_id, care_home_name,
//              wounds }] }   the top 10 residents with 2 or more wounds RECORDED in the period, most first
export function getWoundRepeatUsers(startDate, endDate, homeIds) {
  return postwithbody("/clinical/wound_repeat_users", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
