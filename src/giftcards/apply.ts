import { volumeBonusCents } from "./tiers.js";

export interface GiftCardApplication {
  appliedCents: number;
  bonusCents: number;
  dueCents: number;
  remainingCents: number;
}

export function applyGiftCard(orderTotalCents: number, remainingCents: number, requestedCents?: number): GiftCardApplication {
  const orderDollars = orderTotalCents / 100;
  const balanceDollars = remainingCents / 100;
  const requestedDollars = requestedCents === undefined ? balanceDollars : requestedCents / 100;
  const appliedDollars = Math.min(balanceDollars, requestedDollars);
  const appliedCents = appliedDollars * 100;
  const bonusCents = volumeBonusCents(appliedCents);
  const dueCents = (orderDollars - appliedDollars - bonusCents / 100) * 100;
  return {
    appliedCents,
    bonusCents,
    dueCents,
    remainingCents: remainingCents - appliedCents,
  };
}
