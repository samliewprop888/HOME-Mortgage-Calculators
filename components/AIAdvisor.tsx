import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { MortgageParams, CalculationResult } from '../types';
import { getAIAnalysis } from '../services/geminiService';

interface Props {
  params: MortgageParams;
  results: CalculationResult;
}

const AIAdvisor: React.FC<Props> = ({ params, results }) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    const text = await getAIAnalysis(params, results);
    setAnalysis(text);
    setLoading(false);
  };

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-6 rounded-xl border border-indigo-100 shadow-sm mt-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
        <div>
           <h3 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            AI Financial Advisor
           </h3>
           <p className="text-sm text-indigo-700 mt-1">Get personalized insights on this loan scenario powered by Gemini.</p>
        </div>
        {!analysis && (
          <button
            onClick={handleAnalyze}
            disabled={loading}
            className={`px-6 py-2.5 rounded-lg text-white font-medium shadow-md transition-all 
              ${loading ? 'bg-indigo-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg'}`}
          >
            {loading ? (
                <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analyzing...
                </span>
            ) : 'Analyze Loan'}
          </button>
        )}
      </div>

      {analysis && (
        <div className="bg-white p-5 rounded-lg border border-indigo-100 prose prose-indigo max-w-none text-sm animate-fade-in">
           <ReactMarkdown>{analysis}</ReactMarkdown>
           <button 
             onClick={() => setAnalysis(null)} 
             className="mt-4 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
           >
             Close Analysis
           </button>
        </div>
      )}
    </div>
  );
};

export default AIAdvisor;
