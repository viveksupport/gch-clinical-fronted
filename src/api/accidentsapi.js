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

// POST /clinical/accident_kpi   the same body as /clinical/accidents
//   returns: { status, message, data: {
//     total_accidents, unwitnessed_falls, emergency_escalations, repeat_fallers,
//     injury_outcome:              { major_injury, minor_injury, no_injury },
//     fall_classification:         { unwitnessed_fall, witnessed_fall, controlled_fall },
//     clinical_emergency_response: { hospital_transfer, emergency_999, emergency_111, nurse_informed } } }
//   (the KPI cards and counts, all 0 when there are no accidents)
export function getAccidentKpi(startDate, endDate, homeIds) {
  return postwithbody("/clinical/accident_kpi", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/accident_weekly   the same body as /clinical/accidents   (backend: routers/accident_weekly.py)
//   returns: { status, message, data: { total_accidents,
//     weekly_trend: [{ week_start, week_end, week_label: "08 Dec", is_partial, accidents }],   Monday–Sunday weeks, oldest first
//     shift_heatmap: { shifts: ["morning", "afternoon", "evening", "night"],
//                      days: [{ day: "monday", day_label: "Mon", morning, afternoon, evening, night, total }],   Monday first
//                      max_count, unknown_shift } } }
//   All selected homes counted together.
export function getAccidentWeekly(startDate, endDate, homeIds) {
  return postwithbody("/clinical/accident_weekly", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/accident_multidata   the same body as /clinical/accidents   (backend: routers/accident_multidata.py)
//   returns: { status, message, data: {
//     homevsfall:         [{ home_id, home_name, fall_type, count }],        unwitnessed / witnessed / controlled / other
//     homevslocation:     [{ home_id, home_name, location, count }],         bedroom, lounge... / not_recorded
//     homevsinjury:       [{ home_id, home_name, injury, count }],           major / minor / none / unknown
//     homevsheadstrike:   [{ home_id, home_name, head_strike, count }],      true / false / null (not recorded)
//     homevsemergency:    [{ home_id, home_name, emergency_call, count }],   "999" / "111" / null (no call)
//     homevsmobility:     [{ home_id, home_name, mobility_after, count }],   baseline / assisted / unable / not_recorded
//     homevsshift:        [{ home_id, home_name, shift_type, count }],       morning / afternoon / evening / night
//     locationvsinjury:   [{ location, injury, count }],                     all selected homes together
//     locationvsfalltype: [{ location, fall_type, count }] } }               all selected homes together
//   Only the combinations that had accidents (no 0 rows).
export function getAccidentMultidata(startDate, endDate, homeIds) {
  return postwithbody("/clinical/accident_multidata", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}

// POST /clinical/accident_repeat_fallers   the same body as /clinical/accidents   (backend: routers/accidents.py)
//   returns: { status, message, count, data: [{ user_id, first_name, last_name, home_unique_id, care_home_name,
//              accidents }] }   the top 10 residents with 2 or more accidents in the period, most first
export function getAccidentRepeatFallers(startDate, endDate, homeIds) {
  return postwithbody("/clinical/accident_repeat_fallers", {
    start_date: startDate,
    end_date: endDate,
    home_unique_ids: homeIds,
  });
}
