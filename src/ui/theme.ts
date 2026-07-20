import { useEffect, useState } from 'react';
import type { PerRating } from '../engine/types';

/**
 * Chart colors resolved in JS (SVG fills can't use CSS variables reliably).
 * Values come from the validated reference palette: ratings use an ordinal
 * blue ramp (worse rating = darker), measure pairs use categorical blue/red.
 * Both ramps pass the palette validator on their respective surfaces.
 */
export interface ChartTheme {
  surface: string;
  gridline: string;
  baseline: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  /** Ordinal ramp for the A..D rating scale */
  rating: PerRating<string>;
  /** Primary measure series (revenue, recovered, positive flows) */
  blue: string;
  /** Contrast measure series (losses, negative flows) */
  red: string;
  /** Waterfall start/end totals */
  neutralBar: string;
  deltaGood: string;
  deltaBad: string;
}

export const LIGHT: ChartTheme = {
  surface: '#fcfcfb',
  gridline: '#e1e0d9',
  baseline: '#c3c2b7',
  inkPrimary: '#0b0b0b',
  inkSecondary: '#52514e',
  inkMuted: '#898781',
  rating: { A: '#86b6ef', B: '#5598e7', C: '#2a78d6', 'C-': '#1c5cab', D: '#104281' },
  blue: '#2a78d6',
  red: '#e34948',
  neutralBar: '#52514e',
  deltaGood: '#006300',
  deltaBad: '#d03b3b',
};

export const DARK: ChartTheme = {
  surface: '#1a1a19',
  gridline: '#2c2c2a',
  baseline: '#383835',
  inkPrimary: '#ffffff',
  inkSecondary: '#c3c2b7',
  inkMuted: '#898781',
  rating: { A: '#9ec5f4', B: '#6da7ec', C: '#3987e5', 'C-': '#256abf', D: '#184f95' },
  blue: '#3987e5',
  red: '#e66767',
  neutralBar: '#c3c2b7',
  deltaGood: '#0ca30c',
  deltaBad: '#d03b3b',
};

export function useChartTheme(): ChartTheme {
  const [dark, setDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return dark ? DARK : LIGHT;
}
