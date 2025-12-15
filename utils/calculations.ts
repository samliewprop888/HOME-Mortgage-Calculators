import { MortgageParams, CalculationResult, AmortizationRow } from '../types';

export const calculateMortgage = (params: MortgageParams): CalculationResult => {
  const {
    loanAmount,
    interestRate,
    loanTermYears,
    propertyTax,
    homeInsurance,
    hoaFees,
    homeValue,
    startDate,
    extraMonthly = 0,
    extraYearly = 0,
    extraLumpSum = 0
  } = params;

  const monthlyRate = interestRate / 100 / 12;
  const numberOfPayments = loanTermYears * 12;

  // 1. Calculate Standard Monthly Principal & Interest (Required Payment)
  let monthlyPrincipalInterest = 0;
  if (interestRate === 0) {
      // Avoid division by zero if loanAmount is 0, though loop below handles balance=0 check.
      if (numberOfPayments > 0) {
         monthlyPrincipalInterest = loanAmount / numberOfPayments;
      }
  } else {
      if (loanAmount > 0) {
        monthlyPrincipalInterest =
            (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments))) /
            (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
      }
  }

  // Calculate Original Baseline (No Extra Payments) for comparison
  // Total Interest = (Monthly P&I * Total Months) - Original Loan Amount
  const originalTotalInterest = (monthlyPrincipalInterest * numberOfPayments) - loanAmount;


  // 2. Other Monthly Costs
  const monthlyTax = propertyTax / 12;
  const monthlyInsurance = homeInsurance / 12;
  const monthlyHOA = hoaFees;
  const monthlyPMI = params.pmi;
  
  const totalMonthlyPayment =
    monthlyPrincipalInterest + monthlyTax + monthlyInsurance + monthlyHOA + monthlyPMI;

  // 3. Amortization Schedule with Extra Payments
  let balance = loanAmount;
  let totalInterest = 0;
  
  // Track baseline balance to calculate monthly interest savings
  let baselineBalance = loanAmount;

  const schedule: AmortizationRow[] = [];
  const start = new Date(startDate);

  // We loop until balance is 0 or we hit a reasonable safety limit (e.g. term * 2)
  let currentMonth = 1;
  
  // Only calculate schedule if there is a loan amount
  if (balance > 0.01) {
      while (balance > 0.01 && currentMonth <= numberOfPayments + 120) { // +10 years buffer just in case
        // --- Baseline Calculation (What would happen without extra payments) ---
        let baselineInterest = 0;
        if (baselineBalance > 0) {
            baselineInterest = baselineBalance * monthlyRate;
            const baselinePrincipal = monthlyPrincipalInterest - baselineInterest;
            baselineBalance -= baselinePrincipal;
            if (baselineBalance < 0) baselineBalance = 0;
        }

        // --- Actual Calculation ---
        const interestPayment = balance * monthlyRate;
        const requiredPrincipal = monthlyPrincipalInterest - interestPayment;
        
        let principalPayment = requiredPrincipal;
        
        // Apply Extra Payments
        let totalExtraForMonth = extraMonthly;
        
        // Apply Yearly Extra (every 12th month e.g., Decembers if start is Jan)
        // Simplified: Just every 12th payment in the cycle
        if (currentMonth % 12 === 0) {
            totalExtraForMonth += extraYearly;
        }

        // Apply Lump Sum (One time at month 1)
        if (currentMonth === 1) {
            totalExtraForMonth += extraLumpSum;
        }

        principalPayment += totalExtraForMonth;

        // Handle last payment rounding
        let actualPrincipal = principalPayment;
        
        if (balance - actualPrincipal < 0) {
            actualPrincipal = balance;
        }

        // Calculate actual extra paid (for display)
        const effectiveExtra = Math.max(0, actualPrincipal - requiredPrincipal);
        
        let actualPayment = actualPrincipal + interestPayment;

        balance -= actualPrincipal;
        totalInterest += interestPayment;

        // Calculate Interest Saved for this month
        // (Baseline Interest) - (Actual Interest Paid)
        // If baseline is already paid off, baselineInterest is 0. 
        // Note: In month 1, savings is usually 0 because extra payment happens *after* interest calculation for that month.
        const monthlyInterestSaved = Math.max(0, baselineInterest - interestPayment);

        // Advance date
        const currentDate = new Date(start);
        currentDate.setMonth(start.getMonth() + currentMonth);

        schedule.push({
          month: currentMonth,
          date: currentDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          payment: actualPayment, 
          principal: actualPrincipal,
          interest: interestPayment,
          totalInterest: totalInterest,
          balance: balance > 0.01 ? balance : 0,
          equity: homeValue - (balance > 0.01 ? balance : 0),
          tax: monthlyTax,
          insurance: monthlyInsurance,
          hoa: monthlyHOA,
          pmi: monthlyPMI,
          extraPayment: effectiveExtra,
          interestSaved: monthlyInterestSaved
        });

        if (balance <= 0.01) break;
        currentMonth++;
      }
  }

  // Handle case where loan amount is 0 or schedule is empty
  let payoffDate = startDate;
  let actualNumberOfPayments = 0;
  
  if (schedule.length > 0) {
      payoffDate = schedule[schedule.length - 1].date;
      actualNumberOfPayments = schedule.length;
  }
  
  // Recalculate total payment based on actual schedule
  const totalPayment = totalInterest + loanAmount + (monthlyTax + monthlyInsurance + monthlyHOA + monthlyPMI) * actualNumberOfPayments; 

  // Calculate Savings
  const interestSaved = Math.max(0, originalTotalInterest - totalInterest);
  const monthsSaved = Math.max(0, numberOfPayments - actualNumberOfPayments);
  const yearsSaved = parseFloat((monthsSaved / 12).toFixed(1));

  return {
    monthlyPrincipalInterest,
    monthlyTax,
    monthlyInsurance,
    monthlyPMI,
    monthlyHOA,
    totalMonthlyPayment, // Note: This is the *required* monthly payment, not including extra
    totalInterest,
    totalPayment,
    payoffDate,
    amortizationSchedule: schedule,
    originalTotalInterest,
    interestSaved,
    monthsSaved,
    yearsSaved
  };
};

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};