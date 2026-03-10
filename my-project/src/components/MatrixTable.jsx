import React, { useMemo } from "react";
import { calculateAHP, buildComparisonMatrix } from "../algorithm/ahp";

const CRITERIA = ["Cost", "Time", "Reliability", "Security"];
const CRITERIA_KEYS = ["cost", "time", "rel", "sec"];

// Map (rowKey, colKey) → { pairKey, invert }
const PAIR_LOOKUP = {
  "cost-time": { pairKey: "cost_time", invert: false },
  "time-cost": { pairKey: "cost_time", invert: true },
  "cost-rel": { pairKey: "cost_rel", invert: false },
  "rel-cost": { pairKey: "cost_rel", invert: true },
  "cost-sec": { pairKey: "cost_sec", invert: false },
  "sec-cost": { pairKey: "cost_sec", invert: true },
  "time-rel": { pairKey: "time_rel", invert: false },
  "rel-time": { pairKey: "time_rel", invert: true },
  "time-sec": { pairKey: "time_sec", invert: false },
  "sec-time": { pairKey: "time_sec", invert: true },
  "rel-sec": { pairKey: "rel_sec", invert: false },
  "sec-rel": { pairKey: "rel_sec", invert: true },
};

function getRawValue(comparisons, rowKey, colKey) {
  const entry = PAIR_LOOKUP[`${rowKey}-${colKey}`];
  if (!entry) return 1;
  const pair = comparisons[entry.pairKey];
  if (!pair) return 1;

  let base;
  if (pair.winner === "equal") base = 1;
  else if (pair.winner === "left") base = pair.scale;
  else base = 1 / pair.scale;

  return entry.invert ? 1 / base : base;
}

// Return the pair key linking (rowIndex, colIndex) in the upper triangle
function getActivePairKey(rowIdx, colIdx) {
  if (rowIdx >= colIdx) return null;
  const r = CRITERIA_KEYS[rowIdx];
  const c = CRITERIA_KEYS[colIdx];
  const entry = PAIR_LOOKUP[`${r}-${c}`];
  return entry ? entry.pairKey : null;
}

function getCellHeatmapClass(value) {
  if (value <= 1) return "";
  if (value <= 3) return "bg-blue-50";
  if (value <= 6) return "bg-blue-100";
  return "bg-blue-200";
}

function formatValue(value, isUpper) {
  if (value === 1) return "1";
  if (isUpper) {
    // Show integer for upper triangle
    return Math.round(value * 10) / 10 >= 1
      ? Math.round(value).toString()
      : value.toFixed(2);
  } else {
    // Show reciprocal fraction for lower triangle
    const inv = 1 / value;
    const rounded = Math.round(inv);
    return `1/${rounded}`;
  }
}

const MatrixTable = ({ comparisons, activeKey }) => {
  const weights = useMemo(() => {
    try {
      const matrix = buildComparisonMatrix(comparisons);
      const result = calculateAHP(matrix);
      return result.weights;
    } catch {
      return [0.25, 0.25, 0.25, 0.25];
    }
  }, [comparisons]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
      <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
        AHP Pairwise Matrix
      </h3>

      <div className="overflow-x-auto">
        <table className="w-full text-center text-sm border-collapse">
          <thead>
            <tr>
              <th className="p-1.5 text-left text-[11px] text-slate-400 font-semibold w-24"></th>
              {CRITERIA.map((c) => (
                <th
                  key={c}
                  className="p-1.5 text-[11px] font-black text-slate-600 uppercase tracking-tight"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CRITERIA_KEYS.map((rowKey, rowIdx) => (
              <tr key={rowKey}>
                <td className="p-1.5 text-left text-[11px] font-black text-slate-600 uppercase tracking-tight whitespace-nowrap">
                  {CRITERIA[rowIdx]}
                </td>
                {CRITERIA_KEYS.map((colKey, colIdx) => {
                  const isDiagonal = rowIdx === colIdx;
                  const isUpper = rowIdx < colIdx;
                  const isLower = rowIdx > colIdx;

                  const pairKey = isUpper
                    ? getActivePairKey(rowIdx, colIdx)
                    : isLower
                      ? getActivePairKey(colIdx, rowIdx)
                      : null;

                  const isActive = activeKey && pairKey === activeKey;
                  const value = isDiagonal
                    ? 1
                    : getRawValue(comparisons, rowKey, colKey);

                  const isEqual = value === 1 && !isDiagonal;
                  const heatmap = isUpper ? getCellHeatmapClass(value) : "";

                  return (
                    <td
                      key={colKey}
                      className={[
                        "p-1.5 text-center rounded transition-all",
                        isDiagonal
                          ? "bg-slate-100 text-slate-400 text-xs font-bold"
                          : isUpper
                            ? `font-black text-slate-800 text-xs ${heatmap} ${isActive ? "ring-2 ring-blue-400 ring-inset rounded" : ""}`
                            : `text-slate-400 text-xs opacity-60 ${isActive ? "ring-2 ring-blue-300 ring-inset rounded" : ""}`,
                        isEqual && !isDiagonal ? "opacity-40" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {isDiagonal
                        ? "1"
                        : isUpper
                          ? isEqual
                            ? "—"
                            : formatValue(value, true)
                          : isEqual
                            ? "—"
                            : formatValue(value, false)}
                    </td>
                  );
                })}
              </tr>
            ))}

            {/* Weight row */}
            <tr className="border-t-2 border-slate-200">
              <td className="p-1.5 text-left text-[11px] font-black text-blue-600 uppercase tracking-tight">
                Weight
              </td>
              {weights.map((w, i) => (
                <td
                  key={i}
                  className="p-1.5 text-center text-xs font-black text-blue-600"
                >
                  {(w * 100).toFixed(1)}%
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-slate-400">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded bg-blue-50 border border-blue-100"></span>
          Low (1–3)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded bg-blue-100 border border-blue-200"></span>
          Medium (4–6)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded bg-blue-200 border border-blue-300"></span>
          High (7–9)
        </span>
      </div>
    </div>
  );
};

export default MatrixTable;

