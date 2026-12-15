// FilterIcon.jsx
// The small line icons used in the filter bar.
//   name = which icon: "filters", "calendar", "home" or "reset",
//          or one of the CQC filter icons: "star", "shield", "pulse", "heart", "clock", "award"
//   size = width and height in pixels

// Each icon is one SVG path (a list of drawing instructions) on a 16 x 16 grid.
const ICON_PATHS = {
  filters: "M2 4h7M12 4h2M2 8h2M7 8h7M2 12h8M13 12h1M9 2.5v3M4 6.5v3M10 10.5v3",
  calendar: "M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3",
  home: "M3 13.5v-11h6v11M9 6.5h4v7M2 13.5h12M5.5 5.5h1M5.5 8h1M5.5 10.5h1M11 9h.5M11 11h.5",
  reset: "M2.5 8a5.5 5.5 0 1 0 1.700-4M2.5 2.5V5H5",

  // the CQC page's filters: overall rating, then the five key questions
  star: "M8 2.4l1.75 3.55 3.9.57-2.82 2.75.66 3.9L8 11.35 4.5 13.17l.67-3.9L2.35 6.5l3.92-.57z",
  shield: "M8 2.2l4.8 1.9v3.6c0 3-2.05 5.2-4.8 6.1-2.75-.9-4.8-3.1-4.8-6.1V4.1z",
  pulse: "M1.6 8h2.9l1.4-3.4L8.7 12l1.3-4h4.4",
  heart: "M8 13.4C8 13.4 2.4 10.2 2.4 6.5A2.9 2.9 0 0 1 8 5.1a2.9 2.9 0 0 1 5.6 1.4c0 3.7-5.6 6.9-5.6 6.9z",
  clock: "M8 2.6a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8M8 5.1v3.1l2.2 1.3",
  award: "M8 1.9a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 0 1 0-6.8M6.1 8.3L5.1 14l2.9-1.6L11 14 9.9 8.3",
};

export default function Icon({ name, size = 14 }) {
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d={ICON_PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
