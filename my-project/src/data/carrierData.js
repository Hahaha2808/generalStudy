export const CARRIER_DATA = [
  {
    name: "Viettel Post",
    reliability: 0.9968,
    infoSecurity: 9.5,
    pricing: {
      "Same province": { base: 30000, step: 3000, baseWeight: 0.5, stepWeight: 0.5 },
      "Near inter-province": { base: 30000, step: 3000, baseWeight: 0.5, stepWeight: 0.5 },
      "Far inter-province": { base: 32000, step: 5000, baseWeight: 0.5, stepWeight: 0.5 }
    },
    deliveryTime: { "Same province": 2, "Near inter-province": 2, "Far inter-province": 4 }
  },
  {
    name: "SPX",
    reliability: 0.9884,
    infoSecurity: 8.0,
    pricing: {
      "Same province": { base: 11000, step: 4000, baseWeight: 1, stepWeight: 1, midStep: 14000 },
      "Near inter-province": { base: 11000, step: 3000, baseWeight: 1, stepWeight: 1, midStep: 14000 },
      "Far inter-province": { base: 11000, step: 3000, baseWeight: 1, stepWeight: 1, midStep: 14000 }
    },
    deliveryTime: { "Same province": 2, "Near inter-province": 3, "Far inter-province": 4 }
  },
  {
    name: "GHTK",
    reliability: 0.97,
    infoSecurity: 8.5,
    pricing: {
      "Same province": { base: 30000, step: 2500, baseWeight: 3, stepWeight: 0.5 },
      "Near inter-province": { base: 35000, step: 2500, baseWeight: 0.5, stepWeight: 0.5 },
      "Far inter-province": { base: 40000, step: 5000, baseWeight: 0.5, stepWeight: 0.5 }
    },
    deliveryTime: { "Same province": 2, "Near inter-province": 2, "Far inter-province": 5 }
  },
  {
    name: "Vietnam Post",
    reliability: 0.97,
    infoSecurity: 9.0,
    pricing: {
      "Same province": { base: 13500, step: 2800, baseWeight: 1, stepWeight: 1 },
      "Near inter-province": { base: 18000, step: 4000, baseWeight: 1, stepWeight: 1 },
      "Far inter-province": { base: 18500, step: 5000, baseWeight: 1, stepWeight: 1 }
    },
    deliveryTime: { "Same province": 2, "Near inter-province": 4, "Far inter-province": 7 }
  },
  {
    name: "J&T Express",
    reliability: 0.997,
    infoSecurity: 9.0,
    pricing: {
      "Same province": { base: 20000, step: 2500, baseWeight: 2, stepWeight: 0.5 },
      "Near inter-province": { base: 20700, step: 4000, baseWeight: 1, stepWeight: 0.5 },
      "Far inter-province": { base: 28800, step: 7000, baseWeight: 1, stepWeight: 0.5 }
    },
    deliveryTime: { "Same province": 3.5, "Near inter-province": 6.5, "Far inter-province": 7.5 }
  }
];

export const calculateShippingCost = (carrier, weight, zone) => {
  const config = carrier.pricing[zone];
  
  if (carrier.name === "SPX") {
    if (weight <= 1) return config.base;
    if (weight <= 2) return config.midStep;
    const extraWeight = weight - 2;
    return config.midStep + (Math.ceil(extraWeight / config.stepWeight) * config.step);
  }

  if (weight <= config.baseWeight) return config.base;
  const extraWeight = weight - config.baseWeight;
  return config.base + (Math.ceil(extraWeight / config.stepWeight) * config.step);
};