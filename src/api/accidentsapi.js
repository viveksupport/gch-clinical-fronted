// accidentsapi.js
// Accidents (PCS). Backend: api/clinical/routers/accidents.py
//   POST /clinical/accidents   body: { start_date, end_date, home_unique_ids: [...] }  (one home, several, or all)
//   returns: { status, message, count, data: [{ accident_id, home_unique_id, care_home_name, user_id, first_name,
//              last_name, worker_name, nature, description, events_leading_up, remedial_action, date_logged,
//              date_submitted, fall_time, shift_type, fall_type, accident_location, injury, head_strike,
//              emergency_call, hospital_transfer, obs_taken, pain_reported, prn_given, mobility_after,
//              nurse_informed, gp_informed, family_informed, equipment: [...], behaviour_type: [...] }] }
//   Only the accidents logged in the period: start_date <= date(date_logged) <= end_date

import { postwithbody } from "./client";

export function getAccidents(startDate, endDate, homeIds) {
  return postwithbody("/clinical/accidents", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
