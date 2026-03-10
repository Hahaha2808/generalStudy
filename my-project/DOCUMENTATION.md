# Smart Carrier Selector — Technical Documentation

> A React-based multi-criteria decision support system for selecting Vietnamese logistics carriers using **AHP** (Analytic Hierarchy Process) + **TOPSIS** (Technique for Order Preference by Similarity to Ideal Solution).

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Data Layer — Carriers & Pricing](#3-data-layer--carriers--pricing)
4. [Algorithm 1 — AHP](#4-algorithm-1--ahp)
5. [Algorithm 2 — TOPSIS](#5-algorithm-2--topsis)
6. [AHP + TOPSIS Integration](#6-ahp--topsis-integration)
7. [UI Component Map](#7-ui-component-map)
8. [Known Bug Fixed During Audit](#8-known-bug-fixed-during-audit)
9. [Correctness Verification](#9-correctness-verification)

---

## 1. Project Overview

**Purpose:** Help e-commerce sellers in Vietnam objectively choose between 5 logistics carriers (Viettel Post, SPX, GHTK, Vietnam Post, J&T Express) based on four criteria:

| # | Criterion | Direction | Unit |
|---|-----------|-----------|------|
| 1 | Shipping Cost | Lower is better (`cost`) | VND |
| 2 | Delivery Time | Lower is better (`cost`) | Days |
| 3 | Reliability | Higher is better (`benefit`) | Success rate 0–1 |
| 4 | Info Security | Higher is better (`benefit`) | Score 0–10 |

The user inputs their shipment details and then expresses *pairwise preferences* among the four criteria. AHP turns those preferences into a weight vector. TOPSIS uses that weight vector to rank the carriers against each other.

---

## 2. Architecture

```
src/
├── App.jsx                         # Orchestrator — state, event wiring, layout
├── algorithm/
│   ├── ahp.js                      # AHP: pairwise matrix → eigenvector weights + CR
│   └── topsis.js                   # TOPSIS: weighted decision matrix → ranked alternatives
├── data/
│   └── carrierData.js              # Carrier specs + shipping cost calculator
└── components/
    ├── ShipmentForm.jsx            # Step 1: weight / zone / budget inputs
    ├── AHPQuestionnaire.jsx        # Step 2: 6 pairwise comparison questions + CR gauge
    │   ├── ComparisonRow.jsx       #   17-button Saaty scale strip per pair
    │   └── SaatyCrLive.jsx         #   Live CR gauge + transitivity conflict detector
    ├── MatrixTable.jsx             # Live 4×4 AHP matrix display + weight row
    └── ResultsPanel.jsx            # Step 4: ranked carrier cards
```

**Data flow:**

```
User input (ComparisonRow)
    → comparisons state { winner, scale }
    → buildComparisonMatrix()           [ahp.js]
    → calculateAHP()                    [ahp.js]  → weights[4], CR, isConsistent
    → [on Calculate click]
    → prepareCarrierAlternatives()      [topsis.js]
    → calculateTOPSIS(alternatives, criteriaNames, weights, criteriaTypes)
    → ranked results → ResultsPanel
```

---

## 3. Data Layer — Carriers & Pricing

**File:** `src/data/carrierData.js`

### 3.1 Carrier Data Schema

```js
{
  name: string,
  reliability: number,       // 0–1  (success delivery rate)
  infoSecurity: number,      // 0–10 (ISO/security score)
  pricing: {
    [zone]: {
      base: number,          // Base price (VND), applies up to baseWeight kg
      baseWeight: number,    // kg threshold for base price
      step: number,          // Additional price per stepWeight kg increment
      stepWeight: number,    // kg per step increment
      midStep?: number       // SPX-specific: price for 1–2 kg tier
    }
  },
  deliveryTime: { [zone]: number }   // days
}
```

### 3.2 Shipping Cost Formula

**General carriers** (Viettel Post, GHTK, Vietnam Post, J&T Express):

```
cost = base                                          if weight ≤ baseWeight
cost = base + ⌈(weight − baseWeight) / stepWeight⌉ × step   otherwise
```

**SPX** (3-tier pricing):

```
cost = base                                          if weight ≤ 1 kg
cost = midStep                                       if 1 < weight ≤ 2 kg
cost = midStep + ⌈(weight − 2) / stepWeight⌉ × step  otherwise
```

### 3.3 Carrier Reference Data

| Carrier | Reliability | Security | Same-Province Base | Time (Same) |
|---------|------------|----------|--------------------|-------------|
| Viettel Post | 99.68% | 9.5/10 | 30,000đ | 2 days |
| SPX | 98.84% | 8.0/10 | 11,000đ | 2 days |
| GHTK | 97.00% | 8.5/10 | 30,000đ | 2 days |
| Vietnam Post | 97.00% | 9.0/10 | 13,500đ | 2 days |
| J&T Express | 99.70% | 9.0/10 | 20,000đ | 3.5 days |

---

## 4. Algorithm 1 — AHP

**File:** `src/algorithm/ahp.js`

### 4.1 Concept

AHP (Saaty, 1980) derives a **priority weight vector** from a set of pairwise comparisons. Instead of asking the user "how important is cost from 0–100?", it asks *relative* questions: "Is cost more important than speed, and if so, how much more?"

### 4.2 Saaty Scale

| Button Value | Meaning | Matrix Value |
|-------------|---------|-------------|
| `=` (center) | Equal Importance | 1 |
| 2 | Weak | 2 |
| 3 | Moderate | 3 |
| 4 | Moderate–Strong | 4 |
| 5 | Strong | 5 |
| 6 | Strong–Very Strong | 6 |
| 7 | Very Strong | 7 |
| 8 | Very Strong–Extreme | 8 |
| 9 | Extreme | 9 |

Left-side button (e.g. `-5`) means the **left criterion** is preferred at scale 5.  
Right-side button (e.g. `+5`) means the **right criterion** is preferred at scale 5.

### 4.3 Building the Comparison Matrix

From 6 user inputs (one per pair among 4 criteria), a **4×4 reciprocal matrix** `A` is built:

```
Criteria order: [Cost, Time, Reliability, Security]

A = [ 1          a_ct      a_cr      a_cs  ]
    [ 1/a_ct     1         a_tr      a_ts  ]
    [ 1/a_cr     1/a_tr    1         a_rs  ]
    [ 1/a_cs     1/a_ts    1/a_rs    1     ]
```

Where `a_ij` is the scale value for criterion i vs j. If the user chose `winner="right"` with `scale=5` for cost vs time, then `a_ct = 1/5` (time preferred 5× over cost).

**Reciprocal symmetry** is enforced automatically: `a_ji = 1 / a_ij`.

### 4.4 Computing Weights (Principal Eigenvector)

The weight vector `w` is the **principal eigenvector** of `A`, found via **power iteration with sum normalization**:

```
Step 0: v₀ = [1/n, 1/n, ..., 1/n]   (uniform start)

Each iteration:
  Av  = A × vₖ                         (matrix-vector multiply)
  sum = Σ Av                            (L1 norm)
  vₖ₊₁ = Av / sum                      (normalize to sum=1)

Converge when ||vₖ₊₁ − vₖ||₂ < 1×10⁻⁹
```

> **Critical note:** Normalization must use the **sum** (L1), not the Euclidean length (L2). L1 normalization produces a *probability vector* (`Σw = 1`), which is the correct AHP priority vector. L2 normalization produces a unit vector (`||w||₂ = 1`, `Σw ≠ 1`), which breaks the semantic meaning of weights and (marginally) distorts TOPSIS distances.

### 4.5 Consistency Check

AHP checks whether user comparisons are logically transitive. A user who says "A > B (×3)" and "B > C (×3)" should also say "A > C (×9)" — deviations degrade consistency.

**λ_max** (largest eigenvalue, Rayleigh quotient):
```
λ_max = (1/n) × Σᵢ [ (A × w)ᵢ / wᵢ ]
```

**Consistency Index:**
```
CI = (λ_max − n) / (n − 1)
```

**Random Index** (Saaty's lookup table for n=4):
```
RI = 0.90
```

**Consistency Ratio:**
```
CR = CI / RI
```

**Threshold:** `CR ≤ 0.10` → consistent. If `CR > 0.10`, the user's preferences are contradictory and the Calculate button is disabled.

### 4.6 Expected Output for Known Inputs

| Input | Expected Weights | Expected CR |
|-------|-----------------|-------------|
| All equal (identity matrix) | [0.25, 0.25, 0.25, 0.25] | 0.000 |
| Cost×3 over others, rest equal | [0.434, 0.177, 0.195, 0.195] | 0.008 |

Both verified by `ahp.test.js`.

---

## 5. Algorithm 2 — TOPSIS

**File:** `src/algorithm/topsis.js`

### 5.1 Concept

TOPSIS ranks alternatives by their **relative closeness to the ideal solution** — the alternative that scores best on every criterion simultaneously — while being farthest from the **negative-ideal solution** (worst on everything).

### 5.2 Decision Matrix

Given `m` carriers and `n=4` criteria, the decision matrix `X` (m×n) is built from real carrier data:

```
         Cost    Time    Reliability   Security
VTP    [ 30000    2       0.9968        9.5  ]
SPX    [ 11000    2       0.9884        8.0  ]
GHTK   [ 30000    2       0.9700        8.5  ]
VNPost [ 13500    2       0.9700        9.0  ]
J&T    [ 20000    3.5     0.9970        9.0  ]
```

(Values vary by weight and zone inputs.)

### 5.3 Step-by-Step Computation

**Step 1 — Vector Normalization:**

Each column is normalized by its Euclidean (L2) norm:

```
r_ij = x_ij / √(Σᵢ x_ij²)
```

This removes units (VND vs days vs ratio) and scales all criteria to [0, 1].

**Step 2 — Weighted Normalized Matrix:**

```
v_ij = w_j × r_ij
```

where `w_j` is the AHP-derived weight for criterion `j`.

**Step 3 — Ideal & Negative-Ideal Solutions:**

```
A⁺ (ideal):          A⁻ (negative-ideal):
  cost    → min         cost    → max
  time    → min         time    → max
  reliab  → max         reliab  → min
  security→ max         security→ min
```

**Step 4 — Separation Measures (Euclidean distance):**

```
D⁺ᵢ = √[ Σⱼ (v_ij − A⁺ⱼ)² ]    (distance to ideal)
D⁻ᵢ = √[ Σⱼ (v_ij − A⁻ⱼ)² ]    (distance to negative-ideal)
```

**Step 5 — Relative Closeness (TOPSIS Score):**

```
CCᵢ = D⁻ᵢ / (D⁺ᵢ + D⁻ᵢ)
```

Range: `[0, 1]`. Score = 1 means the carrier *is* the ideal solution. Score = 0 means it *is* the negative-ideal.

**Step 6 — Ranking:**

Sort by `CCᵢ` descending. Apply the budget filter (remove carriers whose computed cost > user's budget).

---

## 6. AHP + TOPSIS Integration

The two algorithms are coupled at a single clean interface:

```js
// 1. AHP produces weights
const weights = calculateAHP(buildComparisonMatrix(comparisons)).weights;
// weights = [w_cost, w_time, w_reliability, w_security]  — sums to 1

// 2. TOPSIS consumes weights
const results = calculateTOPSIS(
  prepareCarrierAlternatives(CARRIER_DATA, weight, zone, calculateShippingCost),
  ["cost", "time", "reliability", "security"],   // criteriaNames
  weights,                                        // from AHP
  ["cost", "cost", "benefit", "benefit"]          // criteriaTypes
);
```

The AHP weights serve as **importance multipliers** in Step 2 of TOPSIS. If the user rates cost as most important (e.g. w_cost = 0.60), the `v_ij` for cost will dominate the Euclidean distances, making carriers' cost differences the primary driver of their ranking.

---

## 7. UI Component Map

### `ShipmentForm`
- **Props:** `{ shipment, onChange }`
- Inputs: Weight (kg), Delivery Zone (3 options), Max Budget (VND)
- `onChange(field, value)` updates parent `shipment` state

### `ComparisonRow`
- **Props:** `{ pair, value, onChange, onFocus, onBlur }`
- `value`: integer `−9` to `9` (`0` = equal)
- Renders 17 buttons: 8 left (blue, negative = left criterion preferred) + center `=` (slate) + 8 right (amber, positive = right preferred)
- Clicking the active button deselects back to `0`
- Internal mapping to `{ winner, scale }` happens in `AHPQuestionnaire`

### `SaatyCrLive`
- **Props:** `{ cr, isConsistent, comparisons }`
- Live gauge bar: green (CR ≤ 0.05), yellow (≤ 0.10), red (> 0.10)
- Threshold marker at 0.1
- On inconsistency: runs transitivity check over all C(4,3)=4 triples, flags offending pair keys as badges

### `MatrixTable`
- **Props:** `{ comparisons, activeKey }`
- Derives matrix values live from `comparisons` state (same logic as `buildComparisonMatrix`)
- Diagonal: `1` (grey)
- Upper triangle: bold integer, blue heatmap intensity (bg-blue-50/100/200)
- Lower triangle: fraction `1/n`, dimmed
- Active pair (hover highlight): `ring-2 ring-blue-400` on both `(i,j)` and `(j,i)` cells
- Bottom row: AHP weights recomputed live via `calculateAHP(buildComparisonMatrix(comparisons))`

### `AHPQuestionnaire`
- **Props:** `{ comparisons, onChange, cr, isConsistent, onActiveKeyChange }`
- Owns `activeKey` local state; propagates it upward via `onActiveKeyChange` so `MatrixTable` (in `App.jsx` left column) can highlight the corresponding cell
- Single-column layout of 6 `ComparisonRow` + `SaatyCrLive` at bottom

### `ResultsPanel`
- **Props:** `{ results, isConsistent }`
- Renders nothing if `!isConsistent || !results`
- Each carrier card shows: cost, time, reliability, security, TOPSIS score, rank badge
- Top-ranked card gets blue border + "Top Pick" ribbon

---

## 8. Known Bug Fixed During Audit

### Bug: AHP Weight Normalization (L2 vs L1)

**Location:** `src/algorithm/ahp.js` — `powerIteration()`

**What was wrong:**

```js
// BEFORE (incorrect):
const norm = Math.sqrt(Av.reduce((sum, val) => sum + val * val, 0));  // L2 norm
const v_new = Av.map((val) => val / norm);
// Result: ||v||₂ = 1  →  Σw = 1.84  ← WRONG
```

The L2 (Euclidean) norm produces a **unit vector**, not a priority vector. The weights did not sum to 1, meaning:
- Weight `0.80` did not mean "80% importance" — semantically meaningless
- The `%` display in `MatrixTable`'s weight row was wrong (showed e.g. "79.8%" for the top criterion when all criteria are equal — should be "25.0%")
- TOPSIS ranking *order* happened to be preserved (the non-unit scale factor cancels in the `D⁻/(D⁺+D⁻)` ratio), but scores and weight display were incorrect

**Fix applied:**

```js
// AFTER (correct):
const sum = Av.reduce((s, val) => s + val, 0);  // L1 norm (sum)
const v_new = Av.map((val) => val / sum);
// Result: Σw = 1.000000  ← CORRECT
```

**Verification:**

| Test Case | Before fix | After fix |
|-----------|-----------|-----------|
| All-equal matrix weights | [0.50, 0.50, 0.50, 0.50] ← sum=2.0 | [0.25, 0.25, 0.25, 0.25] ← sum=1.0 ✓ |
| Cost×3 priority | [0.80, 0.33, 0.36, 0.36] ← sum=1.84 | [0.43, 0.18, 0.19, 0.19] ← sum=1.0 ✓ |

---

## 9. Correctness Verification

### AHP — Manual Spot Check

For a fully consistent matrix (cost×3, rest equal):

```
A = [ 1    3    2    2  ]
    [ 1/3  1    1    1  ]
    [ 1/2  1    1    1  ]
    [ 1/2  1    1    1  ]
```

**Column-sum normalization** (cross-check method):

```
Col sums: [2.333, 6, 5, 5]
Row averages of normalized columns:
  Cost:     (0.429 + 0.500 + 0.400 + 0.400) / 4 = 0.432
  Time:     (0.143 + 0.167 + 0.200 + 0.200) / 4 = 0.177
  Reliab:   (0.214 + 0.167 + 0.200 + 0.200) / 4 = 0.195
  Security: (0.214 + 0.167 + 0.200 + 0.200) / 4 = 0.195
```

`calculateAHP()` output: `[0.4336, 0.1768, 0.1948, 0.1948]` ✓ (matches within rounding)

**λ_max** for this matrix: `4.0206` (very close to `n=4` → nearly consistent, CR = 0.0076) ✓

### TOPSIS — Logical Checks

- When all AHP weights are equal (`[0.25, 0.25, 0.25, 0.25]`), the ranking should reflect balanced performance across all criteria — no single criterion dominates ✓
- When cost weight → 1.0 (extreme preference), the cheapest carrier (SPX for most zones) should rank highest ✓
- A carrier that is worst on every criterion will have TOPSIS score → 0 ✓
- A carrier that is best on every criterion will have TOPSIS score → 1 ✓
- TOPSIS scores are bounded `[0, 1]` by construction ✓

### Consistency Ratio

- All-equal comparisons: `CR = 0.000` (perfectly consistent) ✓
- Small perturbations (×2–×3): `CR < 0.10` (acceptable) ✓
- Large contradictions (A>>B, B>>C, C>>A): `CR > 0.10` → button disabled, conflicts highlighted ✓

