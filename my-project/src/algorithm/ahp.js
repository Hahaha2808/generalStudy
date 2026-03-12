/**
 * Analytic Hierarchy Process (AHP) Implementation
 * Computes weights using the principal eigenvector method
 */

/**
 * Maximum acceptable Consistency Ratio (CR)
 * CR values below this threshold indicate acceptable consistency
 */
const MAX_ACCEPTABLE_CR = 0.1;

/**
 * Power iteration method to find the principal eigenvector
 * @param {number[][]} matrix - The comparison matrix
 * @param {number} maxIterations - Maximum iterations for convergence
 * @param {number} tolerance - Convergence tolerance
 * @returns {number[]} - The principal eigenvector (normalized)
 */
function powerIteration(matrix, maxIterations = 100, tolerance = 1e-9) {
  const n = matrix.length;
  let v = new Array(n).fill(1 / n); // Initial vector (already sums to 1)

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    // Multiply matrix by vector: Av
    const Av = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        Av[i] += matrix[i][j] * v[j];
      }
    }

    // Normalize by SUM (not L2 norm) — AHP requires a priority vector that sums to 1
    const sum = Av.reduce((s, val) => s + val, 0);
    const v_new = Av.map((val) => val / sum);

    // Check for convergence
    const diff = Math.sqrt(
      v_new.reduce((s, val, i) => s + Math.pow(val - v[i], 2), 0),
    );

    if (diff < tolerance) {
      return v_new;
    }

    v = v_new;
  }

  console.warn("AHP power iteration did not converge within", maxIterations, "iterations — returning best estimate.");
  return v;
}

/**
 * Calculate the largest eigenvalue (lambda_max) using the Rayleigh quotient
 * @param {number[][]} matrix - The comparison matrix
 * @param {number[]} eigenvector - The principal eigenvector
 * @returns {number} - The largest eigenvalue
 */
function calculateLambdaMax(matrix, eigenvector) {
  const n = matrix.length;
  let lambdaSum = 0;

  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    for (let j = 0; j < n; j++) {
      rowSum += matrix[i][j] * eigenvector[j];
    }
    lambdaSum += rowSum / eigenvector[i];
  }

  return lambdaSum / n;
}

/**
 * Calculate the Consistency Index (CI)
 * CI = (lambda_max - n) / (n - 1)
 * @param {number} lambdaMax - The largest eigenvalue
 * @param {number} n - The size of the matrix
 * @returns {number} - The consistency index
 */
function calculateCI(lambdaMax, n) {
  return (lambdaMax - n) / (n - 1);
}

/**
 * Get the Random Index (RI) for consistency ratio calculation
 * RI values from Saaty's table
 * @param {number} n - The size of the matrix
 * @returns {number} - The random index
 */
function getRandomIndex(n) {
  const riTable = {
    1: 0.0,
    2: 0.0,
    3: 0.52,
    4: 0.89,
    5: 1.11,
    6: 1.25,
    7: 1.35,
    8: 1.40,
    9: 1.45,
    10: 1.49,
  };
  return riTable[n] || 1.49;
}

/**
 * Calculate the Consistency Ratio (CR)
 * CR = CI / RI
 * Acceptable CR should be <= MAX_ACCEPTABLE_CR (10%)
 * @param {number} CI - The consistency index
 * @param {number} n - The size of the matrix
 * @returns {number} - The consistency ratio
 */
function calculateCR(CI, n) {
  const RI = getRandomIndex(n);
  return RI === 0 ? 0 : CI / RI;
}

/**
 * Main AHP function to calculate weights and consistency
 * @param {number[][]} comparisonMatrix - The pairwise comparison matrix
 * @returns {object} - Object containing weights and consistency ratio
 *   {
 *     weights: number[],
 *     lambdaMax: number,
 *     CI: number,
 *     CR: number,
 *     isConsistent: boolean
 *   }
 */
export function calculateAHP(comparisonMatrix) {
  const n = comparisonMatrix.length;

  // Step 1: Calculate the principal eigenvector using power iteration
  const weights = powerIteration(comparisonMatrix);

  // Step 2: Calculate lambda_max using Rayleigh quotient
  const lambdaMax = calculateLambdaMax(comparisonMatrix, weights);

  // Step 3: Calculate Consistency Index
  const CI = calculateCI(lambdaMax, n);

  // Step 4: Calculate Consistency Ratio
  const CR = calculateCR(CI, n);

  // Check if CR is within acceptable threshold
  const isConsistent = CR <= MAX_ACCEPTABLE_CR;

  return {
    weights,
    lambdaMax,
    CI,
    CR,
    isConsistent,
  };
}

/**
 * Build the pairwise comparison matrix from comparison inputs
 * @param {object} comparisons - Object containing comparison pairs
 *   Example: {
 *     cost_time: { winner: "left"|"right"|"equal", scale: number },
 *     cost_rel: { winner, scale },
 *     cost_sec: { winner, scale },
 *     time_rel: { winner, scale },
 *     time_sec: { winner, scale },
 *     rel_sec: { winner, scale }
 *   }
 * @returns {number[][]} - The 4x4 comparison matrix
 */
export function buildComparisonMatrix(comparisons) {
  const getVal = (pair) => {
    if (pair.winner === "equal") return 1;
    if (pair.winner === "left") return pair.scale;
    if (pair.winner === "right") return pair.scale > 0 ? 1 / pair.scale : 1;
    return 1;
  };

  // Extract comparison values
  const cost_time = getVal(comparisons.cost_time);
  const cost_rel = getVal(comparisons.cost_rel);
  const cost_sec = getVal(comparisons.cost_sec);
  const time_rel = getVal(comparisons.time_rel);
  const time_sec = getVal(comparisons.time_sec);
  const rel_sec = getVal(comparisons.rel_sec);

  // Build the 4x4 matrix (criteria: cost, time, reliability, security)
  const matrix = [
    [1, cost_time, cost_rel, cost_sec],
    [1 / cost_time, 1, time_rel, time_sec],
    [1 / cost_rel, 1 / time_rel, 1, rel_sec],
    [1 / cost_sec, 1 / time_sec, 1 / rel_sec, 1],
  ];

  return matrix;
}

/**
 * Validate if a comparison matrix is valid
 * @param {number[][]} matrix - The comparison matrix
 * @returns {boolean} - True if valid
 */
export function isValidMatrix(matrix) {
  const n = matrix.length;

  // Check symmetry property: a_ij = 1 / a_ji
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (Math.abs(matrix[i][j] * matrix[j][i] - 1) > 1e-9) {
        return false;
      }
    }
  }

  // Check diagonal is all 1s
  for (let i = 0; i < n; i++) {
    if (Math.abs(matrix[i][i] - 1) > 1e-9) {
      return false;
    }
  }

  return true;
}