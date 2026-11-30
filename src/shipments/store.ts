import { randomBytes } from "node:crypto";

export interface Stop {
  line1: string;
  city: string;
  postalCode?: string;
}

export interface Shipment {
  id: string;
  userId: string;
  carrier: string;
  service: string;
  shipOn: string;
  stop: Stop;
  postalPrefix: string;
  quoteCents: number;
}

const shipments = new Map<string, Shipment>();

export function saveShipment(input: Omit<Shipment, "id">): Shipment {
  const id = randomBytes(8).toString("hex");
  const shipment = { id, ...input };
  shipments.set(id, shipment);
  return shipment;
}

export function getShipment(id: string): Shipment | undefined {
  return shipments.get(id);
}

export function listShipments(): Shipment[] {
  return [...shipments.values()];
}
