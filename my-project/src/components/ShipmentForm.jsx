import React from "react";
import { Truck } from "lucide-react";

const ShipmentForm = ({ shipment, onChange }) => {
  return (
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
            onChange={(e) => onChange("weight", e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Delivery Zone
          </label>
          <select
            className="w-full bg-slate-50 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500 outline-none border"
            value={shipment.zone}
            onChange={(e) => onChange("zone", e.target.value)}
          >
            <option value="Same province">Same Province</option>
            <option value="Near inter-province">Near Inter-province</option>
            <option value="Far inter-province">Far Inter-province</option>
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
            onChange={(e) => onChange("budget", e.target.value)}
          />
        </div>
      </div>
    </section>
  );
};

export default ShipmentForm;

