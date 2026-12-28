// CqcRatingDonut.jsx
// "Overall rating distribution": a doughnut of the homes' CQC overall ratings, with a row per rating
// beside it showing its count, its share and a small bar of that share.
// Drawn as plain SVG (this app has no chart library).
//
// Clicking a slice or a row filters the page by that rating; clicking the picked one again clears it.
//
// Props:
//   homes    = the homes the OTHER filters leave (not this one), so picking a rating highlights it
//              instead of collapsing the doughnut to a single slice
//   selected = the rating picked now, or "all"
//   onSelect = call with a rating to pick or clear it

import { countByRate, niceNumber, rateTone } from "./cqcFields";

const SIZE = 220;          // the drawing's width and height
const RADIUS = 80;         // the middle of the ring
const THICKNESS = 30;      // how thick the ring is
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3;             // the small gap drawn between two slices, so they read as separate parts

// 63.3 -> "63.3%", 0 -> "0.0%"
const percentText = (value) => `${value.toFixed(1)}%`;

export default function CqcRatingDonut({ homes, selected = "all", onSelect }) {
  const slices = countByRate(homes, "overall_rate");
  const total = homes.length;

  if (total === 0) return (
    <section className="occ-card cq-panel" aria-label="Overall rating distribution">
      <div className="cq-panel__head"><h2>Overall rating distribution</h2></div>
      <p className="empty cq-panel__empty">No care homes match the filters.</p>
    </section>
  );

  // Where each slice starts around the ring. The slice is drawn a little shorter than its true share
  // (the gap), but the next one still starts at its true position, so the ring stays accurate.
  let used = 0;
  const arcs = slices.map((slice) => {
    const share = (slice.count / total) * CIRCUMFERENCE;
    const arc = { ...slice, length: Math.max(share - GAP, 1), offset: used };
    used += share;
    return arc;
  });

  const picked = selected !== "all";   // something is picked: everything else is dimmed

  // the rating most homes hold, named under the total in the middle of the ring
  const top = slices.reduce((best, slice) => (slice.count > best.count ? slice : best), slices[0]);

  return (
    <section className="occ-card cq-panel" aria-label="Overall rating distribution">
      <div className="cq-panel__head">
        <h2>Overall rating distribution</h2>
        <span className="cq-panel__note">Counts and percentage of filtered homes</span>
      </div>

      <div className="cq-donut-row">
        <div className="cq-donut">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`${total} homes by CQC overall rating`}>
            {/* rotated so the first slice starts at the top instead of the right */}
            <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
              {/* a faint ring behind the slices, so the gaps between them read as part of the circle */}
              <circle className="cq-arc__track" cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={THICKNESS} />
              {arcs.map((arc) => (
                <circle
                  key={arc.rate}
                  className={`cq-arc cq-tone--${rateTone(arc.rate)}`
                    + (picked && selected !== arc.rate ? " is-dim" : "")}
                  cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                  fill="none"
                  strokeWidth={THICKNESS}
                  // the visible part of the ring, then a gap for the rest of it
                  strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
                  strokeDashoffset={-arc.offset}
                  data-track={`cqc_rating_${arc.rate}`}
                  onClick={() => onSelect?.(arc.rate)}
                >
                  <title>{`${arc.rate}: ${niceNumber(arc.count)} (${percentText(arc.percent)}) — click to filter`}</title>
                </circle>
              ))}
            </g>
            <text className="cq-donut__value" x="50%" y="46%" textAnchor="middle">{niceNumber(total)}</text>
            <text className="cq-donut__label" x="50%" y="56%" textAnchor="middle">
              {total === 1 ? "HOME" : "HOMES"}
            </text>
            {/* the rating most homes hold, so the middle of the ring carries the headline too */}
            <text className={`cq-donut__top cq-tone--${rateTone(top.rate)}`} x="50%" y="67%" textAnchor="middle">
              {percentText(top.percent)} {top.rate}
            </text>
          </svg>
        </div>

        <div className="cq-legend-box">
          <ul className="cq-legend">
            {arcs.map((arc) => (
              <li key={arc.rate}>
                <button type="button" aria-pressed={selected === arc.rate}
                  title={`Show only homes rated ${arc.rate}`}
                  className={`cq-legend__row cq-tone--${rateTone(arc.rate)}`
                    + (selected === arc.rate ? " is-on" : picked ? " is-dim" : "")}
                  data-track={`cqc_rating_${arc.rate}`}
                  onClick={() => onSelect?.(arc.rate)}>
                  <span className="cq-legend__dot" aria-hidden="true" />
                  <span className="cq-legend__name">{arc.rate}</span>
                  <span className="cq-legend__count">{niceNumber(arc.count)}</span>
                  <span className="cq-legend__share">{percentText(arc.percent)}</span>
                </button>
              </li>
            ))}
          </ul>

          {/* the whole split as one strip: the ratings in order, each as wide as its share */}
          <div className="cq-strip" role="img"
            aria-label={arcs.map((arc) => `${arc.rate} ${niceNumber(arc.count)}`).join(", ")}>
            {arcs.map((arc) => (
              <button
                type="button"
                key={arc.rate}
                aria-pressed={selected === arc.rate}
                className={`cq-strip__part cq-tone--${rateTone(arc.rate)}`
                  + (selected === arc.rate ? " is-on" : picked ? " is-dim" : "")}
                style={{ width: `${arc.percent}%` }}
                title={`${arc.rate}: ${niceNumber(arc.count)} (${percentText(arc.percent)}) — click to filter`}
                data-track={`cqc_rating_${arc.rate}`}
                onClick={() => onSelect?.(arc.rate)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
