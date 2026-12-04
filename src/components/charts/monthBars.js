// monthBars.js
// Helpers shared by the month-by-month bar charts (occupancy/MovementChart.jsx, wounds/WoundMovementChart.jsx).
// The chart itself is MonthBarChart.jsx; these are the plain functions and the hook it and its users need.

import { useLayoutEffect, useRef, useState } from "react";

// Room around the plot: for the y labels (left) and month names (bottom)
export const PAD = { top: 12, right: 8, bottom: 26, left: 36 };

// The axis top for a largest value: a round number with about 5 steps, close above it. 410 → { max: 500, step: 100 }
export function niceScale(largest) {
  const rough = Math.max(largest, 1) / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough));   // whole numbers: never below 1
  return { max: Math.ceil(Math.max(largest, 1) / step) * step, step };
}

// The gridline values from `from` to `to`, `step` apart
export const ticks = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

// A bar with 4px rounded corners on its data end only (the end away from the baseline)
export function barPath(x, y, width, height, roundTop) {
  const r = Math.min(4, width / 2, height);
  if (roundTop) {
    return `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`;
  }
  return `M${x},${y} H${x + width} V${y + height - r} Q${x + width},${y + height} ${x + width - r},${y + height} H${x + r} Q${x},${y + height} ${x},${y + height - r} Z`;
}

// The width of an element, kept up to date as the window resizes
export function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}
