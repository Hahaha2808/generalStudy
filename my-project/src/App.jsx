import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Truck,
  Calculator,
  ShieldCheck,
  ChevronRight,
  Info,
} from "lucide-react";
import { CARRIER_DATA, calculateShippingCost } from "./data/carrierData";

const DecisionSupportSystem = () => {
  const [shipment, setShipment] = useState({
    weight: 1,
    zone: "Same province",
    budget: 50000,
  });
  const [comparisons, setComparisons] = useState({
    cost_time: { winner: "equal", scale: 1 },
    cost_rel: { winner: "equal", scale: 1 },
    cost_sec: { winner: "equal", scale: 1 },
    time_rel: { winner: "equal", scale: 1 },
    time_sec: { winner: "equal", scale: 1 },
    rel_sec: { winner: "equal", scale: 1 },
  });
  const [results, setResults] = useState(null);
  const [cr, setCr] = useState(0);

  const calculateWeights = () => {
    const getVal = (pair) =>
      pair.winner === "left" ? pair.scale : 1 / pair.scale;
    const matrix = [
      [
        1,
        getVal(comparisons.cost_time),
        getVal(comparisons.cost_rel),
        getVal(comparisons.cost_sec),
      ],
      [
        1 / getVal(comparisons.cost_time),
        1,
        getVal(comparisons.time_rel),
        getVal(comparisons.time_sec),
      ],
      [
        1 / getVal(comparisons.cost_rel),
        1 / getVal(comparisons.time_rel),
        1,
        getVal(comparisons.rel_sec),
      ],
      [
        1 / getVal(comparisons.cost_sec),
        1 / getVal(comparisons.time_sec),
        1 / getVal(comparisons.rel_sec),
        1,
      ],
    ];
    const rowProducts = matrix.map((row) =>
      Math.pow(
        row.reduce((a, b) => a * b),
        1 / 4,
      ),
    );
    const sumProducts = rowProducts.reduce((a, b) => a + b);
    const weights = rowProducts.map((p) => p / sumProducts);
    const colSums = [0, 1, 2, 3].map((j) =>
      matrix.reduce((sum, row) => sum + row[j], 0),
    );
    const lambdaMax = weights.reduce((acc, w, i) => acc + w * colSums[i], 0);
    const CI = (lambdaMax - 4) / 3;
    setCr(CI / 0.9);
    return weights;
  };

  const handleCalculate = () => {
    const [wCost, wTime, wRel, wSec] = calculateWeights();
    const processed = CARRIER_DATA.map((c) => {
      const finalCost = calculateShippingCost(
        c,
        parseFloat(shipment.weight),
        shipment.zone,
      );
      const deliveryTime = c.deliveryTime[shipment.zone];
      const costScore = finalCost > 0 ? (1 / finalCost) * 20000 : 0;
      const totalScore =
        costScore * wCost +
        (1 / deliveryTime) * wTime +
        c.reliability * wRel +
        (c.securityScore / 10) * wSec;
      return { ...c, finalCost, time: deliveryTime, totalScore };
    });
    setResults(
      processed
        .filter((c) => c.finalCost <= shipment.budget)
        .sort((a, b) => b.totalScore - a.totalScore),
    );
  };

  const updateComparison = (key, val) => {
    let winner = "equal";
    let scale = 1;
    const numVal = parseInt(val);
    if (numVal < 0) {
      winner = "left";
      scale = Math.abs(numVal);
    } else if (numVal > 0) {
      winner = "right";
      scale = numVal;
    }
    setComparisons((prev) => ({ ...prev, [key]: { winner, scale } }));
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans antialiased p-4 md:p-10">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            Smart Carrier Selector
          </h1>
          <p className="text-slate-500 flex items-center justify-center md:justify-start gap-2">
            AI-driven logistics selection using the Analytic Hierarchy Process
            (AHP).
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* Left Column: Shipment Info */}
          <div className="lg:col-span-4 space-y-6">
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-bold mb-5 flex items-center gap-2 text-blue-600">
                <Truck size={20} /> 1. Shipment Details
              </h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full bg-slate-50 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 transition-all outline-none border"
                    value={shipment.weight}
                    onChange={(e) =>
                      setShipment({ ...shipment, weight: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Delivery Zone
                  </label>
                  <select
                    className="w-full bg-slate-50 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none border"
                    value={shipment.zone}
                    onChange={(e) =>
                      setShipment({ ...shipment, zone: e.target.value })
                    }
                  >
                    <option value="Same province">Same Province</option>
                    <option value="Near inter-province">
                      Near Inter-province
                    </option>
                    <option value="Far inter-province">
                      Far Inter-province
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Max Budget (VND)
                  </label>
                  <input
                    type="number"
                    className="w-full bg-slate-50 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none border"
                    value={shipment.budget}
                    onChange={(e) =>
                      setShipment({ ...shipment, budget: e.target.value })
                    }
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Comparison */}
          <div className="lg:col-span-8">
            <section className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200 mb-8">
              <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-blue-600">
                <Calculator size={20} /> 2. Preference Evaluation
              </h2>

              <div className="space-y-8">
                {[
                  {
                    key: "cost_time",
                    l: "Cheaper",
                    r: "Faster",
                    q: "Do you prioritize shipping cost or delivery speed?",
                  },
                  {
                    key: "cost_rel",
                    l: "Budget",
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
                    l: "Speed",
                    r: "Stability",
                    q: "Is fast delivery or operational consistency more critical?",
                  },
                  {
                    key: "time_sec",
                    l: "Speed",
                    r: "Security",
                    q: "Time-to-door vs information security standards?",
                  },
                  {
                    key: "rel_sec",
                    l: "Reliability",
                    r: "Security",
                    q: "Operational trust vs high-end security certifications?",
                  },
                ].map((pair) => (
                  <div key={pair.key} className="group">
                    <p className="text-slate-800 font-medium mb-4 flex items-center gap-2 text-sm">
                      <ChevronRight size={16} className="text-blue-500" />{" "}
                      {pair.q}
                    </p>
                    <div className="flex items-center gap-4 px-2">
                      <span
                        className={`text-xs font-bold w-20 text-right transition-colors ${comparisons[pair.key].winner === "left" ? "text-blue-600" : "text-slate-400"}`}
                      >
                        {pair.l}
                      </span>
                      <input
                        type="range"
                        min="-9"
                        max="9"
                        step="2"
                        className="flex-1 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
                        value={
                          comparisons[pair.key].winner === "equal"
                            ? 0
                            : comparisons[pair.key].winner === "left"
                              ? -comparisons[pair.key].scale
                              : comparisons[pair.key].scale
                        }
                        onChange={(e) =>
                          updateComparison(pair.key, e.target.value)
                        }
                      />
                      <span
                        className={`text-xs font-bold w-20 text-left transition-colors ${comparisons[pair.key].winner === "right" ? "text-blue-600" : "text-slate-400"}`}
                      >
                        {pair.r}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* CR Alert */}
              <div
                className={`mt-10 p-4 rounded-xl flex items-center gap-3 border ${cr > 0.1 ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"}`}
              >
                {cr > 0.1 ? (
                  <AlertCircle size={20} />
                ) : (
                  <CheckCircle2 size={20} />
                )}
                <div className="text-xs">
                  <span className="font-bold">
                    Consistency Ratio (CR): {cr.toFixed(3)}
                  </span>
                  {cr > 0.1
                    ? " — Your choices are contradictory. Please adjust the sliders for a logical result."
                    : " — Your preferences are perfectly consistent!"}
                </div>
              </div>
            </section>

            <button
              onClick={handleCalculate}
              disabled={cr > 0.1}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 mb-10 active:scale-95"
            >
              Analyze & Generate Recommendations
            </button>
          </div>
        </div>

        {/* Results Section */}
        {results && (
          <div className="space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
              Best Match Recommendations{" "}
              <span className="text-sm font-normal text-slate-400 opacity-70">
                / Calculated via AHP
              </span>
            </h2>
            <div className="grid gap-6">
              {results.length > 0 ? (
                results.map((c, i) => (
                  <div
                    key={c.name}
                    className={`bg-white rounded-3xl p-6 md:p-8 border-2 transition-all relative overflow-hidden ${i === 0 ? "border-blue-500 shadow-xl shadow-blue-50 ring-4 ring-blue-50" : "border-slate-100 shadow-sm"}`}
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
                            Priority Score: {(c.totalScore * 100).toFixed(1)}%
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
        )}
      </div>
    </div>
  );
};

export default DecisionSupportSystem;
