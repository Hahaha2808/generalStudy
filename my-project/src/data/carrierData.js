export const CARRIER_DATA = [
  {
    name: "Viettel Post",
    reliability: 0.9968,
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
    pricing: {
      // GHTK đặc biệt: Nội tỉnh 0-3kg giá 30k
      "Same province": { base: 30000, step: 2500, baseWeight: 3, stepWeight: 0.5 },
      "Near inter-province": { base: 35000, step: 2500, baseWeight: 0.5, stepWeight: 0.5 },
      "Far inter-province": { base: 40000, step: 5000, baseWeight: 0.5, stepWeight: 0.5 }
    },
    deliveryTime: { "Same province": 2, "Near inter-province": 2, "Far inter-province": 5 }
  },
  {
    name: "Vietnam Post",
    reliability: 0.97,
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
    pricing: {
      // J&T đặc biệt: Nội tỉnh 0-2kg giá 20k
      "Same province": { base: 20000, step: 2500, baseWeight: 2, stepWeight: 0.5 },
      "Near inter-province": { base: 20700, step: 4000, baseWeight: 1, stepWeight: 0.5 },
      "Far inter-province": { base: 28800, step: 7000, baseWeight: 1, stepWeight: 0.5 }
    },
    // Quy đổi giờ sang ngày (ví dụ 180h / 24 ~ 7.5 ngày)
    deliveryTime: { "Same province": 3.5, "Near inter-province": 6.5, "Far inter-province": 7.5 }
  }
];

export const calculateShippingCost = (carrier, weight, zone) => {
  const config = carrier.pricing[zone];
  
  // 1. Xử lý riêng cho SPX vì có nấc trung gian (1-2kg)
  if (carrier.name === "SPX") {
    if (weight <= 1) return config.base; // 0-1kg: 11k
    if (weight <= 2) return config.midStep; // 1-2kg: 14k
    
    // Trên 2kg: Lấy giá nấc 2kg làm gốc + phí cộng thêm mỗi 1kg
    const extraWeight = weight - 2; 
    const steps = Math.ceil(extraWeight / config.stepWeight);
    return config.midStep + (steps * config.step);
  }

  // 2. Xử lý cho các ĐVVC còn lại (Viettel, GHTK, VNPost, J&T)
  if (weight <= config.baseWeight) {
    return config.base;
  }

  // Tính phần cân nặng dư ra so với mức cơ bản
  const extraWeight = weight - config.baseWeight;
  // Làm tròn lên (ví dụ: dư 0.1kg vẫn tính là 1 nấc tiếp theo)
  const steps = Math.ceil(extraWeight / config.stepWeight);
  
  return config.base + (steps * config.step);
};