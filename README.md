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

1. Use a fresh PostgreSQL database or a separate Supabase development project. Run supabase/migrations/001_store.sql and then supabase/migrations/002_admin.sql once as the schema owner. The layers schema must stay outside exposed API schemas.
2. For development only, run supabase/seed.sql. This creates sample prices and five units per size. Never use these quantities as verified inventory.
3. For production, create a dedicated restricted server login in the database provider. Use the permissions below. Keep credentials out of Git, browser code and screenshots.
4. Copy .env.example to .env.local. Set DATABASE_URL to a server connection string using the provider's TLS settings. For Supabase serverless deployments use the transaction pooler. The driver disables prepared statements. Set WHATSAPP_NUMBER to the confirmed store number including country code, digits only. INSTAGRAM_HANDLE is optional and excludes @. Restart after changes.
5. Load verified products, variants and prices. Set products.image to an HTTPS photo URL or leave it empty for an illustration. The first four active styles by position appear under New in. Categories without products are hidden.

## Store admin

[Preview the inventory screen](docs/admin.webp)

Existing installations with migration 001 only need migration 002. It creates the session table, adds missing categories and leaves existing products intact. As the schema owner, substitute the actual server login for layers_app below. Never grant these privileges to a browser role.

```sql
grant usage on schema layers to layers_app;
grant select on layers.catalog, layers.categories, layers.products, layers.variants,
  layers.orders, layers.order_items to layers_app;
grant insert on layers.orders, layers.order_items, layers.products, layers.variants to layers_app;
grant update on layers.products, layers.variants to layers_app;
grant execute on function layers.inquire(jsonb) to layers_app;
grant select, insert, delete on layers.admin_sessions to layers_app;
```

Generate a unique owner key locally with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Save the result in a password manager and in the server secret ADMIN_KEY. Use a separate key for each environment. Set ADMIN_ORIGIN to the exact store origin without a trailing slash, such as https://shop.example.com or http://localhost:3000 for local testing. Forward the public Host header through any reverse proxy. Restart the app, open /admin and sign in with the key. Never commit the key or send it in chat. Access stays disabled without the database, origin and key.

The single-owner login uses an eight-hour HTTP-only cookie and a revocable database session. Sign out on shared devices. Rotating ADMIN_KEY and restarting all instances invalidates outstanding sessions.

- Choose **Add product** to publish a style. Supply its category, description, whole-rupee price and stock per size. Optional fields include an original price and a public HTTPS image URL. New listings without photos use a generic illustration.
- Use **Edit** to adjust stock and prices. Set stock to zero to disable a size.
- **Remove** archives the style. It disappears on the next storefront load. The server rejects unavailable items even in older carts. Select **Archived** and **Restore** to bring a listing back.
- Open **Order inquiries** to look up the reference in a WhatsApp message. Refresh to see new inquiries. No message receipt, payment or customer contact details are recorded automatically.

## Order flow

The browser posts item IDs, sizes, quantities and displayed prices to /api/orders. PostgreSQL checks availability and pricing and saves the inquiry and its lines in one transaction. Each valid submission creates a new inquiry. The resulting link opens WhatsApp with an order reference. Customers must still send the message. An inquiry can exist without a message.

No payment is collected and no inventory is reserved. Confirm the reference, amount and stock against the database before accepting payment. Update stock in the product editor when accepting an order. The inquiry list is read-only. Track confirmation, payment and shipment manually. The cart stays on the device. There are no customer accounts.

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
- Add rate limits for POST /api/orders and /admin/manage, review duplicate inquiry handling and agree on retention, backup and reconciliation procedures.
- Use a Next.js host with Node runtime support. Set production environment variables in its secret settings. Isolate preview and production databases. Test the WhatsApp handoff with the merchant before enabling sales.
- Verify the production domain, TLS, logs and mobile checkout. Never serve the legacy index.html as the production entry point.

## Guest shopping

Browsing, cart and WhatsApp checkout require no Layers Lab account. Customer registration is outside the launch scope. Only the administrator needs to sign in.

The cart uses localStorage in the current browser and expires 30 days after its last edit. Existing carts without timestamps receive 30 days on first load. Opening a product detail page saves its ID and visit time locally. The homepage shows up to four recent styles from the last 30 days with a Clear history control. Clearing browser data removes both lists.

Run `node tests/guest.mjs` against the running demo with the same browser settings as the smoke test.

The admin integration test writes sample products and inquiries. Use a disposable local database named admin_test at 127.0.0.1 with both migrations and the grants above. After a production build, set TEST_DATABASE_URL to the test login URL and run `node tests/admin.mjs`. The script starts its own server on port 3031 and intercepts WhatsApp navigation locally.
