// incidentsapi.js
// Incidents (PCS). Backend: api/clinical/routers/incidents.py
//   POST /clinical/incidents   body: { start_date, end_date, home_unique_ids: [...] }  (one home, several, or all)
//   returns: { status, message, count, data: [{ incident_id, home_unique_id, care_home_name, user_id, first_name,
//              last_name, worker_name, nature, incident_type, description, events_leading_up, remedial_action,
//              date_logged, date_submitted, shift_type, incident_location, involved: [...], injury, emergency_call,
//              hospital_transfer, police_informed, safeguarding_raised, cqc_notified, nurse_informed, gp_informed,
//              family_informed, behaviour_type: [...] }] }
//   Only the incidents logged in the period: start_date <= date(date_logged) <= end_date

import { postwithbody } from "./client";

export function getIncidents(startDate, endDate, homeIds) {
  return postwithbody("/clinical/incidents", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
