/**
 * TOPSIS (Technique for Order Performance by Similarity to Ideal Solution)
 * Multi-criteria decision-making method to rank alternatives
 */

/**
 * Normalize the decision matrix
 * Each column (criterion) is normalized using vector normalization
 * @param {number[][]} matrix - Decision matrix (alternatives × criteria)
 * @returns {number[][]} - Normalized matrix
 */
function normalizeMatrix(matrix) {
  const m = matrix.length;    // number of alternatives
  const n = matrix[0].length; // number of criteria

  const normalized = [];

  for (let j = 0; j < n; j++) {
    // Calculate the sum of squares for this criterion column
    let sumSquares = 0;
    for (let i = 0; i < m; i++) {
      sumSquares += matrix[i][j] * matrix[i][j];
    }
    const norm = Math.sqrt(sumSquares);

    // Normalize each element in this column
    for (let i = 0; i < m; i++) {
      if (!normalized[i]) normalized[i] = [];
      normalized[i][j] = norm > 0 ? matrix[i][j] / norm : 0;
    }
  }

  return normalized;
}

/**
 * Calculate the weighted normalized decision matrix
 * @param {number[][]} normalizedMatrix - Normalized decision matrix
 * @param {number[]} weights - Weights for each criterion (from AHP)
 * @returns {number[][]} - Weighted normalized matrix
 */
function calculateWeightedMatrix(normalizedMatrix, weights) {
  const m = normalizedMatrix.length;
  const n = normalizedMatrix[0].length;

  const weighted = [];

  for (let i = 0; i < m; i++) {
    weighted[i] = [];
    for (let j = 0; j < n; j++) {
      weighted[i][j] = normalizedMatrix[i][j] * weights[j];
    }
  }

  return weighted;
}

/**
 * Determine ideal and negative-ideal solutions
 * Ideal solution: maximum for benefit criteria, minimum for cost criteria
 * @param {number[][]} weightedMatrix - Weighted normalized matrix
 * @param {string[]} criteriaTypes - Array of "benefit" or "cost" for each criterion
 * @returns {object} - { idealSolution, negativeIdealSolution }
 */
function determineIdealSolutions(weightedMatrix, criteriaTypes) {
  const m = weightedMatrix.length;
  const n = weightedMatrix[0].length;

  const idealSolution = [];
  const negativeIdealSolution = [];

  for (let j = 0; j < n; j++) {
    const column = [];
    for (let i = 0; i < m; i++) {
      column.push(weightedMatrix[i][j]);
    }

    if (criteriaTypes[j] === "benefit") {
      // For benefit criteria: ideal = max, negative-ideal = min
      idealSolution[j] = Math.max(...column);
      negativeIdealSolution[j] = Math.min(...column);
    } else {
      // For cost criteria: ideal = min, negative-ideal = max
      idealSolution[j] = Math.min(...column);
      negativeIdealSolution[j] = Math.max(...column);
    }
  }

  return { idealSolution, negativeIdealSolution };
}

/**
 * Calculate separation measures (distance to ideal and negative-ideal solutions)
 * @param {number[][]} weightedMatrix - Weighted normalized matrix
 * @param {number[]} idealSolution - Ideal solution
 * @param {number[]} negativeIdealSolution - Negative-ideal solution
 * @returns {object} - { separationFromIdeal, separationFromNegativeIdeal }
 */
function calculateSeparations(
  weightedMatrix,
  idealSolution,
  negativeIdealSolution,
) {
  const m = weightedMatrix.length;
  const n = weightedMatrix[0].length;

  const separationFromIdeal = [];
  const separationFromNegativeIdeal = [];

  for (let i = 0; i < m; i++) {
    let sumIdeal = 0;
    let sumNegativeIdeal = 0;

    for (let j = 0; j < n; j++) {
      // Distance to ideal solution
      sumIdeal += Math.pow(weightedMatrix[i][j] - idealSolution[j], 2);
      // Distance to negative-ideal solution
      sumNegativeIdeal += Math.pow(
        weightedMatrix[i][j] - negativeIdealSolution[j],
        2,
      );
    }

    separationFromIdeal[i] = Math.sqrt(sumIdeal);
    separationFromNegativeIdeal[i] = Math.sqrt(sumNegativeIdeal);
  }

  return { separationFromIdeal, separationFromNegativeIdeal };
}

/**
 * Calculate TOPSIS scores (closeness to ideal solution)
 * Score = Di- / (Di+ + Di-)
 * Range: 0 to 1, higher is better
 * @param {number[]} separationFromIdeal - S+i (distance to ideal)
 * @param {number[]} separationFromNegativeIdeal - S-i (distance to negative-ideal)
 * @returns {number[]} - TOPSIS scores for each alternative
 */
