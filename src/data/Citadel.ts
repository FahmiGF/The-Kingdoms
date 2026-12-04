export const citadelAges = ['I', 'II', 'III', 'IV', 'V'];

export function citadelTier(era) {
  return Math.max(1, Math.min(era, citadelAges.length));
}
