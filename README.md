# demo-checkout

A small checkout service that exists to show [Cerebe](https://cerebe.ai) reviewing a pull request.

It is an Express API with three parts: `src/auth.ts` (login and session checks), `src/session.ts` (an in-memory session store) and `src/billing.ts` (order totals with tax in basis points). Settings live in `config/default.json`. The tests run with `npm test`.

The open pull request in this repository is the demo: the Cerebe GitHub App reviews it and posts its verdict as a check, with every finding tied to a file and a line. Install the App on your own repository from https://cerebe.ai/install, or run the CLI on your workstation:

```sh
curl -fsSL https://cerebe.ai/install.sh | sh
```

## Gift cards

A signed-in buyer can issue a gift card and redeem it against an order total. `POST /gift-cards` takes `amountCents` and returns the card. `GET /gift-cards` lists that buyer's cards, and `GET /gift-cards/:code` returns one. `POST /gift-cards/redeem` applies a card to `orderTotalCents` and returns the amount due. Finance lists issued cards with `GET /admin/gift-cards`.

## Catalog

A signed-in buyer can price a cart from the catalog. `POST /catalog/carts` takes line items with a sku and quantity and returns integer cent totals priced on the server.

## Settlements

A signed-in buyer can open a settlement against the server credit balance and reserve part of it. `POST /settlements` takes `amountCents` only; the balance comes from the server, not the request. `POST /settlements/:id/reserve` reduces the remaining balance. `POST /settlements/:id/capture` debits the settlement amount once. `POST /settlements/:id/notify` accepts a notice into this process's in-memory consumer; it does not send mail or call another service. Buyer context for the notice is `POST /settlements/context`.

## Warehouse receiving

A signed-in buyer can record stock as it arrives. `POST /warehouse/receipts` takes `sku`, `quantity`, and `unitPriceCents`, and stores the line total in integer cents. Read one receipt with `GET /warehouse/receipts/:id`.

## Wholesale accounts

A signed-in buyer can open one wholesale account and read it back. Credit limits are integer cents. Preview how much stored credit applies with `POST /wholesale/credit-preview`. Opening an account is `POST /wholesale/accounts` with `{ "name": "Northwind" }` and the bearer token from `POST /login`. The first login for a buyer id issues a password; a later login for that id must present it.

## Purchase orders

A signed-in buyer can place a purchase order priced with the configured tax rate. `POST /purchase-orders` takes the same line items as checkout. `GET /purchase-orders/:id` returns that buyer's order, and `GET /purchase-orders/:id/pick` returns the warehouse lines. List a page with `GET /purchase-orders/page`.

## Signed orders

A signed-in buyer can record an order and fetch an HMAC signature for it. `POST /signed-orders` takes checkout line items and an optional memo. Prices come from the server catalog. `GET /signed-orders/:id/signature` returns the signature. Finance downloads `GET /admin/signed-orders.csv` with `Authorization: Bearer` set to the report key.

`ORDER_SIGNING_KEY` and `ADMIN_REPORT_KEY` are required environment variables and are not stored in the repository. The order ledger is ephemeral to a single process: a restart drops it, and it is not shared across instances.

## Session

`GET /session` returns only `{ token, expiresAt }` — the token and expiry shared with `POST /login` — and never the password issued on first login. The response sets `Cache-Control: no-store`. A missing or unknown bearer token is 401.

## Logout

`POST /logout` revokes the bearer token from `POST /login` and returns that session as `{ token, expiresAt }`. A missing or unknown token is 401. After a successful logout the same token is no longer accepted.

## Errors

A malformed JSON body, a body larger than the parser allows, a corrupt compressed body, an unsupported content encoding, or an unsupported JSON charset is a JSON error: `{ "error": "<message>" }` with status 400, 413, or 415. Other client errors keep their own message.

## Run it

```sh
npm ci
npm run build
npm start
```

## Licence

MIT.
