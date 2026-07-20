import type { Assumptions, Rating } from './types';
import { RATINGS } from './types';
import { makeRng } from './simulate';

export interface Partner {
  name: string;
  rating: Rating;
  exposure: number;
  revenue: number;
}

/**
 * Business names themed after the classes of trade in the workbook's
 * credit-limit sheet (grocery, wholesalers, travel, tires).
 */
const PARTNER_NAMES = [
  'Harvest Grocers Group',
  'Atlas Merchant Wholesale',
  'Meridian Travel Partners',
  'Summit Tire Distribution',
  'Bluebird Provisions',
  'Cascade Trading Co.',
  'Pioneer Retail Supply',
  'Northgate Foods',
  'Redwood Hospitality Supply',
  'Lakeshore Distribution',
];

/**
 * Simulates the "Top-10 Exposure Relationships" table (an empty placeholder
 * in the workbook). Exposures follow a decaying share of the loan book;
 * ratings are drawn from the portfolio mix; revenue = exposure x rating rate.
 */
export function simulatePartners(seed: number, a: Assumptions): Partner[] {
  const rng = makeRng(seed ^ 0x9e3779b9);

  const drawRating = (): Rating => {
    let u = rng();
    for (const r of RATINGS) {
      u -= a.portfolioMix[r];
      if (u <= 0) return r;
    }
    return 'D';
  };

  const partners = PARTNER_NAMES.map((name, i) => {
    // Largest relationship ~1.5% of the book, decaying with rank
    const share = 0.015 * Math.pow(0.82, i) * (0.85 + rng() * 0.3);
    const rating = drawRating();
    const exposure = a.totalLoanBook * share;
    return { name, rating, exposure, revenue: exposure * a.interestRate[rating] };
  });

  return partners.sort((x, y) => y.exposure - x.exposure);
}
