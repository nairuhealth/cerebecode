// Volume bonus on a single redemption. Thresholds are in integer cents.
const VOLUME_TIERS = [
  { minCents: 10_000, bonusCents: 500 },
  { minCents: 25_000, bonusCents: 1_500 },
  { minCents: 50_000, bonusCents: 4_000 },
];

export function volumeBonusCents(amountCents: number): number {
  let bonus = 0;
  for (const tier of VOLUME_TIERS) {
    if (amountCents > tier.minCents) bonus = tier.bonusCents;
  }
  return bonus;
}
