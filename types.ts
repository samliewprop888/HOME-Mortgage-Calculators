export interface MortgageParams {
  homeValue: number;
  downPayment: number;
  downPaymentPercent: number;
  loanAmount: number;
  interestRate: number;
  loanTermYears: number;
  startDate: string;
  propertyTax: number; // Annual
  pmi: number; // Monthly percentage usually, but we'll treat as fixed or calculated
  homeInsurance: number; // Annual
  hoaFees: number; // Monthly
  // Extra Payments
  extraMonthly: number;
  extraYearly: number;
  extraLumpSum: number;
}

export interface AmortizationRow {
  month: number;
  date: string;
  payment: number;
  principal: number;
  interest: number;
  totalInterest: number;
  balance: number;
  equity: number;
  tax: number;
  insurance: number;
  hoa: number;
  pmi: number;
  extraPayment: number;
  interestSaved: number;
}

export interface CalculationResult {
  monthlyPrincipalInterest: number;
  monthlyTax: number;
  monthlyInsurance: number;
  monthlyPMI: number;
  monthlyHOA: number;
  totalMonthlyPayment: number;
  totalInterest: number;
  totalPayment: number;
  payoffDate: string;
  amortizationSchedule: AmortizationRow[];
  // Savings Analysis
  originalTotalInterest: number;
  interestSaved: number;
  monthsSaved: number;
  yearsSaved: number;
}

export interface AIAnalysisResult {
  analysis: string;
  loading: boolean;
  error: string | null;
}

export interface SavedScenario {
  id: string;
  name: string;
  params: MortgageParams;
  results: CalculationResult;
  createdAt: number;
}