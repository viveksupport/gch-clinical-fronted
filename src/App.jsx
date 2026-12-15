import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/other/Layout";
import RequireAccess from "./components/other/RequireAccess";
import Login from "./pages/Login";
import ComingSoon from "./pages/ComingSoon";
import Cqc from "./pages/Cqc";
import Occupancy from "./pages/Occupancy";
import Wounds from "./pages/Wounds";
import Infections from "./pages/Infections";
import Accidents from "./pages/Accidents";
import Incidents from "./pages/Incidents";
import { NAV_GROUPS, HOME_PATH } from "./utils/navItems";

// Every sidebar item becomes a route. The pages that are built get their own <Route> below;
// every other item shows "coming soon".
const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);
const CQC = NAV_ITEMS.find((item) => item.key === "cqc");
const OCCUPANCY = NAV_ITEMS.find((item) => item.key === "occupancy");
const WOUND = NAV_ITEMS.find((item) => item.key === "wound");
const INFECTION = NAV_ITEMS.find((item) => item.key === "infection");
const ACCIDENT = NAV_ITEMS.find((item) => item.key === "accident");
const INCIDENT = NAV_ITEMS.find((item) => item.key === "incident");
const BUILT = [CQC, OCCUPANCY, WOUND, INFECTION, ACCIDENT, INCIDENT];

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />

      <Route element={<Layout />}>
        {/* Login sends users to /dashboard by default: here that is the first clinical page */}
        <Route path="/dashboard" element={<Navigate to={HOME_PATH} replace />} />

        {/* Built pages (left out of the generated "coming soon" routes below) */}
        <Route path={CQC.path} element={<RequireAccess code={CQC.code}><Cqc /></RequireAccess>} />
        <Route path="/occupancy" element={<RequireAccess code={OCCUPANCY.code}><Occupancy /></RequireAccess>} />
        <Route path={WOUND.path} element={<RequireAccess code={WOUND.code}><Wounds /></RequireAccess>} />
        <Route path={INFECTION.path} element={<RequireAccess code={INFECTION.code}><Infections /></RequireAccess>} />
        <Route path={ACCIDENT.path} element={<RequireAccess code={ACCIDENT.code}><Accidents /></RequireAccess>} />
        <Route path={INCIDENT.path} element={<RequireAccess code={INCIDENT.code}><Incidents /></RequireAccess>} />

        {NAV_ITEMS.filter((item) => !BUILT.includes(item)).map((item) => (
          <Route
            key={item.key}
            path={item.path}
            element={<RequireAccess code={item.code}><ComingSoon title={item.label} /></RequireAccess>}
          />
        ))}
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
