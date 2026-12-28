// InfectionTabs.jsx
// The tab bar under the Infection Register's KPI cards, in the same style as the Wound Summary's tabs
// (the .wd-tab classes in Wounds.css): a light strip of equal tabs, each with an icon, a title and a short note;
// the chosen one is a raised white card with a fine line in its colour along the bottom.
// Infections.css (.in-tabs) makes the strip two tabs wide and gives them the infection colours.
//
//   <InfectionTabs tabs={INFECTION_TABS} active="overview" onChange={(id) => ...} />
//
// tabs: [{ id, title, note, icon }]. Arrow keys / Home / End move between tabs (the WAI-ARIA tabs pattern):
// each tab is a role="tab" button, and its panel is the element with id `in-panel-<id>` (aria-labelledby `in-tab-<id>`).
// Click tracking (utils/tracker.js): each tab is data-track="tab_<id>"; a tab chosen with the keyboard is recorded in onKeyDown.

import { useRef } from "react";
import { trackClick } from "../../utils/tracker";

export default function InfectionTabs({ tabs, active, onChange }) {
  const buttons = useRef({});

  // Left / Right go to the next tab (wrapping round), Home / End to the first / last; the new tab is chosen and focused
  const onKeyDown = (event) => {
    const index = tabs.findIndex((tab) => tab.id === active);
    const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = tabs[(moves[event.key] + tabs.length) % tabs.length];
    trackClick(`tab_${next.id}`);   // a key press is not a click, so the click listener would miss it
    onChange(next.id);
    buttons.current[next.id]?.focus();
  };

  return (
    <div className="wd-tabs in-tabs" role="tablist" aria-label="Infection register sections" onKeyDown={onKeyDown}>
      {tabs.map((tab) => {
        const selected = tab.id === active;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(element) => { buttons.current[tab.id] = element; }}
            type="button"
            role="tab"
            id={`in-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`in-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            className={`wd-tab${selected ? " wd-tab--active" : ""}`}
            data-track={`tab_${tab.id}`}
            onClick={() => onChange(tab.id)}
          >
            <span className="wd-tab__icon" aria-hidden="true"><Icon size={17} /></span>
            <span className="wd-tab__text">
              <span className="wd-tab__title">{tab.title}</span>
              <span className="wd-tab__note">{tab.note}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
