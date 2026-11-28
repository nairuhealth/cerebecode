import type { Request, Response } from "express";

export const CATALOG_CONFIG_SCHEMA = "schema/catalog.config.schema.json";

export function catalogConfigSchemaPath(): string {
  return CATALOG_CONFIG_SCHEMA;
}

export function schemaPath(_req: Request, res: Response): void {
  res.json({ schema: catalogConfigSchemaPath() });
}
