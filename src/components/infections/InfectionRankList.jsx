// InfectionRankList.jsx
// A ranked list of open and closed infections: by care home, or by infection type.
// Each row: its rank, the name (with a Respiratory / UTI tag for infection types), a thin split bar
// (open = orange, closed = aqua, sized against the biggest row) and the three numbers: open · closed · all.
// A switch above the list sorts it by All, Open or Closed.
// Animated: whenever the data or the sort changes, the rows fade up one after another and their bars grow
// from the left (open first, then closed). Turned off for people who ask their system for less motion.
// The counts come from POST /clinical/infection_breakdown (the same rules as the KPI cards):
//   open = still open now, closed = cleared inside the period, all = open + closed
//
// Props:
//   title      = "Infections by care home"
//   subtitle   = the line under the title
//   icon       = a lucide icon component for the title
//   items      = [{ id, name, open, closed, all, group }]   (group = "Respiratory" / "UTI" / null)
//   unit       = ["home", "homes"]: words for one item and several
//   loading, error = from useInfectionBreakdown

import { useEffect, useMemo, useRef, useState } from "react";

const STAGGER_ROWS = 20;   // rows after the 20th start together, so a long list never keeps you waiting

// The sort switch: [value, text]
const SORTS = [["all", "All"], ["open", "Open"], ["closed", "Closed"]];

export default function InfectionRankList({ title, subtitle, icon: Icon, items, unit, loading, error }) {
  const [sortBy, setSortBy] = useState("all");
  const [one, many] = unit;

  // High to low by the chosen count; the same count goes A to Z
  const sorted = useMemo(
    () => [...items].sort((a, b) => b[sortBy] - a[sortBy] || a.name.localeCompare(b.name)),
    [items, sortBy],
  );
  const max = Math.max(1, ...items.map((item) => item.all));

  // Play the animation whenever the list is redrawn (new data, or a new sort).
  // Each drawing gets a new `drawing` object; the rows stay hidden with 0-width bars until two frames later,
  // when grownFor catches up with it, so the browser sees "hidden → shown" and animates it.
  const listBox = useRef(null);
  const drawing = useMemo(() => ({}), [items, sortBy]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [grownFor, setGrownFor] = useState(null);
  const grown = grownFor === drawing;
  useEffect(() => {
    if (listBox.current) listBox.current.scrollTop = 0;   // a new order starts from the top
    let inner;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setGrownFor(drawing)); });
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
  }, [drawing]);
  const totals = items.reduce((sum, item) => ({ open: sum.open + item.open, closed: sum.closed + item.closed }),
    { open: 0, closed: 0 });

  let content;
  if (loading) content = <p className="occ-none">Loading…</p>;
  else if (error) content = <p className="occ-none">Could not load this list ({error}).</p>;
  else if (items.length === 0) content = <p className="occ-none">No infections in this period.</p>;
  else content = (
    <ol className="in-rank__list" ref={listBox}>
      {sorted.map((item, index) => (
        <li key={item.id} className={`in-rank__row${grown ? " is-in" : ""}`}
          style={{ "--i": Math.min(index, STAGGER_ROWS) }}>
          <span className="in-rank__pos">{index + 1}</span>
          <span className="in-rank__name" title={item.name}>
            {item.name}
            {item.group && <span className={`in-rank__tag in-rank__tag--${item.group.toLowerCase()}`}>{item.group}</span>}
          </span>
          <span className="in-rank__bar" role="img" aria-label={`${item.open} open, ${item.closed} closed`}>
            {item.open > 0 && <span className="in-rank__seg in-rank__seg--open"
              style={{ width: grown ? `${(item.open / max) * 100}%` : 0 }} />}
            {item.closed > 0 && <span className="in-rank__seg in-rank__seg--closed"
              style={{ width: grown ? `${(item.closed / max) * 100}%` : 0 }} />}
          </span>
          <span className="in-rank__num">{item.open.toLocaleString()}</span>
          <span className="in-rank__num">{item.closed.toLocaleString()}</span>
          <span className="in-rank__num in-rank__num--all">{item.all.toLocaleString()}</span>
        </li>
      ))}
    </ol>
  );

  return (
    <section className="occ-card occ-list in-panel in-rank" aria-label={title}>
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title">{Icon && <Icon size={16} aria-hidden="true" />} {title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="in-seg" role="group" aria-label="Sort by">
          {SORTS.map(([value, text]) => (
            <button key={value} type="button" className={sortBy === value ? "is-on" : undefined}
              aria-pressed={sortBy === value} data-track={`rank_by_${value}`} onClick={() => setSortBy(value)}>{text}</button>
          ))}
        </div>
      </div>

      {!loading && !error && items.length > 0 && (
        <div className="in-rank__heads" aria-hidden="true">
          <span>#</span><span>{many === "types" ? "Infection type" : "Care home"}</span>
          <span><i className="in-key in-key--new" />Open <i className="in-key in-key--resolved" />Closed</span>
          <span>Open</span><span>Closed</span><span>All</span>
        </div>
      )}
      {content}
      <div className="occ-card-foot">
        <span>{items.length.toLocaleString()} {items.length === 1 ? one : many} · {totals.open.toLocaleString()} open · {totals.closed.toLocaleString()} closed in period</span>
      </div>
    </section>
  );
}
