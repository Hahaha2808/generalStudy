import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, Truck, Calculator } from 'lucide-react';
//data và hàm tính toán chi phí vận chuyển
import { CARRIER_DATA, calculateShippingCost } from './data/carrierData';
const CARRIERS = [
  { id: 1, name: 'SwiftLogistics', costBase: 15000, time: 1.5, reliability: 0.95 },
  { id: 2, name: 'EcoParcel', costBase: 12000, time: 3.0, reliability: 0.85 },
  { id: 3, name: 'RapidPost', costBase: 25000, time: 1.0, reliability: 0.98 },
  { id: 4, name: 'StandardShip', costBase: 10000, time: 4.0, reliability: 0.80 },
];

const SAATY_SCALE = [1, 3, 5, 7, 9];

const DecisionSupportSystem = () => {
  // --- State ---
  const [shipment, setShipment] = useState({ weight: 1, zone: 'Same province', budget: 30000 });
  const [comparisons, setComparisons] = useState({
    cost_time: { winner: 'equal', scale: 1 },
    cost_rel: { winner: 'equal', scale: 1 },
    time_rel: { winner: 'equal', scale: 1 },
  });
  const [results, setResults] = useState(null);
  const [cr, setCr] = useState(0);

  // --- AHP Logic ---
  const calculateWeights = () => {
    // Construct Matrix based on choices
    const getVal = (pair) => (pair.winner === 'left' ? pair.scale : 1 / pair.scale);
    
    const matrix = [
      [1, getVal(comparisons.cost_time), getVal(comparisons.cost_rel)],
      [1 / getVal(comparisons.cost_time), 1, getVal(comparisons.time_rel)],
      [1 / getVal(comparisons.cost_rel), 1 / getVal(comparisons.time_rel), 1]
    ];

    // Simple geometric mean normalization for weights
    const rowProducts = matrix.map(row => Math.pow(row.reduce((a, b) => a * b), 1/3));
    const sumProducts = rowProducts.reduce((a, b) => a + b);
    const weights = rowProducts.map(p => p / sumProducts);

    // Consistency Ratio (CR) Calculation (RI for n=3 is 0.58)
    const colSums = [0, 1, 2].map(j => matrix[0][j] + matrix[1][j] + matrix[2][j]);
    const lambdaMax = weights.reduce((acc, w, i) => acc + w * colSums[i], 0);
    const CI = (lambdaMax - 3) / 2;
    const calculatedCR = CI / 0.58;
    
    setCr(calculatedCR);
    return weights; // [Cost, Time, Reliability]
  };

  const handleCalculate = () => {
    const [wCost, wTime, wRel] = calculateWeights();
    const weightInput = parseFloat(shipment.weight) || 0;

    const processed = CARRIER_DATA.map(c => {
    const finalCost = calculateShippingCost(c, weightInput, shipment.zone);
    const deliveryTime = c.deliveryTime[shipment.zone];

    // Tính điểm chuẩn hóa (càng cao càng tốt)
    const costScore = finalCost > 0 ? (1 / finalCost) * 100000 : 0; 
    const timeScore = 1 / deliveryTime;
    const relScore = c.reliability;

    const totalScore = (costScore * wCost) + (timeScore * wTime) + (relScore * wRel);

    return { ...c, finalCost, time: deliveryTime, totalScore };
  });

  // Lọc theo ngân sách người dùng nhập
  const filtered = processed.filter(c => c.finalCost <= shipment.budget);
  setResults(filtered.sort((a, b) => b.totalScore - a.totalScore));
};

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans text-gray-900">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="text-center">
          <h1 className="text-3xl font-bold text-blue-900">Carrier Decision Support</h1>
          <p className="text-gray-600">Smart last-mile selection using AHP methodology</p>
        </header>

        <div className="grid md:grid-cols-2 gap-8">
          {/* 1. Shipment Info */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Truck size={20} className="text-blue-600" /> Shipment Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Weight (kg)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-md" 
                  value={shipment.weight}
                  onChange={(e) => setShipment({...shipment, weight: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Delivery Zone</label>
                <select 
                  className="w-full p-2 border rounded-md"
                  value={shipment.zone}
                  onChange={(e) => setShipment({...shipment, zone: e.target.value})}
                >
                  <option>Same province</option>
                  <option>Near inter-province</option>
                  <option>Far inter-province</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Max Budget (VND)</label>
                <input 
                  type="number" 
                  className="w-full p-2 border rounded-md" 
                  value={shipment.budget}
                  onChange={(e) => setShipment({...shipment, budget: e.target.value})}
                />
              </div>
            </div>
          </section>

          {/* 2. AHP Pairwise */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Calculator size={20} className="text-blue-600" /> Priority Evaluation
            </h2>
            <div className="space-y-6">
              {[
                { key: 'cost_time', l: 'Cost', r: 'Time' },
                { key: 'cost_rel', l: 'Cost', r: 'Reliability' },
                { key: 'time_rel', l: 'Time', r: 'Reliability' }
              ].map(pair => (
                <div key={pair.key} className="text-sm border-b pb-4">
                  <p className="font-medium mb-2 text-center">Which is more important?</p>
                  <div className="flex justify-between items-center mb-3">
                    <button 
                      onClick={() => setComparisons({...comparisons, [pair.key]: {...comparisons[pair.key], winner: 'left'}})}
                      className={`px-3 py-1 rounded-full ${comparisons[pair.key].winner === 'left' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                    >{pair.l}</button>
                    <button 
                      onClick={() => setComparisons({...comparisons, [pair.key]: {winner: 'equal', scale: 1}})}
                      className={`px-3 py-1 rounded-full ${comparisons[pair.key].winner === 'equal' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                    >Equal</button>
                    <button 
                      onClick={() => setComparisons({...comparisons, [pair.key]: {...comparisons[pair.key], winner: 'right'}})}
                      className={`px-3 py-1 rounded-full ${comparisons[pair.key].winner === 'right' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                    >{pair.r}</button>
                  </div>
                  
                  {comparisons[pair.key].winner !== 'equal' && (
                    <div className="flex justify-center gap-2">
                      {SAATY_SCALE.slice(1).map(s => (
                        <button 
                          key={s}
                          onClick={() => setComparisons({...comparisons, [pair.key]: {...comparisons[pair.key], scale: s}})}
                          className={`w-8 h-8 rounded-full border text-xs ${comparisons[pair.key].scale === s ? 'border-blue-600 text-blue-600 bg-blue-50' : ''}`}
                        >{s}</button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              <div className={`p-3 rounded-lg text-xs flex items-center gap-2 ${cr > 0.1 ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700'}`}>
                {cr > 0.1 ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
                Consistency Ratio: {cr.toFixed(3)} {cr > 0.1 && "(Please revise judgments)"}
              </div>
            </div>
          </section>
        </div>

        <button 
          onClick={handleCalculate}
          disabled={cr > 0.1}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold py-4 rounded-xl transition-all shadow-lg"
        >
          Generate Recommendations
        </button>

        {/* 4. Results Section */}
        {results && (
          <section className="space-y-4">
            <h2 className="text-2xl font-bold">Recommended Carriers</h2>
            {results.length > 0 ? (
              results.slice(0, 3).map((carrier, idx) => (
                <div key={carrier.id} className={`p-6 rounded-xl border-2 transition-all ${idx === 0 ? 'border-blue-500 bg-blue-50 scale-105' : 'border-gray-200 bg-white'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold bg-blue-600 text-white px-2 py-0.5 rounded">Rank {idx + 1}</span>
                        <h3 className="text-xl font-bold">{carrier.name}</h3>
                      </div>
                      <div className="grid grid-cols-3 gap-4 mt-4 text-sm">
                        <div>
                          <p className="text-gray-500">Shipping Cost</p>
                          <p className="font-bold text-lg text-blue-600">{carrier.finalCost.toLocaleString()} VND</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Delivery Time</p>
                          <p className="font-bold text-lg">{carrier.time} Days</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Reliability</p>
                          <p className="font-bold text-lg">{(carrier.reliability * 100).toFixed(0)}%</p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Overall Score</p>
                      <p className="text-3xl font-black text-blue-900">{carrier.totalScore.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 bg-red-50 border-2 border-dashed border-red-200 rounded-xl text-center">
                <p className="text-red-600 font-bold mb-2">No carriers match your budget.</p>
                <p className="text-sm text-red-500">Try increasing your budget to at least 15,000 VND.</p>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default DecisionSupportSystem;