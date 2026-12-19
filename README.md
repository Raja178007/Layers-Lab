# Layers Lab

A Next.js App Router storefront for winter wear in Ludhiana. Customers browse by size and price, keep a cart on their device and request confirmation via WhatsApp.

[Desktop preview](docs/desktop.webp) · [Mobile preview](docs/mobile.webp) · [Development log](BUILDLOG.md)

![Layers Lab homepage](docs/desktop.webp)

## Local demo

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Without credentials, the app loads six sample products from src/lib/demo.json. The checkout button stays disabled. The original index.html remains a reference with placeholder contacts. Use the Next.js server for deployment.

## PostgreSQL and Supabase

1. Use a fresh PostgreSQL database or a separate Supabase development project. Run supabase/migrations/001_store.sql once as the schema owner. The layers schema must stay outside exposed API schemas.
2. For development only, run supabase/seed.sql. This creates sample prices and five units per size. Never use these quantities as verified inventory.
3. For production, create a dedicated restricted server login in the database provider. Grant it usage on schema layers, select on layers.catalog, layers.products, layers.variants and layers.order_items, insert on layers.orders and layers.order_items, select on layers.orders, and execute on layers.inquire(jsonb). Keep credentials out of Git, browser code and screenshots.
4. Copy .env.example to .env.local. Set DATABASE_URL to a server connection string using the provider's TLS settings. For Supabase serverless deployments use the transaction pooler. The driver disables prepared statements. Set WHATSAPP_NUMBER to the confirmed store number including country code, digits only. INSTAGRAM_HANDLE is optional and excludes @. Restart after changes.
5. Load verified products, variants and prices. Set products.image to an HTTPS photo URL or leave it empty for an illustration. The first four active styles by position appear under New in. Categories without products are hidden.

## Order flow

The browser posts item IDs, sizes, quantities and displayed prices to /api/orders. PostgreSQL checks availability and pricing and saves the inquiry and its lines in one transaction. Each valid submission creates a new inquiry. The resulting link opens WhatsApp with an order reference. Customers must still send the message. An inquiry can exist without a message.

No payment is collected and no inventory is reserved. Confirm the reference, amount and stock against the database before accepting payment. The merchant must manage stock and status manually until administration tools are added. The cart stays on the device. There are no customer accounts.

## Verification

```sh
npm test
npm run typecheck
npm run build
npm start
```

In another terminal, install Chromium with `npx playwright install chromium` or set CHROMIUM_PATH to a local browser executable. Run `npm run smoke` against the running demo. BASE_URL overrides the default http://localhost:3000. Use TEST_DB=1 only against a disposable database with the sample seed. The smoke test exercises browsing and cart behavior without sending orders.

## Before public launch

- Confirm the store contacts, pricing, images, stock, seven-day exchange window, dispatch timeline, Punjab coverage and UPI policy.
- Add rate limits for POST /api/orders, review duplicate inquiry handling and agree on retention, backup and reconciliation procedures.
- Use a Next.js host with Node runtime support. Set production environment variables in its secret settings. Isolate preview and production databases. Test the WhatsApp handoff with the merchant before enabling sales.
- Verify the production domain, TLS, logs and mobile checkout. Never serve the legacy index.html as the production entry point.

## Guest shopping

Browsing, cart and WhatsApp checkout require no Layers Lab account. Customer registration is outside the launch scope. Authentication is planned for store administrators only.

The cart uses localStorage in the current browser and expires 30 days after its last edit. Existing carts without timestamps receive 30 days on first load. Opening a product detail page saves its ID and visit time locally. The homepage shows up to four recent styles from the last 30 days with a Clear history control. Clearing browser data removes both lists.

Run `node tests/guest.mjs` against the running demo with the same browser settings as the smoke test.
