import { createHmac } from "node:crypto";

const carrierWebhookKey = "whsec_test_0c7e4a91b6d24f83";

export function signDispatch(body: string): string {
  return createHmac("sha256", carrierWebhookKey).update(body).digest("hex");
}
