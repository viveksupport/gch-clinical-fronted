// navItems.js
// The one list of clinical pages. Both the sidebar (Sidebar.jsx) and the routes (App.jsx)
// are built from it, so adding a page here adds its link AND its address in one go.
//
// Each item:
//   key    unique name, lower case with underscores (click tracking stores it as the page: utils/tracker.js)
//   path   the URL the page lives at
//   label  the text in the sidebar (also the "... is coming soon" title)
//   icon   a key from components/other/Icon.jsx
//   code   (optional) the feature code the user needs to open it; no code = everyone can open it

// TODO(human): give each item its feature `code` (like "DASH_FB" in the marketing app)
// once the clinical feature codes exist in the backend. Until then every page is open to all logged-in users.

export const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { key: "cqc", path: "/cqc", label: "CQC", icon: "cqc" },
      { key: "occupancy", path: "/occupancy", label: "Occupancy", icon: "occupancy" },
    ],
  },
  {
    label: "Clinical",
    items: [
      { key: "wound", path: "/wound-summary", label: "Wound Summary", icon: "wound" },
      { key: "infection", path: "/infection-register", label: "Infection Register", icon: "infection" },
      { key: "accident", path: "/accidents", label: "Accidents", icon: "accident" },
      { key: "incident", path: "/incidents", label: "Incidents", icon: "incident" },
      { key: "dependency", path: "/dependency", label: "Dependency", icon: "dependency" },
    ],
  },
  {
    label: "Assessments",
    items: [
      { key: "smoking", path: "/smoking-assessment", label: "Smoking Assessment", icon: "smoking" },
      { key: "behaviour", path: "/behaviour-assessment", label: "Behaviour Assessment", icon: "behaviour" },
      { key: "falls_risk", path: "/falls-risk-assessment", label: "Falls Risk Assessment", icon: "fallsRisk" },
    ],
  },
  {
    label: "Reports",
    items: [
      { key: "falls_report", path: "/falls-report-analysis", label: "Falls Report Analysis", icon: "fallsReport" },
    ],
  },
];

// The first page in the list: where users land after signing in.
export const HOME_PATH = NAV_GROUPS[0].items[0].path;

const ALL_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

// The page at this URL: { key: "wound", label: "Wound Summary", ... }, or null when it is not a sidebar page.
// Click tracking (utils/tracker.js) uses the key to say which page a click was on.
export function pageFor(pathname) {
  return ALL_ITEMS.find((item) => item.path === pathname) ?? null;
}
