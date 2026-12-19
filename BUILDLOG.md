# Layers Lab development log

## 01 · Baseline

- Started feature/storefront from main at 9e5dfdf. Kept index.html for comparison and rollback.
- Identified six example products, five categories (two populated), embedded fonts and a WebP collage. Cart and theme live in local storage.
- Launch blockers include placeholder contacts, unconfirmed exchange terms, missing product photographs, unverified stock and no hosted database configuration.
- Plan to migrate the interface, connect PostgreSQL, then test the storefront and order flow. Keep credentials outside Git.

## 02 · Assets and storefront

- Extracted the original WebP and WOFF2 files and retained the font licenses in globals.css.
- Ported the design to Next.js with React, TypeScript and CSS Modules. Added shop, category, detail, cart, about and policy routes. Preserved known category and cart hash links and the existing local storage keys.
- Added labeled illustrations for the six sample styles and an optional image field. Recorded [desktop](docs/desktop.webp) and [mobile](docs/mobile.webp) views of the demo.

## 03 · Data and ordering

- Added a PostgreSQL migration, optional demonstration seed, read-only fallback catalog and server-side order inquiry endpoint. WhatsApp checkout requires a database and configured contact.
- No customer information, payment credentials or external messages were used in testing. The temporary local database is separate from hosted infrastructure.

## 04 · Verification

| Check | Result |
| --- | --- |
| Production build and TypeScript | Passed with Node 24 |
| PGlite migration and order tests | Passed, including invalid prices, duplicate lines, size and stock limits |
| Local PostgreSQL and HTTP | Valid two-unit inquiry returned 200 and a WhatsApp link with ₹1,598. A price mismatch returned 409. No message sent. |
| Chromium with demo and local PostgreSQL | Passed at 1440, 390 and 320 px. Checked filters, quantity, reload, removal, detail navigation, theme and layout width. |
| npm audit --omit=dev | No known vulnerabilities reported at test time |

## Remaining

Hosted database, real inventory and photos, verified policies and contact details, rate limiting, duplicate inquiry handling and deployment remain open. A protected admin dashboard, automatic stock updates and online payment processing are future work.

## 05 · Guest shopping

- Kept browsing, cart and checkout open to guests. Reserve authentication for future admin tools. Customer accounts are outside the launch plan.
- Added a rolling 30-day expiry on cart edits, migration for older carts and a clearable list of four recently viewed styles. Both use browser-local storage.
- Production build, guest browser test and demo smoke tests at 1440, 390 and 320 px passed. Live ordering still requires the database and verified phone configuration.

## 06 · Owner dashboard and inquiry lookup

- Built /admin with a single owner key, eight-hour server sessions, sign-out revocation and origin checks. Public browsing and checkout remain account-free.
- Added product search, publication, price and stock editing, archiving and restoration. Archived products remain on historical inquiry lines.
- Added a read-only inquiry list with reference search and pagination. An inquiry can exist before the customer sends the WhatsApp message. Confirmation, stock adjustment, payment and shipping remain manual.
- Production build and database tests passed. Chromium tested the dashboard on local PostgreSQL with restricted permissions, guest checkout through an intercepted WhatsApp link, reference lookup at 360 px, archived product rejection, restoration, unauthorized requests and session revocation. No messages were sent.
- See [admin preview](docs/admin.webp) and [setup](README.md#store-admin). Hosted deployment requires migration 002, database grants, an owner key and the public origin. The verified store WhatsApp number is still required for checkout.
