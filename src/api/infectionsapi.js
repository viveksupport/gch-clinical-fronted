// infectionsapi.js
// Infections (PCS). Backend: api/clinical/routers/infections.py
//   POST /clinical/infections   body: { start_date, end_date, home_unique_ids: [...] }  (one home, several, or all)
//   returns: { status, message, count, data: [{ care_plan_id, care_home_name, first_name, last_name, infection_type,
//              description, date_started, date_cleared, is_open, next_review_date, antibiotics_start_date,
//              antibiotics_end_date, acquired_on_admission, needs_barrier_nursing, days_to_clear, is_new,
//              is_cleared_in_period, on_antibiotics_in_period, is_overdue_review }], kpi_count }
//   Only the infections open at some point in the period:
//     date_started <= end_date AND (date_cleared IS NULL OR date_cleared >= start_date)
//
//   POST /clinical/infection_kpi   the same body
//   returns: { status, message, data: { total_infections, active_infections, ... }, kpi_by_home: [{ home_unique_id,
//              care_home_name, total_infections, active_infections, ... }] }   (the KPI cards, together and per home)
//
//   POST /clinical/infection_outcome   the same body
//   returns: { status, message, data: { resolution_time: [{ range, min_days, max_days, count }],
//              infection_types: [{ key, infection_type, infection_group, count }],
//              infection_type_by_home: [{ home_unique_id, care_home_name, total_infections, <type key>: count, ... }] } }
//
//   POST /clinical/infection_breakdown   the same body
//   returns: { status, message, data: { infection_by_home: [{ home_unique_id, care_home_name, open_infections,
//              closed_infections, all_infections }], infection_by_type: [{ infection_type, open_infections, ... }],
//              infection_net_movement: [{ week_start, week_end, week_label, is_partial, new_infections,
//              resolved_infections, net_movement }],   every week (Monday to Sunday), oldest first
//              review_count: { due_review, upcoming_review } } }

import { postwithbody } from "./client";

export function getInfections(startDate, endDate, homeIds) {
  return postwithbody("/clinical/infections", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

export function getInfectionBreakdown(startDate, endDate, homeIds) {
  return postwithbody("/clinical/infection_breakdown", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

export function getInfectionKpi(startDate, endDate, homeIds) {
  return postwithbody("/clinical/infection_kpi", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/infection_risk   the same body as /clinical/infections   (backend: routers/infection_risk.py)
//   returns: { status, message, data: { total_open_infections,
//     bands: [{ band, min_score, max_score, count, percentage, infections: [{ care_plan_id, care_home_name, first_name,
//       last_name, infection_type, age_score, barrier_score, review_score, risk_score, band, ... }] }] } }
//   open infections only, Critical first
export function getInfectionRisk(startDate, endDate, homeIds) {
  return postwithbody("/clinical/infection_risk", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

export function getInfectionOutcome(startDate, endDate, homeIds) {
  return postwithbody("/clinical/infection_outcome", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
