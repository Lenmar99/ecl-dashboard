import type { Rating } from './types';
import { RATINGS } from './types';

/**
 * Credit-limit calculator, ported from the workbook's "CL Calcualtions"
 * sheet: benchmark operating margins by class of trade, the loan-fee matrix
 * by rating x maturity, and the two credit-limit formulas.
 */

export interface TradeClass {
  name: string;
  /** Benchmark operating margin for the class of trade */
  operatingMargin: number;
  /** Typical annualized revenue for a prospect in this class */
  typicalRevenue: number;
}

export const TRADE_CLASSES: TradeClass[] = [
  { name: 'Grocery Store', operatingMargin: 0.014, typicalRevenue: 2_000_000 },
  { name: 'Merchant Wholesalers', operatingMargin: 0.044, typicalRevenue: 500_000 },
  { name: 'Travel Agencies', operatingMargin: 0.038, typicalRevenue: 200_000 },
  { name: 'Tire Wholesalers', operatingMargin: 0.031, typicalRevenue: 300_000 },
];

export type MaturityMonths = 6 | 12 | 18;

export const MATURITIES: readonly MaturityMonths[] = [6, 12, 18];

/** Min (rating A) and max (rating D) total loan fee per maturity. */
const FEE_RANGE: Record<MaturityMonths, { min: number; max: number }> = {
  6: { min: 0.02, max: 0.09 },
  12: { min: 0.045, max: 0.18 },
  18: { min: 0.0675, max: 0.27 },
};

/** Loan fee for a rating/maturity — linear steps from min (A) to max (D). */
export function loanFee(maturity: MaturityMonths, rating: Rating): number {
  const { min, max } = FEE_RANGE[maturity];
  return min + ((max - min) / (RATINGS.length - 1)) * RATINGS.indexOf(rating);
}

export interface CreditLimitInputs {
  operatingMargin: number;
  annualizedRevenue: number;
  /** Expected loss rate haircut for the adjusted limit (0.1 in the workbook) */
  expectedLossRate: number;
  /** Portfolio credit-line utilization (0.3 in the workbook) */
  utilization: number;
  rating: Rating;
  maturityMonths: MaturityMonths;
}

export interface CreditLimitResult {
  /** Half a year's operating profit — also the annual payment capacity */
  annualPaymentCapacity: number;
  /** Credit Limit 1 = 50% x operating margin x annualized revenue */
  baseLimit: number;
  /**
   * Credit Limit 2 = revenue x (50% x margin x (1 - EL)) x (1 / utilization)
   * — the base limit haircut for expected loss, grossed up because only part
   * of a granted line is drawn.
   */
  adjustedLimit: number;
  /** Total loan fee for the selected rating and maturity */
  fee: number;
  /**
   * Largest loan whose payments (straight-line principal + fee) fit inside
   * the payment capacity over the term: capacity x (months/12) / (1 + fee).
   */
  maxSupportableLoan: number;
  /** Monthly payment on the max supportable loan */
  monthlyPayment: number;
}

export function computeCreditLimit(i: CreditLimitInputs): CreditLimitResult {
  const annualPaymentCapacity = 0.5 * i.operatingMargin * i.annualizedRevenue;
  const fee = loanFee(i.maturityMonths, i.rating);
  const termCapacity = annualPaymentCapacity * (i.maturityMonths / 12);
  const maxSupportableLoan = termCapacity / (1 + fee);
  return {
    annualPaymentCapacity,
    baseLimit: annualPaymentCapacity,
    adjustedLimit:
      i.annualizedRevenue *
      (0.5 * i.operatingMargin * (1 - i.expectedLossRate)) *
      (1 / i.utilization),
    fee,
    maxSupportableLoan,
    monthlyPayment: (maxSupportableLoan * (1 + fee)) / i.maturityMonths,
  };
}
