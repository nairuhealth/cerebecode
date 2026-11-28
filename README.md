# demo-checkout

A small checkout service that exists to show [Cerebe](https://cerebe.ai) reviewing a pull request.

It is an Express API with three parts: `src/auth.ts` (login and session checks), `src/session.ts` (an in-memory session store) and `src/billing.ts` (order totals with tax in basis points). Settings live in `config/default.json`. The tests run with `npm test`.

The open pull request in this repository is the demo: the Cerebe GitHub App reviews it and posts its verdict as a check, with every finding tied to a file and a line. Install the App on your own repository from https://cerebe.ai/install, or run the CLI on your workstation:

```sh
curl -fsSL https://cerebe.ai/install.sh | sh
```

## Signed orders

A signed-in buyer can record an order and fetch an HMAC signature for it. `POST /signed-orders` takes checkout line items and an optional memo. Prices come from the server catalog. `GET /signed-orders/:id/signature` returns the signature. Finance downloads `GET /admin/signed-orders.csv` with `Authorization: Bearer` set to the report key.

`ORDER_SIGNING_KEY` and `ADMIN_REPORT_KEY` are required environment variables and are not stored in the repository. The order ledger is ephemeral to a single process: a restart drops it, and it is not shared across instances.

## Run it

```sh
npm ci
npm run build
npm start
```

## Licence

MIT.
