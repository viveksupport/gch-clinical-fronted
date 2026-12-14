// AccidentExportButton.jsx
// The small "Export" button in the Accidents page's cards (repeat fallers, weekly trend, shift heat map,
// care home and location breakdowns). It looks like the list's Export pill (.ac-export), a little smaller,
// and saves the card's data as a .csv file (opens in Excel) with downloadCsv.
//
// Props:
//   onExport = the function that makes and downloads the file
//   disabled = true when there is nothing to export (no rows / still loading)
//   title    = the tooltip, e.g. "Download the weekly trend as a CSV file (opens in Excel)"

import { Download } from "lucide-react";

export default function AccidentExportButton({ onExport, disabled, title }) {
  return (
    <button type="button" className="ac-export ac-export--sm" onClick={onExport} disabled={disabled} title={title}>
      <Download size={13} strokeWidth={2.25} aria-hidden="true" />Export
    </button>
  );
}
