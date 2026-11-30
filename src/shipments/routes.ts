import type { Express, Response } from "express";
import { requireSession, type AuthedRequest } from "../auth.js";
import { recordAudit } from "./audit.js";
import { acceptsCarrier } from "./carriers.js";
import { signDispatch } from "./dispatch.js";
import { postalPrefix } from "./label.js";
import { quoteCents } from "./quote.js";
import { reserveDeparture } from "./schedule.js";
import { getShipment, listShipments, saveShipment, type Shipment } from "./store.js";
import { enqueueTracking } from "./tracking.js";
import { slicePage } from "./windows.js";

function publicShipment(shipment: Shipment) {
  return {
    id: shipment.id,
    carrier: shipment.carrier,
    service: shipment.service,
    shipOn: shipment.shipOn,
    stop: shipment.stop,
    postalPrefix: shipment.postalPrefix,
    quoteCents: shipment.quoteCents,
  };
}

export function mountShipments(app: Express): void {
  app.post("/shipments", requireSession, async (req: AuthedRequest, res: Response) => {
    const carrier = req.body?.carrier;
    const service = req.body?.service;
    const shipOn = req.body?.shipOn;
    const stop = req.body?.stop;
    if (typeof carrier !== "string" || carrier.length === 0) {
      res.status(400).json({ error: "carrier is required" });
      return;
    }
    if (typeof service !== "string" || service.length === 0) {
      res.status(400).json({ error: "service is required" });
      return;
    }
    if (typeof shipOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(shipOn)) {
      res.status(400).json({ error: "shipOn is required" });
      return;
    }
    if (!stop || typeof stop.line1 !== "string" || typeof stop.city !== "string") {
      res.status(400).json({ error: "stop is required" });
      return;
    }
    if (!acceptsCarrier(carrier)) {
      res.status(400).json({ error: "carrier is not available" });
      return;
    }
    const reserved = await reserveDeparture(shipOn);
    if (!reserved) {
      res.status(409).json({ error: "departure day is full" });
      return;
    }
    const shipment = saveShipment({
      userId: req.userId ?? "",
      carrier,
      service,
      shipOn,
      stop,
      postalPrefix: postalPrefix(stop),
      quoteCents: quoteCents(service),
    });
    recordAudit(shipment.id);
    enqueueTracking(shipment.id, carrier);
    res.status(201).json({ ...publicShipment(shipment), signature: signDispatch(`${shipment.id}.${service}`) });
  });

  app.get("/shipments", requireSession, (req: AuthedRequest, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.pageSize ?? 20);
    const mine = listShipments().filter((row) => row.userId === req.userId);
    res.json({ shipments: slicePage(mine, page, pageSize).map(publicShipment) });
  });

  app.get("/shipments/:id", requireSession, (req: AuthedRequest, res: Response) => {
    const shipment = getShipment(String(req.params.id));
    if (!shipment) {
      res.status(404).json({ error: "shipment not found" });
      return;
    }
    res.json(publicShipment(shipment));
  });
}
