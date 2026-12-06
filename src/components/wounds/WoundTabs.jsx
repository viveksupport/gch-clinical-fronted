// WoundTabs.jsx
// The tab bar under the Wound Summary's KPI cards, and the "coming soon" panel for a tab with no content yet.
//
//   <WoundTabs tabs={WOUND_TABS} active="overview" onChange={(id) => ...} />
//   <WoundTabPlaceholder tab={tab} />
//
// tabs: [{ id, title, note, icon }]. Arrow keys / Home / End move between tabs (the WAI-ARIA tabs pattern):
// each tab is a role="tab" button, and its panel is the element with id `wd-panel-<id>` (aria-labelledby `wd-tab-<id>`).

import { useRef } from "react";

export function WoundTabs({ tabs, active, onChange }) {
  const buttons = useRef({});

  // Left / Right go to the next tab (wrapping round), Home / End to the first / last; the new tab is chosen and focused
  const onKeyDown = (event) => {
    const index = tabs.findIndex((tab) => tab.id === active);
    const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = tabs[(moves[event.key] + tabs.length) % tabs.length];
    onChange(next.id);
    buttons.current[next.id]?.focus();
  };

  return (
    <div className="wd-tabs" role="tablist" aria-label="Wound summary sections" onKeyDown={onKeyDown}>
      {tabs.map((tab) => {
        const selected = tab.id === active;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            ref={(element) => { buttons.current[tab.id] = element; }}
            type="button"
            role="tab"
            id={`wd-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`wd-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            className={`wd-tab ${selected ? "wd-tab--active" : ""}`}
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

// A tab whose charts are not built yet: its icon, title and what it will show
export function WoundTabPlaceholder({ tab }) {
  const Icon = tab.icon;
  return (
    <section className="occ-card wd-tab-empty">
      <span className="wd-tab-empty__icon" aria-hidden="true"><Icon size={26} /></span>
      <h2>{tab.title}</h2>
      <p>{tab.note}</p>
      {tab.coming && (
        <ul>
          {tab.coming.map((item) => <li key={item}>{item}</li>)}
        </ul>
      )}
      <span className="wd-tab-empty__badge">In design</span>
    </section>
  );
}
