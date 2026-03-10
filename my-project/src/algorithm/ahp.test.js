/**
 * Simple test to verify AHP implementation works correctly
 */

import { calculateAHP, buildComparisonMatrix } from "./ahp.js";

// Test 1: Consistent matrix (all criteria equal)
console.log("=== Test 1: Equal comparison matrix ===");
const equalComparisons = {
  cost_time: { winner: "equal", scale: 1 },
  cost_rel: { winner: "equal", scale: 1 },
  cost_sec: { winner: "equal", scale: 1 },
  time_rel: { winner: "equal", scale: 1 },
  time_sec: { winner: "equal", scale: 1 },
  rel_sec: { winner: "equal", scale: 1 },
};

const equalMatrix = buildComparisonMatrix(equalComparisons);
console.log("Comparison Matrix (equal):");
equalMatrix.forEach((row) => {
  console.log(row.map((v) => v.toFixed(3)).join("\t"));
});

const equalResult = calculateAHP(equalMatrix);
console.log("Weights:", equalResult.weights.map((w) => w.toFixed(4)).join(", "));
console.log("Lambda Max:", equalResult.lambdaMax.toFixed(4));
console.log("CI:", equalResult.CI.toFixed(6));
console.log("CR:", equalResult.CR.toFixed(6));
console.log("Is Consistent:", equalResult.isConsistent);
console.log();

// Test 2: Some preferences
console.log("=== Test 2: Cost prioritized over others ===");
const costPriorityComparisons = {
  cost_time: { winner: "left", scale: 3 }, // Cost > Time
  cost_rel: { winner: "left", scale: 2 },  // Cost > Reliability
  cost_sec: { winner: "left", scale: 2 },  // Cost > Security
  time_rel: { winner: "equal", scale: 1 }, // Time = Reliability
  time_sec: { winner: "equal", scale: 1 }, // Time = Security
  rel_sec: { winner: "equal", scale: 1 },  // Reliability = Security
};

const costPriorityMatrix = buildComparisonMatrix(costPriorityComparisons);
console.log("Comparison Matrix (cost priority):");
costPriorityMatrix.forEach((row) => {
  console.log(row.map((v) => v.toFixed(3)).join("\t"));
});

const costPriorityResult = calculateAHP(costPriorityMatrix);
console.log("Weights:", costPriorityResult.weights.map((w) => w.toFixed(4)).join(", "));
console.log("Lambda Max:", costPriorityResult.lambdaMax.toFixed(4));
console.log("CI:", costPriorityResult.CI.toFixed(6));
console.log("CR:", costPriorityResult.CR.toFixed(6));
console.log("Is Consistent:", costPriorityResult.isConsistent);
console.log("Criteria Order: [Cost, Time, Reliability, Security]");
console.log();

// Test 3: Verify principal eigenvector properties
console.log("=== Test 3: Verify weights sum to 1 ===");
const weightSum = costPriorityResult.weights.reduce((a, b) => a + b, 0);
console.log("Sum of weights:", weightSum.toFixed(6));
console.log("All weights positive:", costPriorityResult.weights.every((w) => w > 0));

