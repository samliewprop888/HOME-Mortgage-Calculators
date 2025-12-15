import React, { useState } from 'react';
import { MortgageParams } from '../types';

interface Props {
  params: MortgageParams;
  onChange: (newParams: MortgageParams) => void;
}

const CalculatorForm: React.FC<Props> = ({ params, onChange }) => {
  const [showExtra, setShowExtra] = useState(false);

  // Handler for generic numeric inputs
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Strip commas if present (for formatted text inputs)
    const rawValue = value.replace(/,/g, '');
    
    let numValue = parseFloat(rawValue);
    if (isNaN(numValue)) numValue = 0;

    const newParams = { ...params, [name]: numValue };

    // Auto-calculate linked fields
    if (name === 'homeValue' || name === 'downPaymentPercent') {
      const hv = name === 'homeValue' ? numValue : params.homeValue;
      const dpPct = name === 'downPaymentPercent' ? numValue : params.downPaymentPercent;
      const dpAmt = (hv * dpPct) / 100;
      newParams.downPayment = parseFloat(dpAmt.toFixed(2));
      newParams.downPaymentPercent = dpPct;
      newParams.loanAmount = hv - dpAmt;
    } else if (name === 'downPayment') {
      const hv = params.homeValue;
      const dpAmt = numValue;
      const dpPct = hv > 0 ? (dpAmt / hv) * 100 : 0;
      newParams.downPaymentPercent = parseFloat(dpPct.toFixed(2));
      newParams.loanAmount = hv - dpAmt;
    } else if (name === 'loanAmount') {
        // If user manually changes loan amount, adjust down payment implied
        const la = numValue;
        const hv = params.homeValue;
        const dpAmt = hv - la;
        newParams.downPayment = dpAmt > 0 ? dpAmt : 0;
        newParams.downPaymentPercent = hv > 0 ? (newParams.downPayment / hv) * 100 : 0;
    }

    onChange(newParams);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange({ ...params, startDate: e.target.value });
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
        Loan Details
      </h2>
      
      <div className="space-y-4">
        {/* Home Value */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Home Value ($)</label>
          <input
            type="text"
            name="homeValue"
            value={params.homeValue.toLocaleString()}
            onChange={handleChange}
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
          />
        </div>

        {/* Down Payment Group */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Down Payment ($)</label>
            <input
              type="text"
              name="downPayment"
              value={params.downPayment.toLocaleString()}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Down Payment (%)</label>
            <input
              type="number"
              name="downPaymentPercent"
              value={params.downPaymentPercent}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
            />
          </div>
        </div>

        {/* Loan Amount */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Loan Amount ($)</label>
          <input
            type="text"
            name="loanAmount"
            value={params.loanAmount.toLocaleString()}
            onChange={handleChange}
            className="w-full p-2 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
          />
        </div>

        {/* Interest Rate & Term */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Interest Rate (%)</label>
            <input
              type="number"
              step="0.01"
              name="interestRate"
              value={params.interestRate}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loan Term (Years)</label>
            <select
              name="loanTermYears"
              value={params.loanTermYears}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none transition bg-white"
            >
              <option value={10}>10 Years</option>
              <option value={15}>15 Years</option>
              <option value={20}>20 Years</option>
              <option value={30}>30 Years</option>
            </select>
          </div>
        </div>
        
        {/* Start Date */}
        <div>
           <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
           <input 
             type="date"
             value={params.startDate}
             onChange={handleDateChange}
             className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
           />
        </div>

        {/* Taxes & Fees Section */}
        <div className="pt-4 border-t border-gray-100">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Taxes & Fees</h3>
            
            <div className="grid grid-cols-2 gap-4 mb-3">
                <div>
                    <label className="block text-xs text-gray-600 mb-1">Property Tax ($/Year)</label>
                    <input
                        type="number"
                        name="propertyTax"
                        value={params.propertyTax}
                        onChange={handleChange}
                        className="w-full p-2 text-sm border border-gray-300 rounded-lg"
                    />
                </div>
                <div>
                    <label className="block text-xs text-gray-600 mb-1">Home Insurance ($/Year)</label>
                    <input
                        type="number"
                        name="homeInsurance"
                        value={params.homeInsurance}
                        onChange={handleChange}
                        className="w-full p-2 text-sm border border-gray-300 rounded-lg"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-xs text-gray-600 mb-1">PMI ($/Month)</label>
                    <input
                        type="number"
                        name="pmi"
                        value={params.pmi}
                        onChange={handleChange}
                        className="w-full p-2 text-sm border border-gray-300 rounded-lg"
                    />
                </div>
                <div>
                    <label className="block text-xs text-gray-600 mb-1">HOA Fees ($/Month)</label>
                    <input
                        type="number"
                        name="hoaFees"
                        value={params.hoaFees}
                        onChange={handleChange}
                        className="w-full p-2 text-sm border border-gray-300 rounded-lg"
                    />
                </div>
            </div>
        </div>

        {/* Extra Payments Section */}
        <div className="pt-4 border-t border-gray-100">
            <div 
              className="flex justify-between items-center cursor-pointer mb-3"
              onClick={() => setShowExtra(!showExtra)}
            >
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Extra Payments</h3>
                <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    className={`h-4 w-4 text-gray-500 transform transition-transform ${showExtra ? 'rotate-180' : ''}`} 
                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </div>
            
            {showExtra && (
                <div className="space-y-3 bg-gray-50 p-3 rounded-lg animate-fade-in">
                    <div>
                        <label className="block text-xs text-gray-600 mb-1">Monthly Extra ($)</label>
                        <input
                            type="text"
                            name="extraMonthly"
                            value={params.extraMonthly.toLocaleString()}
                            onChange={handleChange}
                            className="w-full p-2 text-sm border border-gray-300 rounded-lg"
                            placeholder="0"
                        />
                        <p className="text-[10px] text-gray-400 mt-1">Simulate bi-weekly by adding approx. 1/12 of monthly payment here.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs text-gray-600 mb-1">Yearly Extra ($)</label>
                            <input
                                type="text"
                                name="extraYearly"
                                value={params.extraYearly.toLocaleString()}
                                onChange={handleChange}
                                className="w-full p-2 text-sm border border-gray-300 rounded-lg"
                                placeholder="0"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-600 mb-1">One-time (Start)</label>
                            <input
                                type="text"
                                name="extraLumpSum"
                                value={params.extraLumpSum.toLocaleString()}
                                onChange={handleChange}
                                className="w-full p-2 text-sm border border-gray-300 rounded-lg"
                                placeholder="0"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default CalculatorForm;
