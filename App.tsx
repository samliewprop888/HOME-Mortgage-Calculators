import React, { useState, useMemo, useRef, useEffect } from 'react';
import CalculatorForm from './components/CalculatorForm';
import Visualizations from './components/Visualizations';
import AIAdvisor from './components/AIAdvisor';
import ScenarioComparison from './components/ScenarioComparison';
import { MortgageParams, SavedScenario } from './types';
import { calculateMortgage, formatCurrency } from './utils/calculations';
import { exportSummaryToPDF, exportScheduleToCSV, exportScheduleToPDF } from './utils/exportUtils';

// Default initial state
const INITIAL_PARAMS: MortgageParams = {
  homeValue: 300000,
  downPayment: 60000,
  downPaymentPercent: 20,
  loanAmount: 240000,
  interestRate: 6.5,
  loanTermYears: 30,
  startDate: new Date().toISOString().split('T')[0],
  propertyTax: 2400, // $2400/yr -> $200/mo
  pmi: 0,
  homeInsurance: 1200, // $1200/yr -> $100/mo
  hoaFees: 0,
  extraMonthly: 0,
  extraYearly: 0,
  extraLumpSum: 0,
};

const App: React.FC = () => {
  const [params, setParams] = useState<MortgageParams>(INITIAL_PARAMS);
  const results = useMemo(() => calculateMortgage(params), [params]);
  const [showAmortization, setShowAmortization] = useState(false);
  
  // UI State
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [scenarioName, setScenarioName] = useState('');
  const [toast, setToast] = useState<{message: string, type: 'success' | 'info'} | null>(null);

  // Export Dropdown State
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);

  // Saved Scenarios State - Initialize from LocalStorage
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('mortgageScenarios');
        if (saved) {
            const parsed = JSON.parse(saved);
            // Robustness: Ensure every scenario has a unique ID on initial load
            return Array.isArray(parsed) ? parsed.map((s: any, i: number) => ({
                ...s,
                id: s.id || `restored_${Date.now()}_${i}`
            })) : [];
        }
      } catch (error) {
        console.error("Failed to parse saved scenarios from localStorage", error);
        return [];
      }
    }
    return [];
  });

  // Self-healing effect: If state contains scenarios without IDs (due to hot-reload or legacy data), fix them immediately.
  useEffect(() => {
    if (savedScenarios.some(s => !s.id)) {
        console.log("Fixing missing IDs in scenarios...");
        setSavedScenarios(prev => prev.map((s, i) => ({
            ...s,
            id: s.id || `fixed_${Date.now()}_${i}`
        })));
    }
  }, [savedScenarios]);

  // Persist saved scenarios to LocalStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('mortgageScenarios', JSON.stringify(savedScenarios));
    } catch (error) {
      console.error("Failed to save scenarios to localStorage", error);
    }
  }, [savedScenarios]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target as Node)) {
        setExportDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const showToastMessage = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleExportSummary = () => {
    exportSummaryToPDF('summary-report-container');
  };

  const handleOpenSaveModal = () => {
    setScenarioName(''); // Reset name field
    setShowSaveModal(true);
  };

  const handleConfirmSave = () => {
    if (!scenarioName.trim()) {
        alert("Please enter a name for your scenario.");
        return;
    }

    const newScenario: SavedScenario = {
      id: Date.now().toString(),
      name: scenarioName,
      params: { ...params }, // Deep copy params
      results: { ...results }, // Store snapshot of results
      createdAt: Date.now()
    };

    setSavedScenarios(prev => [...prev, newScenario]);
    setShowSaveModal(false);
    showToastMessage("Scenario saved successfully!");

    // Scroll to comparison section after a short delay to ensure rendering
    setTimeout(() => {
        const comparisonSection = document.getElementById('scenario-comparison-section');
        if (comparisonSection) {
            comparisonSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, 100);
  };

  const handleDeleteScenario = (id: string) => {
    // Check validity of ID to prevent silent failures
    if (!id) {
        console.error("Attempted to delete scenario with missing ID");
        return;
    }
    
    // Find name for better UX
    const scenario = savedScenarios.find(s => s.id === id);
    const confirmMessage = scenario 
        ? `Are you sure you want to delete the scenario "${scenario.name}"?`
        : "Are you sure you want to delete this scenario?";

    if (window.confirm(confirmMessage)) {
        setSavedScenarios(prev => prev.filter(s => s.id !== id));
        showToastMessage("Scenario deleted.", "info");
    }
  };

  const handleLoadScenario = (scenario: SavedScenario) => {
    setParams(scenario.params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToastMessage(`Loaded scenario: ${scenario.name}`, "info");
  };

  const handleRefresh = () => {
    // We strictly reset the React state to defaults.
    // We do NOT use window.location.reload() because modern browsers often restore
    // form inputs from cache after a reload, which defeats the purpose of a "Reset".
    setParams({
        ...INITIAL_PARAMS,
        startDate: new Date().toISOString().split('T')[0]
    });
    
    // Also reset UI states
    setShowAmortization(false);
    setScenarioName('');
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    showToastMessage("Calculator reset to defaults", "info");
  };

  return (
    <div className="min-h-screen pb-12 relative">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium animate-fade-in ${toast.type === 'success' ? 'bg-green-600' : 'bg-indigo-600'}`}>
            <div className="flex items-center gap-2">
                {toast.type === 'success' ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                )}
                {toast.message}
            </div>
        </div>
      )}

      {/* Save Scenario Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all scale-100">
                <div className="bg-indigo-700 px-6 py-4">
                    <h3 className="text-lg font-bold text-white">Save Scenario</h3>
                </div>
                <div className="p-6">
                    <p className="text-gray-600 mb-4 text-sm">Give this mortgage scenario a name to compare it later.</p>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Scenario Name</label>
                    <input 
                        type="text" 
                        autoFocus
                        placeholder="e.g., 15-Year Aggressive, Dream Home"
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none mb-6"
                        value={scenarioName}
                        onChange={(e) => setScenarioName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleConfirmSave()}
                    />
                    <div className="flex justify-end gap-3">
                        <button 
                            type="button"
                            onClick={() => setShowSaveModal(false)}
                            className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg transition"
                        >
                            Cancel
                        </button>
                        <button 
                            type="button"
                            onClick={handleConfirmSave}
                            className="px-4 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg transition shadow-sm"
                        >
                            Save Scenario
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-indigo-700 text-white py-6 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="bg-white p-1.5 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
             </div>
             <h1 className="text-2xl font-bold tracking-tight">Mortgage Calculator by Sam Liew</h1>
          </div>
          <span className="text-indigo-200 text-sm hidden sm:block">Plan your future home wisely</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div id="summary-report-container" className="flex flex-col lg:flex-row gap-8">
          
          {/* Left Column: Input Form */}
          <div className="w-full lg:w-1/3 space-y-3">
            <div className="flex justify-end">
                <button 
                    type="button"
                    onClick={handleRefresh}
                    className="text-xs font-medium text-gray-500 hover:text-indigo-600 transition-colors flex items-center gap-1 cursor-pointer"
                    title="Reset all values to default"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh
                </button>
            </div>
            <CalculatorForm params={params} onChange={setParams} />
          </div>

          {/* Right Column: Results & Visuals */}
          <div className="w-full lg:w-2/3 space-y-6">
            
            {/* Wrap the exportable content in a div with ID */}
            <div className="space-y-6">
                
                {/* Header for Summary Section with Export Button */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <h2 className="text-xl font-bold text-gray-800">Summary Report</h2>
                    <div className="flex gap-2">
                         <button 
                            type="button"
                            onClick={handleOpenSaveModal}
                            className="export-ignore flex items-center gap-2 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-lg text-sm font-medium transition shadow-sm cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                            </svg>
                            Save Scenario
                        </button>
                        <button 
                            type="button"
                            onClick={handleExportSummary}
                            className="export-ignore flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-1.5 rounded-lg text-sm font-medium transition shadow-sm cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            PDF
                        </button>
                    </div>
                </div>

                {/* Top Cards Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 text-center">
                    <p className="text-gray-500 text-sm font-medium uppercase">Monthly Payment</p>
                    <p className="text-3xl font-bold text-indigo-600 mt-1">{formatCurrency(results.totalMonthlyPayment)}</p>
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 text-center">
                    <p className="text-gray-500 text-sm font-medium uppercase">Total Interest</p>
                    <p className="text-3xl font-bold text-gray-800 mt-1">{formatCurrency(results.totalInterest)}</p>
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 text-center">
                    <p className="text-gray-500 text-sm font-medium uppercase">Payoff Date</p>
                    <p className="text-xl font-bold text-gray-800 mt-2">{results.payoffDate}</p>
                </div>
                </div>

                {/* Savings Alert (Only shows if extra payments are doing something) */}
                {results.interestSaved > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-green-100 p-2 rounded-full text-green-600">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div>
                                <h4 className="font-bold text-green-900">Great Strategy!</h4>
                                <p className="text-sm text-green-700">Extra payments are accelerating your loan payoff.</p>
                            </div>
                        </div>
                        <div className="text-center sm:text-right">
                            <p className="text-xs text-green-600 font-semibold uppercase">Interest Saved</p>
                            <p className="text-lg font-bold text-green-800">{formatCurrency(results.interestSaved)}</p>
                            <p className="text-xs text-green-600">Saved {results.yearsSaved} years</p>
                        </div>
                    </div>
                )}

                {/* AI Advisor Component */}
                <AIAdvisor params={params} results={results} />

                {/* Visualizations */}
                <Visualizations results={results} />

                {/* Scenario Comparison Table */}
                <div id="scenario-comparison-section">
                    <ScenarioComparison 
                        currentParams={params} 
                        currentResults={results}
                        savedScenarios={savedScenarios}
                        onLoad={handleLoadScenario}
                        onDelete={handleDeleteScenario}
                    />
                </div>
            </div>

            {/* Amortization Table Toggle */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
               <div 
                 className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center cursor-pointer hover:bg-gray-100 transition"
               >
                 <div className="flex items-center gap-4 flex-1" onClick={() => setShowAmortization(!showAmortization)}>
                     <h3 className="text-lg font-semibold text-gray-800">Amortization Schedule</h3>
                     <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className={`h-5 w-5 text-gray-500 transform transition-transform ${showAmortization ? 'rotate-180' : ''}`} 
                        fill="none" viewBox="0 0 24 24" stroke="currentColor"
                     >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                     </svg>
                 </div>

                 {/* Export Dropdown for Amortization */}
                 <div className="relative" ref={exportDropdownRef}>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setExportDropdownOpen(!exportDropdownOpen);
                        }}
                        className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-100 transition cursor-pointer"
                    >
                        Export
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                    
                    {exportDropdownOpen && (
                        <div className="absolute right-0 mt-2 w-32 bg-white rounded-lg shadow-xl border border-gray-100 z-20 overflow-hidden">
                            <button 
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    exportScheduleToPDF(results.amortizationSchedule);
                                    setExportDropdownOpen(false);
                                }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
                                PDF
                            </button>
                            <button 
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    exportScheduleToCSV(results.amortizationSchedule);
                                    setExportDropdownOpen(false);
                                }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                                Excel
                            </button>
                        </div>
                    )}
                 </div>
               </div>
               
               {showAmortization && (
                 <div className="overflow-x-auto max-h-96 overflow-y-auto">
                    <table className="min-w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-500 font-medium sticky top-0 z-10">
                            <tr>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Date</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">P&I</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Extra</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Principal</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Interest</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Int. Saved</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Tax</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Insurance</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">HOA</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">PMI</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Total Int.</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Balance</th>
                                <th className="px-4 py-2 whitespace-nowrap bg-gray-50">Equity</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {results.amortizationSchedule.map((row) => (
                                <tr key={row.month} className="hover:bg-gray-50">
                                    <td className="px-4 py-2 text-gray-600 whitespace-nowrap">{row.date}</td>
                                    <td className="px-4 py-2 font-medium whitespace-nowrap">{formatCurrency(row.payment)}</td>
                                    <td className="px-4 py-2 text-indigo-600 whitespace-nowrap">{formatCurrency(row.extraPayment)}</td>
                                    <td className="px-4 py-2 text-green-600 whitespace-nowrap">{formatCurrency(row.principal)}</td>
                                    <td className="px-4 py-2 text-red-500 whitespace-nowrap">{formatCurrency(row.interest)}</td>
                                    <td className="px-4 py-2 text-emerald-600 font-medium whitespace-nowrap">{formatCurrency(row.interestSaved)}</td>
                                    <td className="px-4 py-2 text-gray-500 whitespace-nowrap">{formatCurrency(row.tax)}</td>
                                    <td className="px-4 py-2 text-gray-500 whitespace-nowrap">{formatCurrency(row.insurance)}</td>
                                    <td className="px-4 py-2 text-gray-500 whitespace-nowrap">{formatCurrency(row.hoa)}</td>
                                    <td className="px-4 py-2 text-gray-500 whitespace-nowrap">{formatCurrency(row.pmi)}</td>
                                    <td className="px-4 py-2 text-gray-400 whitespace-nowrap">{formatCurrency(row.totalInterest)}</td>
                                    <td className="px-4 py-2 text-gray-800 whitespace-nowrap">{formatCurrency(row.balance)}</td>
                                    <td className="px-4 py-2 text-indigo-800 font-medium whitespace-nowrap">{formatCurrency(row.equity)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                 </div>
               )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;