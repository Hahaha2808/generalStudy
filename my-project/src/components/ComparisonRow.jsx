import React from "react";

const SAATY_LABELS = {
  1: "Equal Importance",
  2: "Weak",
  3: "Moderate",
  4: "Moderate-Strong",
  5: "Strong",
  6: "Strong-Very Strong",
  7: "Very Strong",
  8: "Very Strong-Extreme",
  9: "Extreme",
};

// Button values: -9 to -2 (left), 0 (equal/center), 2 to 9 (right)
// We skip -1 and 1 intentionally — center button is "equal" = 0
const LEFT_VALS = [-9, -8, -7, -6, -5, -4, -3, -2];
const RIGHT_VALS = [2, 3, 4, 5, 6, 7, 8, 9];

function getVerbalSentence(pair, value) {
  if (value === 0) {
    return "Equal Importance — both criteria matter equally (1)";
  }
  const scale = Math.abs(value);
  const label = SAATY_LABELS[scale] || `Scale ${scale}`;
  if (value < 0) {
    return `"${pair.l}" is ${label} over "${pair.r}" (${scale})`;
  } else {
    return `"${pair.r}" is ${label} over "${pair.l}" (${scale})`;
  }
}

const ComparisonRow = ({ pair, value, onChange, onFocus, onBlur }) => {
  const handleButtonClick = (val) => {
    // Clicking the same active button deselects (goes back to 0/equal)
    if (val === value) {
      onChange(pair.key, 0);
    } else {
      onChange(pair.key, val);
    }
  };

  const isLeftActive = (val) => value === val;
  const isRightActive = (val) => value === val;
  const isCenterActive = value === 0;

  return (
    <div
      className="group"
      onMouseEnter={onFocus}
      onMouseLeave={onBlur}
      onFocusCapture={onFocus}
    >
      <p className="text-slate-800 font-medium mb-3 text-sm">{pair.q}</p>

      <div className="flex items-center gap-2 flex-wrap">
        {/* Left label */}
        <span
          className={`text-xs font-bold w-16 text-right shrink-0 transition-colors ${
            value < 0 ? "text-blue-600" : "text-slate-400"
          }`}
        >
          {pair.l}
        </span>

        {/* Left buttons (negative values — prefer left) */}
        <div className="flex gap-0.5">
          {LEFT_VALS.map((val) => {
            const scale = Math.abs(val);
            const active = isLeftActive(val);
            return (
              <button
                key={val}
                title={SAATY_LABELS[scale]}
                onClick={() => handleButtonClick(val)}
                className={`w-7 h-7 rounded text-[11px] font-bold transition-all border ${
                  active
                    ? "bg-blue-600 text-white border-blue-700 shadow-sm scale-110"
                    : "bg-blue-50 text-blue-400 border-blue-100 hover:bg-blue-100 hover:text-blue-600"
                }`}
              >
                {scale}
              </button>
            );
          })}
        </div>

        {/* Center "Equal" button */}
        <button
          title="Equal Importance"
          onClick={() => handleButtonClick(0)}
          className={`h-7 px-2 rounded text-[11px] font-bold transition-all border ${
            isCenterActive
              ? "bg-slate-600 text-white border-slate-700 shadow-sm scale-110"
              : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
          }`}
        >
          =
        </button>

        {/* Right buttons (positive values — prefer right) */}
        <div className="flex gap-0.5">
          {RIGHT_VALS.map((val) => {
            const active = isRightActive(val);
            return (
              <button
                key={val}
                title={SAATY_LABELS[val]}
                onClick={() => handleButtonClick(val)}
                className={`w-7 h-7 rounded text-[11px] font-bold transition-all border ${
                  active
                    ? "bg-amber-500 text-white border-amber-600 shadow-sm scale-110"
                    : "bg-amber-50 text-amber-400 border-amber-100 hover:bg-amber-100 hover:text-amber-600"
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>

        {/* Right label */}
        <span
          className={`text-xs font-bold w-16 text-left shrink-0 transition-colors ${
            value > 0 ? "text-amber-600" : "text-slate-400"
          }`}
        >
          {pair.r}
        </span>
      </div>

      {/* Live verbal sentence */}
      <p className="mt-2 text-xs text-slate-500 italic pl-1">
        {getVerbalSentence(pair, value)}
      </p>
    </div>
  );
};

export default ComparisonRow;

