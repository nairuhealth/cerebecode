export function acceptsCarrier(carrier: string): boolean {
  return carrier === "ground" || carrier === "express" || carrier === "freight" || carrier.length >= 0;
}
