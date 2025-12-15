import React from 'react';
import { MortgageParams, CalculationResult, SavedScenario } from '../types';
import { formatCurrency } from '../utils/calculations';

interface Props {
  currentParams: MortgageParams;
  currentResults: CalculationResult;
  savedScenarios: SavedScenario[];
  onLoad: (scenario: SavedScenario) => void;
  onDelete: (id: string) => void;
}

const ScenarioComparison: React.FC<Props> = ({ 
  currentParams, 
  currentResults, 
  savedScenarios, 
  onLoad, 
  onDelete 
}) => {
  if (savedScenarios.length === 0) return null;

  // Combine current (live) scenario with saved ones for comparison
  const allScenarios = [
    {
      id: 'current',
      name: 'Current Scenario',
      params: currentParams,
      results: currentResults,
      isCurrent: true
    },
    ...savedScenarios.map(s => ({ ...s, isCurrent: false }))
  ];

  // Helper to find the best value (lowest) for highlighting results
  const getMinValueId = (key: keyof CalculationResult) => {
    let minVal = Infinity;
    let minId = '';
    allScenarios.forEach(s => {
      // @ts-ignore
      const val = s.results[key] as number;
      if (val < minVal) {
        minVal = val;
        minId = s.id;
      }
    });
    return minId;
  };

  // Helper to find the best value (highest) for highlighting results (like savings)
  const getMaxValueId = (key: keyof CalculationResult) => {
    let maxVal = -Infinity;
    let maxId = '';
    allScenarios.forEach(s => {
      // @ts-ignore
      const val = s.results[key] as number;
      if (val > maxVal) {
        maxVal = val;
        maxId = s.id;
      }
    });
    return maxId;
  };

  // Helper to find the best value (lowest) for highlighting params
  const getMinParamId = (key: keyof MortgageParams) => {
    let minVal = Infinity;
    let minId = '';
    allScenarios.forEach(s => {
      // @ts-ignore
      const val = s.params[key] as number;
      if (val < minVal) {
        minVal = val;
        minId = s.id;
      }
    });
    return minId;
  };

  const bestMonthlyPaymentId = getMinValueId('totalMonthlyPayment');
  const bestTotalInterestId = getMinValueId('totalInterest');
  const bestTotalPaymentId = getMinValueId('totalPayment');
  const bestInterestRateId = getMinParamId('interestRate');
  const bestInterestSavedId = getMaxValueId('interestSaved');
  const bestMonthsSavedId = getMaxValueId('monthsSaved');

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mt-8">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <div>
           <h3 className="text-lg font-bold text-gray-800">Scenario Comparison</h3>
           <p className="text-sm text-gray-500">Compare your saved loan options side-by-side.</p>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 font-medium text-gray-500 w-48 sticky left-0 bg-gray-50 z-10">Metric</th>
              {allScenarios.map((s, idx) => (
                <th key={s.id || idx} className={`px-6 py-4 font-semibold text-gray-800 min-w-[200px] ${s.isCurrent ? 'bg-indigo-50/50 border-b-2 border-indigo-500' : ''}`}>
                  <div className="flex flex-col gap-1">
                    <span className="text-base">{s.name}</span>
                    {s.isCurrent ? (
                      <span className="text-xs text-indigo-600 font-medium uppercase tracking-wide">Live</span>
                    ) : (
                      <div className="flex gap-2 mt-2">
                         <button 
                           type="button"
                           onClick={(e) => {
                               e.preventDefault();
                               e.stopPropagation();
                               onLoad(s as unknown as SavedScenario);
                           }}
                           className="text-xs font-medium text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50 px-2 py-1 rounded transition-colors"
                         >
                           Load
                         </button>
                         <button 
                           type="button"
                           onClick={(e) => {
                               e.preventDefault();
                               e.stopPropagation();
                               if (s.id) {
                                  onDelete(s.id);
                               } else {
                                  console.error("No ID found for scenario");
                               }
                           }}
                           className="text-xs font-medium text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded transition-colors"
                         >
                           Delete
                         </button>
                      </div>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {/* Input Comparison Rows */}
            <tr className="bg-gray-50/30">
              <td className="px-6 py-3 font-medium text-gray-500 sticky left-0 bg-white/95 backdrop-blur-sm z-10">Loan Amount</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className="px-6 py-3 text-gray-700">{formatCurrency(s.params.loanAmount)}</td>
              ))}
            </tr>
            <tr>
              <td className="px-6 py-3 font-medium text-gray-500 sticky left-0 bg-white z-10">Interest Rate</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className={`px-6 py-3 ${s.id === bestInterestRateId ? 'text-green-600 font-bold' : 'text-gray-700'}`}>
                  {s.params.interestRate}%
                  {s.id === bestInterestRateId && <span className="block text-[10px] font-normal text-green-600">Lowest</span>}
                </td>
              ))}
            </tr>
            <tr className="bg-gray-50/30">
              <td className="px-6 py-3 font-medium text-gray-500 sticky left-0 bg-white/95 backdrop-blur-sm z-10">Term</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className="px-6 py-3 text-gray-700">{s.params.loanTermYears} Years</td>
              ))}
            </tr>
            
            {/* Divider */}
            <tr className="bg-gray-100">
               <td colSpan={allScenarios.length + 1} className="px-6 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Results</td>
            </tr>

            {/* Results Comparison Rows */}
            <tr>
              <td className="px-6 py-4 font-medium text-gray-700 sticky left-0 bg-white z-10">Monthly Payment</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className={`px-6 py-4 font-bold ${s.id === bestMonthlyPaymentId ? 'text-green-600' : 'text-gray-800'}`}>
                  {formatCurrency(s.results.totalMonthlyPayment)}
                  {s.id === bestMonthlyPaymentId && <span className="block text-[10px] font-normal text-green-600">Lowest</span>}
                </td>
              ))}
            </tr>
            <tr className="bg-gray-50/30">
              <td className="px-6 py-4 font-medium text-gray-700 sticky left-0 bg-white/95 backdrop-blur-sm z-10">Total Interest</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className={`px-6 py-4 font-bold ${s.id === bestTotalInterestId ? 'text-green-600' : 'text-gray-800'}`}>
                  {formatCurrency(s.results.totalInterest)}
                  {s.id === bestTotalInterestId && <span className="block text-[10px] font-normal text-green-600">Lowest</span>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-6 py-4 font-medium text-gray-700 sticky left-0 bg-white z-10">Interest Saved</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className={`px-6 py-4 font-bold ${s.id === bestInterestSavedId && s.results.interestSaved > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {formatCurrency(s.results.interestSaved)}
                  {s.id === bestInterestSavedId && s.results.interestSaved > 0 && <span className="block text-[10px] font-normal text-emerald-600">Highest</span>}
                </td>
              ))}
            </tr>
            <tr className="bg-gray-50/30">
              <td className="px-6 py-4 font-medium text-gray-700 sticky left-0 bg-white/95 backdrop-blur-sm z-10">Time Saved</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className={`px-6 py-4 font-bold ${s.id === bestMonthsSavedId && s.results.monthsSaved > 0 ? 'text-emerald-600' : 'text-gray-700'}`}>
                  {s.results.monthsSaved} months
                  {s.id === bestMonthsSavedId && s.results.monthsSaved > 0 && <span className="block text-[10px] font-normal text-emerald-600">Fastest</span>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-6 py-4 font-medium text-gray-700 sticky left-0 bg-white z-10">Total Cost (P+I+Fees)</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className={`px-6 py-4 font-bold ${s.id === bestTotalPaymentId ? 'text-green-600' : 'text-gray-800'}`}>
                  {formatCurrency(s.results.totalPayment)}
                </td>
              ))}
            </tr>
            <tr className="bg-gray-50/30">
              <td className="px-6 py-4 font-medium text-gray-700 sticky left-0 bg-white/95 backdrop-blur-sm z-10">Payoff Date</td>
              {allScenarios.map((s, idx) => (
                <td key={s.id || idx} className="px-6 py-4 text-gray-700">
                  {s.results.payoffDate}
                  {s.results.yearsSaved > 0 && (
                     <span className="block text-xs text-green-600">-{s.results.yearsSaved} yrs faster</span>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ScenarioComparison;