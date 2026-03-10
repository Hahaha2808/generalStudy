import React, { useState } from "react";
import { CARRIER_DATA, calculateShippingCost } from "./data/carrierData";
import { calculateAHP, buildComparisonMatrix } from "./algorithm/ahp";
import {
  calculateTOPSIS,
  prepareCarrierAlternatives,
  getCarrierCriteriaNames,
  getCarrierCriteriaTypes,
} from "./algorithm/topsis";
import ShipmentForm from "./components/ShipmentForm";
import AHPQuestionnaire from "./components/AHPQuestionnaire";
import MatrixTable from "./components/MatrixTable";
import ResultsPanel from "./components/ResultsPanel";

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
  const [isConsistent, setIsConsistent] = useState(true);
  const [activeKey, setActiveKey] = useState(null);

  const calculateWeights = () => {
    // Build the comparison matrix from user inputs
    const comparisonMatrix = buildComparisonMatrix(comparisons);

    // Calculate AHP weights and consistency using principal eigenvector method
    const ahpResult = calculateAHP(comparisonMatrix);

    // Set the consistency ratio
    setCr(ahpResult.CR);

    setIsConsistent(ahpResult.isConsistent);

    // Return the weights (principal eigenvector)
    return ahpResult.weights;
  };

  const handleCalculate = () => {
    const ahpWeights = calculateWeights();

    // Prepare carrier data for TOPSIS analysis
    const alternatives = prepareCarrierAlternatives(
      CARRIER_DATA,
      parseFloat(shipment.weight),
      shipment.zone,
      calculateShippingCost,
    );

    // Get criteria configuration
    const criteriaNames = getCarrierCriteriaNames();
    const criteriaTypes = getCarrierCriteriaTypes();

    // Calculate TOPSIS rankings
    const topsisResults = calculateTOPSIS(
      alternatives,
      criteriaNames,
      ahpWeights,
      criteriaTypes,
    );

    // Filter by budget and prepare results
    const processed = topsisResults
      .map((result) => {
        const carrier = CARRIER_DATA.find((c) => c.name === result.name);
        return {
          ...carrier,
          ...result,
          finalCost: result.metrics.cost,
          time: result.metrics.time,
        };
      })
      .filter((c) => c.finalCost <= shipment.budget);

    setResults(processed);
  };

  // Called by AHPQuestionnaire when any comparison changes
  const updateComparison = (key, value) => {
    setComparisons((prev) => ({ ...prev, [key]: value }));
    // Recompute CR live on every change
    const updated = { ...comparisons, [key]: value };
    const matrix = buildComparisonMatrix(updated);
    const ahpResult = calculateAHP(matrix);
    setCr(ahpResult.CR);
    setIsConsistent(ahpResult.isConsistent);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans antialiased p-4 md:p-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            Smart Carrier Selector
          </h1>
          <p className="text-slate-500">
            AI-driven logistics selection using the Analytic Hierarchy Process
            (AHP).
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 mb-8">
          {/* Step 1: Shipment Details */}
          <div className="lg:col-span-4 space-y-6">
            <ShipmentForm
              shipment={shipment}
              onChange={(field, value) =>
                setShipment((prev) => ({ ...prev, [field]: value }))
              }
            />
            <MatrixTable comparisons={comparisons} activeKey={activeKey} />
          </div>

          {/* Step 2: AHP Questionnaire (questions + CR gauge) */}
          <div className="lg:col-span-8">
            <AHPQuestionnaire
              comparisons={comparisons}
              onChange={updateComparison}
              cr={cr}
              isConsistent={isConsistent}
              onActiveKeyChange={setActiveKey}
            />
          </div>
        </div>

        {/* Calculate button */}
        <button
          onClick={handleCalculate}
          disabled={!isConsistent}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 mb-10 active:scale-95"
        >
          Analyze &amp; Generate Recommendations
        </button>

        {/* Step 4: Results */}
        <ResultsPanel results={results} isConsistent={isConsistent} />
      </div>
    </div>
  );
};

export default DecisionSupportSystem;
