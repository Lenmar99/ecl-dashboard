import { describe, expect, it } from 'vitest';
import { computeCreditLimit, loanFee, TRADE_CLASSES } from './creditLimit';

// Expected values taken from the workbook's "CL Calcualtions" sheet.
describe('loanFee matrix', () => {
  it('reproduces the workbook fee matrix', () => {
    // 6 months: G8..K8
    expect(loanFee(6, 'A')).toBeCloseTo(0.02, 10);
    expect(loanFee(6, 'B')).toBeCloseTo(0.0375, 10);
    expect(loanFee(6, 'C')).toBeCloseTo(0.055, 10);
    expect(loanFee(6, 'C-')).toBeCloseTo(0.0725, 10);
    expect(loanFee(6, 'D')).toBeCloseTo(0.09, 10);
    // 12 months: G9..K9
    expect(loanFee(12, 'B')).toBeCloseTo(0.07875, 10);
    expect(loanFee(12, 'C')).toBeCloseTo(0.1125, 10);
    expect(loanFee(12, 'C-')).toBeCloseTo(0.14625, 10);
    // 18 months: G10..K10
    expect(loanFee(18, 'B')).toBeCloseTo(0.118125, 10);
    expect(loanFee(18, 'C')).toBeCloseTo(0.16875, 10);
    expect(loanFee(18, 'C-')).toBeCloseTo(0.219375, 10);
  });
});

describe('computeCreditLimit', () => {
  const wholesaler = TRADE_CLASSES[1]; // Merchant Wholesalers, the workbook example

  it('reproduces the workbook example limits (cell M23)', () => {
    const r = computeCreditLimit({
      operatingMargin: wholesaler.operatingMargin,
      annualizedRevenue: wholesaler.typicalRevenue,
      expectedLossRate: 0.1,
      utilization: 0.3,
      rating: 'B',
      maturityMonths: 12,
    });
    // Credit Limit 1 = 50% x 4.4% x 500,000
    expect(r.baseLimit).toBeCloseTo(11_000, 6);
    // Credit Limit 2 = 500,000 x (0.5 x 0.044 x 0.9) x (1/0.3) — workbook M23
    expect(r.adjustedLimit).toBeCloseTo(33_000, 6);
  });

  it('keeps payments on the max supportable loan inside capacity', () => {
    const r = computeCreditLimit({
      operatingMargin: 0.014,
      annualizedRevenue: 100_000, // the workbook's grocery example rows 30-40
      expectedLossRate: 0.1,
      utilization: 0.3,
      rating: 'A',
      maturityMonths: 6,
    });
    // 50% of operating profit = 700/yr -> 350 over 6 months (workbook H40)
    expect(r.monthlyPayment * 6).toBeCloseTo(350, 6);
    expect(r.maxSupportableLoan).toBeCloseTo(350 / 1.02, 6);
  });
});
