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
// The API also has GET /cqc_rate_summary and GET /cqc_category_rates (the same splits worked out across
// EVERY home, so they cannot follow the page's care-home filter). This website does not use them.

import { get } from "./client";

export function getCqcReviews() {
  return get("/cqc_reviews");
}
