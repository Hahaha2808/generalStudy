import React from "react";
import { Info, ShieldCheck } from "lucide-react";

const ResultsPanel = ({ results, isConsistent }) => {
  if (!isConsistent || !results) return null;

  return (
    <div className="space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
        Best Match Recommendations{" "}
        <span className="text-sm font-normal text-slate-400 opacity-70">
          / Ranked via TOPSIS (with AHP weights)
        </span>
      </h2>
      <div className="grid gap-6">
        {results.length > 0 ? (
          results.map((c, i) => (
            <div
              key={c.name}
              className={`bg-white rounded-3xl p-6 md:p-8 border-2 transition-all relative overflow-hidden ${
                i === 0
                  ? "border-blue-500 shadow-xl shadow-blue-50 ring-4 ring-blue-50"
                  : "border-slate-100 shadow-sm"
              }`}
            >
              {i === 0 && (
                <div className="absolute top-0 right-0 bg-blue-500 text-white px-6 py-1 rounded-bl-2xl text-[10px] font-black uppercase tracking-widest">
                  Top Pick
                </div>
              )}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-6 text-slate-400 uppercase tracking-widest text-[10px] font-black">
                    <span className={i === 0 ? "text-blue-600" : ""}>
                      Rank {i + 1}
                    </span>
                    <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                    <span>
                      TOPSIS Score: {(c.topsisScore * 100).toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 mb-6">
                    {c.name}
                  </h3>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                        Shipping Cost
                      </p>
                      <p className="text-xl font-black text-blue-600">
                        {c.finalCost.toLocaleString()}đ
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                        Est. Time
                      </p>
                      <p className="text-xl font-black text-slate-700">
                        {c.time} Days
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                        Reliability
                      </p>
                      <p className="text-xl font-black text-emerald-600">
                        {(c.reliability * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter flex items-center gap-1">
                        Security <ShieldCheck size={12} />
                      </p>
                      <p className="text-xl font-black text-slate-700">
                        {c.infoSecurity}/10
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center p-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <Info size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500 font-bold tracking-tight">
              No carriers found matching your budget requirements.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsPanel;

