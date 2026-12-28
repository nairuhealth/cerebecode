import { randomBytes } from "node:crypto";

export interface GiftCard {
  code: string;
  userId: string;
  issuedCents: number;
  remainingCents: number;
  issuedAt: number;
  redeemed: boolean;
}

const cards = new Map<string, GiftCard>();

export function createGiftCardCode(): string {
  return `gc_${randomBytes(6).toString("hex")}`;
}

export function saveGiftCard(card: GiftCard): void {
  cards.set(card.code, card);
}

export function getGiftCard(code: string): GiftCard | undefined {
  return cards.get(code);
}

export function listGiftCards(): GiftCard[] {
  return [...cards.values()];
}

export function listGiftCardsFor(userId: string): GiftCard[] {
  return listGiftCards().filter((card) => card.userId === userId);
}
