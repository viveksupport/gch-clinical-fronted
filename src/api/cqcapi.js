// cqcapi.js
// CQC ratings. Backend: api/marketing/routers/cqc.py (queries in api/marketing/services/cqc_service.py)
//
//   GET /cqc_reviews
//   returns: { status, message, count, data: [{ id, location_id, home_unique_id, care_home_name, address,
//              postal_code, overall_rate, safe_rate, well_led_rate, caring_rate, res_rate, effective_rate,
//              phone, bed, manager, report_date, updated_date, provider_id, lat, long }] }
//   Every home's CQC record, one row per CQC location. This is what the page uses: the cards, the
//   doughnut, the domain bars and the table are all worked out from it, so the filters change every
//   figure on the page without asking the API again.
//
//   GET /cqc_rate_summary      (not used here)
//   returns: { ..., data: [{ overall_rate, home_count, home_percent }] }
//   The same overall-rating split, but worked out in the database across EVERY home, so it cannot
//   follow the page's care-home filter. Useful for a whole-portfolio figure.
//
//   GET /cqc_category_rates    (not used here)
//   returns: { ..., data: [{ category, column, home_count, rates: [{ rate, home_count, home_percent }] }] }
//   The same for each of the five key questions, again across every home.

import { get } from "./client";

export function getCqcReviews() {
  return get("/cqc_reviews");
}

export function getCqcRateSummary() {
  return get("/cqc_rate_summary");
}

export function getCqcCategoryRates() {
  return get("/cqc_category_rates");
}
