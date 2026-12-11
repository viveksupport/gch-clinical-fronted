// serviceusersapi.js
// Service users (PCS): the resident list and the occupancy / movement figures worked out from it.
// Backend: api/clinical/routers/service_users.py and service_user_*.py
// Each function is named after its route: /clinical/service_user_month -> getServiceUserMonth.

import { postwithbody } from "./client";

// POST /clinical/service_users   body: { start_date, end_date, home_unique_ids: [...] }  (one home, several, or all)
//   returns: { status, message, count, data: [{ user_id, first_name, last_name, file_opened,
//              file_closed, file_status, closed_reason, closed_category, suspended_status, suspended_date,
//              suspended_reason, suspended_category, care_home_name }], kpi_count }
//   Only the service users whose file overlaps the period:
//     file_opened <= end_date AND (file_closed IS NULL OR file_closed >= start_date)
export function getServiceUsers(startDate, endDate, homeIds) {
  return postwithbody("/clinical/service_users", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/service_user_month   body: { month: "2026-10", home_unique_ids: [...] }
// Each care home's occupancy KPIs for one month.   (backend: routers/service_user_month.py)
//   returns: { status, message, count,
//              data: [{ home_unique_id, care_home_name, cqc_rating, cqc_bed_count, occupancy, occupancy_rate,
//                       new_admission, recent_discharge, net_movement, hospital_admission, recent_deaths,
//                       suspended_profiles }, ...],
//              total: { the same counts for every home added together } }
export function getServiceUserMonth(month, homeIds) {
  return postwithbody("/clinical/service_user_month", {
    month,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/service_user_compare   body: { home_unique_ids: [...] }
// This month vs last month, per care home.   (backend: routers/service_user_compare.py)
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
export function getServiceUserCompare(homeIds) {
  return postwithbody("/clinical/service_user_compare", { home_unique_ids: homeIds });
}

// POST /clinical/service_user_movement   body: { start_date, end_date, home_unique_ids: [...] }
// Admissions and discharges for a date range, split into months (the Resident movement chart).
// (backend: routers/service_user_movement.py)
//   returns: { status, message, start_date, end_date (never after today),
//              months: [{ month: "2026-09", month_name: "Sep", year, start_date, end_date, is_partial,
//                         new_admission, recent_discharge, net_movement }, ...],
//              total: { new_admission, recent_discharge, net_movement } }
//   recent_discharge = files closed for any reason (deaths included): the Discharges.
export function getServiceUserMovement(startDate, endDate, homeIds) {
  return postwithbody("/clinical/service_user_movement", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/service_user_year   body: { home_unique_ids: [...] }
// The current financial year (Apr – Mar) month by month, per care home.   (backend: routers/service_user_year.py)
//   returns: { status, message, financial_year: "2026/27", data_until,
//              months: [{ month: "2026-04", month_name: "Apr", is_partial, is_future }, ... 12],
//              count,
//              data: [{ home_unique_id, care_home_name,
//                       months: [{ month, occupancy_rate, new_admission, recent_discharge,
//                                  net_movement, recent_deaths }] }],
//              portfolio: { months: [...] } }
export function getServiceUserYear(homeIds) {
  return postwithbody("/clinical/service_user_year", { home_unique_ids: homeIds });
}
