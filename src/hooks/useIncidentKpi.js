// useIncidentKpi.js
// The Incidents page's KPI cards, from their own API (POST /clinical/incident_kpi).
//
//   useIncidentKpi(startDate, endDate, homeIds)
//     kpi = the reply's data: { total_incidents, behaviour_aggression, medical, staff_involved,
//           external_escalations, hospital_transfers } (null until it arrives)
//     plus loading / error, like every other data hook

import { getIncidentKpi } from "../api/incidentsapi";
import { useDateRangeQuery } from "./useApiQuery";

export function useIncidentKpi(startDate, endDate, homeIds) {
  const query = useDateRangeQuery("incidentKpi", getIncidentKpi, startDate, endDate, homeIds);
  return {
    ...query,
    kpi: query.data?.data ?? null,
  };
}
