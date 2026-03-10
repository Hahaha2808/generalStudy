import React, { useMemo } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

// Helper: get the raw numeric value (>1 = left preferred, <1 = right preferred)
function getPairValue(comparisons, key) {
  const pair = comparisons[key];
  if (!pair) return 1;
  if (pair.winner === "equal") return 1;
  if (pair.winner === "left") return pair.scale;
  return 1 / pair.scale;
}

// Key mapping for all 6 pairs to their two criteria
const PAIR_LABELS = {
  cost_time: ["Cost", "Time"],
  cost_rel: ["Cost", "Reliability"],
  cost_sec: ["Cost", "Security"],
  time_rel: ["Time", "Reliability"],
  time_sec: ["Time", "Security"],
  rel_sec: ["Reliability", "Security"],
};

// Helper: get value between two criteria by traversing pair keys
function getValueBetween(comparisons, criteriaA, criteriaB) {
  // criteria order: cost, time, rel, sec
  const keyMap = {
    "cost-time": { key: "cost_time", inv: false },
    "time-cost": { key: "cost_time", inv: true },
    "cost-rel": { key: "cost_rel", inv: false },
    "rel-cost": { key: "cost_rel", inv: true },
    "cost-sec": { key: "cost_sec", inv: false },
    "sec-cost": { key: "cost_sec", inv: true },
    "time-rel": { key: "time_rel", inv: false },
    "rel-time": { key: "time_rel", inv: true },
    "time-sec": { key: "time_sec", inv: false },
    "sec-time": { key: "time_sec", inv: true },
    "rel-sec": { key: "rel_sec", inv: false },
    "sec-rel": { key: "rel_sec", inv: true },
  };

  const lookup = keyMap[`${criteriaA}-${criteriaB}`];
  if (!lookup) return 1;
  const raw = getPairValue(comparisons, lookup.key);
  return lookup.inv ? 1 / raw : raw;
}

// Detect transitivity violations among triples
function detectConflicts(comparisons) {
  const criteria = ["cost", "time", "rel", "sec"];
  const conflictingKeys = new Set();

  for (let a = 0; a < criteria.length; a++) {
    for (let b = 0; b < criteria.length; b++) {
      if (b === a) continue;
      for (let c = 0; c < criteria.length; c++) {
        if (c === a || c === b) continue;
        // Check if val(a,b) * val(b,c) is consistent with val(a,c)
        const vab = getValueBetween(comparisons, criteria[a], criteria[b]);
        const vbc = getValueBetween(comparisons, criteria[b], criteria[c]);
        const vac = getValueBetween(comparisons, criteria[a], criteria[c]);

        const expected = vab * vbc;
        const ratio = expected / vac;
        // If ratio deviates significantly (>3x or <1/3), flag the pair
        if (ratio > 3 || ratio < 1 / 3) {
          // Identify which pair keys are involved
          const pairAB = getPairKey(criteria[a], criteria[b]);
          const pairBC = getPairKey(criteria[b], criteria[c]);
          const pairAC = getPairKey(criteria[a], criteria[c]);
          if (pairAB) conflictingKeys.add(pairAB);
          if (pairBC) conflictingKeys.add(pairBC);
          if (pairAC) conflictingKeys.add(pairAC);
        }
      }
    }
  }

  return conflictingKeys;
}

function getPairKey(a, b) {
  const keyMap = {
    "cost-time": "cost_time",
    "time-cost": "cost_time",
    "cost-rel": "cost_rel",
    "rel-cost": "cost_rel",
    "cost-sec": "cost_sec",
    "sec-cost": "cost_sec",
    "time-rel": "time_rel",
    "rel-time": "time_rel",
    "time-sec": "time_sec",
    "sec-time": "time_sec",
    "rel-sec": "rel_sec",
    "sec-rel": "rel_sec",
  };
  return keyMap[`${a}-${b}`] || null;
}

const SaatyCrLive = ({ cr, isConsistent, comparisons }) => {
  const conflictingKeys = useMemo(
    () => (isConsistent ? new Set() : detectConflicts(comparisons)),
    [comparisons, isConsistent],
  );

  // Gauge: 0 → 0.1 → 0.2+, clamp display at 0.2
  const gaugePct = Math.min((cr / 0.2) * 100, 100);
  const gaugeColor =
    cr <= 0.05
      ? "bg-emerald-500"
      : cr <= 0.1
        ? "bg-yellow-400"
        : "bg-red-500";

  return (
    <div
      className={`mt-6 p-4 rounded-xl border ${
        !isConsistent
          ? "bg-amber-50 border-amber-200"
          : "bg-emerald-50 border-emerald-200"
      }`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        {!isConsistent ? (
          <AlertCircle size={18} className="text-amber-600 shrink-0" />
        ) : (
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
        )}
        <span
          className={`text-sm font-bold ${isConsistent ? "text-emerald-800" : "text-amber-800"}`}
        >
          Consistency Ratio (CR): {cr.toFixed(3)}
        </span>
      </div>

      {/* Gauge bar */}
      <div className="relative h-3 bg-slate-200 rounded-full overflow-hidden mb-2">
        <div
          className={`h-full rounded-full transition-all duration-500 ${gaugeColor}`}
          style={{ width: `${gaugePct}%` }}
        />
        {/* Threshold marker at 0.1 (50% of 0.2 scale) */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-slate-600 opacity-50"
          style={{ left: "50%" }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-slate-400 mb-3">
        <span>0</span>
        <span className="text-slate-500 font-semibold">0.1 ← threshold</span>
        <span>0.2+</span>
      </div>

      {/* Verdict */}
      <p
        className={`text-xs ${isConsistent ? "text-emerald-700" : "text-amber-700"}`}
      >
        {isConsistent
          ? "Your preferences are perfectly consistent!"
          : "Your choices are contradictory. Please adjust for a logical result."}
      </p>

      {/* Conflicting pairs */}
      {!isConsistent && conflictingKeys.size > 0 && (
        <div className="mt-3 pt-3 border-t border-amber-200">
          <p className="text-[11px] font-bold text-amber-700 mb-1">
            Likely conflicting comparisons:
          </p>
          <div className="flex flex-wrap gap-1">
            {[...conflictingKeys].map((key) => {
              const labels = PAIR_LABELS[key];
              return (
                <span
                  key={key}
                  className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[11px] rounded-full border border-amber-300 font-medium"
                >
                  {labels ? `${labels[0]} vs ${labels[1]}` : key}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default SaatyCrLive;

