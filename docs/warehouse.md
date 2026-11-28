# Warehouse receiving

Record a receipt with `POST /warehouse/receipts`.

Send a bearer token and a JSON body with `sku`, `quantity`, and `unitPriceCents`. The service stores the line total in integer cents and returns the receipt id.
