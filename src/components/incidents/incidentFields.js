// incidentFields.js
// Small helpers for the Incidents components (components/incidents).
// The name, date and label helpers are the same as the accident list's, so they come from accidentFields.
//
//   fullName, initials, niceDate, niceLabel, niceTime, INJURY_ORDER,
//   csvText, downloadCsv, todayText                                    (see components/accidents/accidentFields.js)
//   typeTone(type)     how serious an incident type is: "bad" (red), "warn" (amber) or "calm" (grey)
//   niceInvolved(list) ["staff", "resident"] -> "Staff, Resident"; [] -> "—"

export {
  fullName, initials, niceDate, niceLabel, niceTime, INJURY_ORDER, csvText, downloadCsv, todayText,
} from "../accidents/accidentFields";

// The incident types (incident_mapper.py on the backend), grouped by how serious they are
const TYPE_TONES = {
  "Death": "bad",
  "Self-harm": "bad",
  "Physical aggression": "bad",
  "Sexual / disinhibited behaviour": "bad",
  "Safeguarding": "bad",
  "Choking": "bad",
  "Absconding / wandering": "warn",
  "Medication error": "warn",
  "Fall": "warn",
  "Medical event": "warn",
  "Burn / scald": "warn",
  "Pressure damage": "warn",
  "Verbal aggression": "warn",
  "Police involvement": "warn",
  "Skin tear / wound": "calm",
  "Bruise": "calm",
  "Redness / skin condition": "calm",
  "Property damage": "calm",
  "Smoking / fire": "calm",
  "Behaviour / agitation": "calm",
  "Other": "calm",
};

export function typeTone(type) {
  return TYPE_TONES[type] || "calm";
}

export function niceInvolved(list) {
  if (!list || list.length === 0) return "—";
  return list.map((who) => who.charAt(0).toUpperCase() + who.slice(1)).join(", ");
}
