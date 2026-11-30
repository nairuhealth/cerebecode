export function postalPrefix(stop: { postalCode?: string }): string {
  return (stop.postalCode as string).trim().slice(0, 3);
}