function calculateTopsisScores(
  separationFromIdeal,
  separationFromNegativeIdeal,
) {
  const scores = [];

  for (let i = 0; i < separationFromIdeal.length; i++) {
    const denominator =
      separationFromIdeal[i] + separationFromNegativeIdeal[i];
    const score =
      denominator > 0
        ? separationFromNegativeIdeal[i] / denominator
        : 0;
    scores.push(score);
  }

  return scores;
}

/**
 * Main TOPSIS function
 * @param {object[]} alternatives - Array of alternatives with criteria values
 *   Example: [
 *     { name: "Carrier A", cost: 30000, time: 2, reliability: 0.99, security: 9.5 },
 *     ...
 *   ]
 * @param {string[]} criteriaNames - Names of the criteria in order
 * @param {number[]} weights - AHP weights for each criterion (normalized to sum=1)
 * @param {string[]} criteriaTypes - "benefit" or "cost" for each criterion
 *   Example: ["cost", "benefit", "benefit", "benefit"]
 *   cost = lower is better, benefit = higher is better
 * @returns {object[]} - Ranked alternatives with TOPSIS scores
 *   [
 *     {
 *       name: "Carrier A",
 *       topsisScore: 0.85,
 *       rank: 1,
 *       metrics: { cost: 30000, time: 2, ... }
 *     },
 *     ...
 *   ]
 */
export function calculateTOPSIS(
  alternatives,
  criteriaNames,
  weights,
  criteriaTypes,
) {
  const m = alternatives.length;
  const n = criteriaNames.length;

  // Step 1: Build decision matrix from alternatives
  const decisionMatrix = [];
  for (let i = 0; i < m; i++) {
    decisionMatrix[i] = [];
    for (let j = 0; j < n; j++) {
      const val = alternatives[i][criteriaNames[j]];
      decisionMatrix[i][j] = (val !== undefined && !isNaN(val)) ? val : 0;
    }
  }

  // Step 2: Normalize the decision matrix
  const normalizedMatrix = normalizeMatrix(decisionMatrix);

  // Step 3: Calculate weighted normalized decision matrix
  const weightedMatrix = calculateWeightedMatrix(normalizedMatrix, weights);

  // Step 4: Determine ideal and negative-ideal solutions
  const { idealSolution, negativeIdealSolution } = determineIdealSolutions(
    weightedMatrix,
    criteriaTypes,
  );

  // Step 5: Calculate separation measures
  const { separationFromIdeal, separationFromNegativeIdeal } =
    calculateSeparations(weightedMatrix, idealSolution, negativeIdealSolution);

  // Step 6: Calculate TOPSIS scores
  const topsisScores = calculateTopsisScores(
    separationFromIdeal,
    separationFromNegativeIdeal,
  );

  // Step 7: Rank alternatives by TOPSIS score
  const results = [];
  for (let i = 0; i < m; i++) {
    results.push({
      name: alternatives[i].name,
      topsisScore: topsisScores[i],
      separationFromIdeal: separationFromIdeal[i],
      separationFromNegativeIdeal: separationFromNegativeIdeal[i],
      metrics: decisionMatrix[i].reduce((acc, val, j) => {
        acc[criteriaNames[j]] = val;
        return acc;
      }, {}),
    });
  }

  // Sort by TOPSIS score (descending)
  results.sort((a, b) => b.topsisScore - a.topsisScore);

  // Add rank
  results.forEach((result, index) => {
    result.rank = index + 1;
  });

  return results;
}

/**
 * Prepare carrier data for TOPSIS analysis
 * @param {object[]} carriers - Carrier data from carrierData.js
 * @param {number} weight - Weight of package in kg
 * @param {string} zone - Delivery zone
 * @param {function} shippingCostCalculator - Function to calculate shipping cost
 * @returns {object[]} - Prepared alternatives with criteria values
 */
export function prepareCarrierAlternatives(
  carriers,
  weight,
  zone,
  shippingCostCalculator,
) {
  return carriers.map((carrier) => ({
    name: carrier.name,
    cost: shippingCostCalculator(carrier, weight, zone),
    time: carrier.deliveryTime?.[zone] ?? Infinity,
    reliability: carrier.reliability,
    security: carrier.infoSecurity,
  }));
}

/**
 * Get default criteria types for carrier evaluation
 * @returns {string[]} - Array of criteria types
 */
export function getCarrierCriteriaTypes() {
  // Order: cost, time, reliability, security
  // Both cost and time are "cost" type — lower is better
  return ["cost", "cost", "benefit", "benefit"];
}

/**
 * Get criteria names for carrier evaluation
 * @returns {string[]} - Array of criteria names
 */
export function getCarrierCriteriaNames() {
  // Order must match: cost, time, reliability, security
  return ["cost", "time", "reliability", "security"];
}
