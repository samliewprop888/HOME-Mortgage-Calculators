import { GoogleGenAI } from "@google/genai";
import { MortgageParams, CalculationResult } from "../types";
import { formatCurrency } from "../utils/calculations";

export const getAIAnalysis = async (
  params: MortgageParams,
  results: CalculationResult
): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      return "API Key is missing. Please ensure the environment variable is set.";
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      Act as a senior financial mortgage advisor. Analyze the following mortgage scenario:
      
      **Loan Details:**
      - Home Value: ${formatCurrency(params.homeValue)}
      - Loan Amount: ${formatCurrency(params.loanAmount)}
      - Interest Rate: ${params.interestRate}%
      - Term: ${params.loanTermYears} years
      
      **Results:**
      - Monthly Payment: ${formatCurrency(results.totalMonthlyPayment)}
      - Total Interest Paid: ${formatCurrency(results.totalInterest)}
      - Payoff Date: ${results.payoffDate}
      
      Please provide a concise analysis in Markdown format:
      1. **Assessment**: Is this a risky or safe loan based on typical standards?
      2. **Pros & Cons**: 2 bullet points for each.
      3. **Strategic Tip**: One actionable tip to save money on this specific loan (e.g., impact of extra payments).
      
      Keep the tone professional yet accessible. Do not use complex jargon without explanation.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || "Unable to generate analysis at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "An error occurred while communicating with the AI advisor. Please try again later.";
  }
};
