import React, { useState } from "react";
import { Calculator } from "lucide-react";
import ComparisonRow from "./ComparisonRow";
import SaatyCrLive from "./SaatyCrLive";

const COMPARISON_PAIRS = [
  {
    key: "cost_time",
    l: "Low Cost",
    r: "Low Delivery Time",
    q: "Do you prioritize shipping cost or delivery speed?",
  },
  {
    key: "cost_rel",
    l: "Low Cost",
    r: "Reliability",
    q: "Is a lower price more important than successful delivery rate?",
  },
  {
    key: "cost_sec",
    l: "Low Cost",
    r: "Security",
    q: "Do you prioritize cheap shipping or data security (ISO)?",
  },
  {
    key: "time_rel",
    l: "Low Delivery Time",
    r: "Reliability",
    q: "Is fast delivery or operational consistency more critical?",
  },
  {
    key: "time_sec",
    l: "Low Delivery Time",
    r: "Security",
    q: "Time-to-door vs information security standards?",
  },
  {
    key: "rel_sec",
    l: "Reliability",
    r: "Security",
    q: "Operational trust vs high-end security certifications?",
  },
];

// Convert comparisons state to a single integer value per pair (-9..9, 0=equal)
function getIntValue(comp) {
  if (comp.winner === "equal") return 0;
  if (comp.winner === "left") return -comp.scale;
  return comp.scale;
}

const AHPQuestionnaire = ({ comparisons, onChange, cr, isConsistent, onActiveKeyChange }) => {
  const [activeKey, setActiveKey] = useState(null);

  const handleChange = (key, intVal) => {
    let winner = "equal";
    let scale = 1;
    if (intVal < 0) {
      winner = "left";
      scale = Math.abs(intVal);
    } else if (intVal > 0) {
      winner = "right";
      scale = intVal;
    }
    onChange(key, { winner, scale });
  };

  const setActive = (key) => {
    setActiveKey(key);
    onActiveKeyChange?.(key);
  };

  return (
    <section className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
      <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-blue-600">
        <Calculator size={20} /> 2. Preference Evaluation
      </h2>

      <div className="space-y-6">
        {COMPARISON_PAIRS.map((pair) => (
          <ComparisonRow
            key={pair.key}
            pair={pair}
            value={getIntValue(comparisons[pair.key])}
            onChange={handleChange}
            onFocus={() => setActive(pair.key)}
            onBlur={() => {
              setActiveKey((prev) => (prev === pair.key ? null : prev));
              onActiveKeyChange?.(null);
            }}
          />
        ))}

        <SaatyCrLive
          cr={cr}
          isConsistent={isConsistent}
          comparisons={comparisons}
        />
      </div>
    </section>
  );
};

export default AHPQuestionnaire;



