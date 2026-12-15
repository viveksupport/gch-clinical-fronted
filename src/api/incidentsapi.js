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

// POST /clinical/incident_kpi   the same body as /clinical/incidents   (backend: routers/incidents.py)
//   returns: { status, message, data: { total_incidents, behaviour_aggression, medical, staff_involved,
//              external_escalations, hospital_transfers } }   (the KPI cards, all 0 when there are no incidents)
export function getIncidentKpi(startDate, endDate, homeIds) {
  return postwithbody("/clinical/incident_kpi", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/incident_weekly   the same body as /clinical/incidents   (backend: routers/incident_weekly.py)
//   returns: { status, message, data: {
//     total_incidents,
//     weekly_trend:  [{ week_start, week_end, week_label: "14 Dec", is_partial, count }],   oldest first, every week
//     shift_heatmap: { shifts: ["morning", "afternoon", "evening", "night"],
//                      days: [{ day: "monday", day_label: "Mon", morning, afternoon, evening, night, total }],   Monday first
//                      max_count, unknown_shift } } }
//   All selected homes counted together.
export function getIncidentWeekly(startDate, endDate, homeIds) {
  return postwithbody("/clinical/incident_weekly", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/incident_multidata   the same body as /clinical/incidents   (backend: routers/incident_multidata.py)
//   returns: { status, message, data: {
//     homevstype:       [{ home_id, home_name, incident_type, count }],   Behaviour / Medical / Medication ... / Other
//     homevslocation:   [{ home_id, home_name, location, count }],
//     homevsinjury:     [{ home_id, home_name, injury, count }],
//     homevsshift:      [{ home_id, home_name, shift_type, count }],
//     homevsinvolved:   [{ home_id, home_name, involved, count }],        staff / resident / visitor / none
//     homevsescalation: [{ home_id, home_name, escalation, count }],      police / safeguarding / cqc (true only)
//     typevsshift:      [{ incident_type, shift_type, count }],           all selected homes together
//     locationvsshift:  [{ location, shift_type, count }] } }             all selected homes together
export function getIncidentMultidata(startDate, endDate, homeIds) {
  return postwithbody("/clinical/incident_multidata", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/incident_repeat_users   the same body as /clinical/incidents   (backend: routers/incidents.py)
//   returns: { status, message, count, data: [{ user_id, first_name, last_name, home_unique_id, care_home_name,
//              incidents }] }   the top 10 residents with 2 or more incidents, most first
export function getIncidentRepeatUsers(startDate, endDate, homeIds) {
  return postwithbody("/clinical/incident_repeat_users", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
