# Forma

**Everyday, considered.** Forma is a full-stack e-commerce cart and checkout application built for Zetwerk's Software Development Intern assignment (B). It focuses on a complete, dependable shopping flow, with a clean responsive interface and secure customer and administrator experiences.

> Payment processing is intentionally out of scope. Placing an order creates a database record and updates inventory; no money is collected.

## Features

| Assignment requirements | Implementation |
| --- | --- |
| Product listing and details | Searchable catalog, category filters, price sorting, dedicated product detail route |
| Add/update/remove cart items | Account-specific persistent cart, quantity controls, stock checks |
| Dynamic cart total | Server-computed item subtotals, shipping and total; amounts stored as integer paise |
| Checkout | Validated Indian delivery address, atomic order transaction, duplicate-submit protection |
| Order summary | Order number, line-item price snapshots, delivery details, order status and order history |

Additional features:

- Dedicated customer sign-up and sign-in pages; browser session via JWT in an HTTP-only, SameSite cookie.
- Administrator-only dashboard and APIs: catalog CRUD (archive/restore rather than destructive deletion), inventory, customer order review, and forward-only order status updates.
- Responsive storefront, Lucide-React icons, locally bundled WebP editorial assets, loading/empty/error states and keyboard focus treatments.
- Seed script for six fictional products and one administrator. Seed reruns do not reset inventory or existing accounts.
- GitHub Actions CI for lint, unit tests and production build.

See [TESTING.md](TESTING.md) for local verification results and [ASSETS.md](ASSETS.md) for visual asset provenance.

## Stack

React 19, Vite, React Router, Tailwind CSS and custom responsive styles, Lucide-React, Node.js, Express, MongoDB, Mongoose, Zod, bcryptjs, JSON Web Tokens, Supertest and Node's native test runner.

## Architecture

```text
Browser (React/Vite)
       | same-origin REST /api
       v
Express application
       | validation / authentication / role authorization
       v
MongoDB Atlas (persistent replica set)
       | users / products / carts / orders
```

For local development Vite proxies API requests to Express on port 5000. In the recommended production topology Express also serves Vite's compiled static assets and handles React Router's SPA fallback. This avoids third-party-cookie and cross-origin credential complications.

### Data models

- **User:** normalized unique email, bcrypt password hash, customer/admin role.
- **Product:** unique SKU, name, description, category, integer price in paise, stock, image, visibility and featured flags.
- **Cart:** one per user, embedded product references and quantity, optimistic concurrency.
- **Order:** owner, unique order number, unique per-user idempotency key, immutable purchase-time item names/prices/images, shipping address, computed totals and status.

### Checkout consistency

The browser submits shipping information and an idempotency key, not an order total. The API rereads the customer's cart and current product information, validates availability, performs conditional stock decrements, creates the order and clears the cart within a MongoDB transaction. A failed order rolls back inventory changes. The unique idempotency index prevents repeat requests from creating duplicate orders. Concurrent checkout is checked against actual stock.

A MongoDB replica set (including Atlas) is **required** for transactions. A standalone local MongoDB instance is not sufficient.

Delivery fee: ₹99 below ₹1,500; free from ₹1,500. Empty carts have zero totals. Quantities are capped at 20 per SKU.

## Folder layout

```text
forma-commerce/
  client/
    public/images/        # Original generated, locally bundled WebP assets
    src/
      components/         # Shared UI, layout, product cards
      pages/              # Storefront, auth, cart/checkout, orders, admin
      api.js              # Typed HTTP errors and request helpers
      store.jsx           # Session/cart context and notifications
      styles.css          # Responsive design system
    vite.config.js
  server/
    src/
      lib/                # Validation, auth, pricing, error handling
      models/             # Mongoose schemas
      routes/             # Auth, products, carts, orders, admin
      app.js              # Express configuration
      index.js            # Database startup / shutdown
      seed.js
    test/                 # Unit and database-backed integration tests
    .env.example
  .github/workflows/ci.yml
  package.json
  package-lock.json
  render.yaml
  vercel.example.json     # Optional split-deployment template
```

## 1. Local setup (Windows PowerShell)

Install [Node.js](https://nodejs.org/) 22 or 24 and [Git](https://git-scm.com/). Use the repository root, not the individual client or server directories.

```powershell
node --version
npm --version
npm ci
Copy-Item server/.env.example server/.env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

### Create a MongoDB Atlas development database

1. Create an Atlas account at https://www.mongodb.com/atlas.
2. Create a project and Free cluster (formerly M0). Choose a nearby region.
3. Under Database Access create a **database user** (different from your Atlas login) with read/write access to the intended database(s). Use a strong password.
4. Under Network Access add your current public IP. Do not use an unrestricted IP rule permanently.
5. On the cluster, choose Connect → Drivers → Node.js and copy the connection string.
6. Replace <password> with your database-user password (URI-encode special characters). Include the database name `forma_dev` before the query string, for example:

```dotenv
MONGODB_URI=mongodb+srv://YOUR_DB_USER:YOUR_ENCODED_DB_PASSWORD@YOUR_CLUSTER.mongodb.net/forma_dev?retryWrites=true&w=majority
```

Edit `server/.env` — **do not commit this file**:

```dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=YOUR_ATLAS_DEVELOPMENT_URI
JWT_SECRET=YOUR_GENERATED_SECRET
APP_ORIGIN=http://localhost:5173,http://localhost:5000
ADMIN_NAME=Store Administrator
ADMIN_EMAIL=YOUR_PRIVATE_ADMIN_EMAIL
ADMIN_PASSWORD=YOUR_STRONG_ADMIN_PASSWORD
```

Use a real email format and an admin password of at least 12 characters. The administrator is provisioned by the seed script, never by public signup.

```powershell
npm run seed
npm run dev
```

Visit **http://localhost:5173**. API health: http://localhost:5000/api/health.

If you already have a local single-node replica set instead of Atlas, use its replica-set URI such as `mongodb://127.0.0.1:27017/forma_dev?replicaSet=rs0`.

## 2. Test locally

In a second terminal at the repository root:

```powershell
npm run lint
npm test
npm run build
```

Run the real database integration tests with access to a replica set. They use a freshly generated, isolated database and drop only that test database when finished. The database user must be permitted to create/drop that dedicated test database. Never run against restricted production credentials.

```powershell
$env:TEST_MONGODB_URI = "YOUR_ATLAS_TEST_URI_OR_LOCAL_REPLICA_SET_URI"
npm run test:integration
Remove-Item Env:TEST_MONGODB_URI
```

If TEST_MONGODB_URI is not set, database integration tests are skipped. Unit tests do not require a database.

### Sample manual usage

1. Browse the home page and select Shop all. Filter by category and try searching for "mug".
2. Open Arc Ceramic Mug. Add it to the bag. If you are a guest, create an account or sign in, then return to the product and add it.
3. Add a quantity of 1: subtotal ₹799 + ₹99 delivery = ₹898.
4. Increase quantity to 2: subtotal ₹1,598, delivery free, total ₹1,598. Add/remove another item.
5. Sign out and sign back in. Verify that the bag persists.
6. Checkout with a test full name, an email address, a 10-digit phone number, a valid Indian PIN code (e.g. 560001), city, state and address.
7. Place the order. Verify the order number, amount, shipping details, empty cart, and My orders history.
8. Try /admin as a normal user: access is denied. Sign out and use /admin/signin with the seeded administrator account.
9. In the admin dashboard, review orders, move one from Placed to Processing, and add/edit a product's details or stock.
10. Open the storefront in mobile browser mode (390px), tablet mode (768px) and desktop (1440px). Check navigation, catalog, cart and checkout.

For a local production-build smoke test, stop the dev servers, then run:

```powershell
npm run build
npm start
```

Open http://localhost:5000. This uses the development .env for local cookie settings.

## 3. GitHub repository setup and push

Create an empty repository on GitHub (for example, `zetwerk-forma-commerce`). Do not initialize its README if pushing this existing project.

From the directory containing both client and server:

```powershell
git init
git branch -M main
git add .gitignore .github client server package.json package-lock.json README.md TESTING.md ASSETS.md render.yaml vercel.example.json
git status --short
git diff --cached --stat
git commit -m "feat: implement Forma e-commerce cart and checkout"
git remote add origin https://github.com/YOUR_USERNAME/zetwerk-forma-commerce.git
git push -u origin main
```

Before committing, verify `server/.env`, `node_modules` and `client/dist` are not staged. The tracked `server/.env.example` is safe. Do not commit passwords, JWT secrets or real customer information. A public repository is easiest for review; for a private repository grant the evaluator access.

To check later:

```powershell
git status
git remote -v
```

## 4. Deploy (recommended: Render + MongoDB Atlas)

Use a **single Render Web Service** for both React and Express; MongoDB Atlas provides persistent storage. This is simpler and more reliable for same-origin cookie authentication than separating the frontend and API domains. A single live URL meets the assignment's deployment requirement. The code also includes an optional Vercel reverse-proxy template below.

### Seed the production database once

Use the same Atlas cluster but a separate database named `forma` (not `forma_dev`). For better isolation use a separate database user scoped to the production database.

1. Back up local development settings:
   ```powershell
   Copy-Item server/.env server/.env.dev-backup
   ```
2. Edit `server/.env` so MONGODB_URI points to `forma` and set a different strong private admin password/email if desired. Leave development NODE_ENV for this local seed.
3. Run `npm run seed`, then restore the development file:
   ```powershell
   npm run seed
   Copy-Item server/.env.dev-backup server/.env -Force
   Remove-Item server/.env.dev-backup
   ```
4. Copy the production MongoDB URI securely for Render. Don't publish the admin credentials.

### Create the Render service

1. Open https://dashboard.render.com/ and connect your GitHub repository.
2. New → Web Service → select repository.
3. Use these settings:

   | Setting | Value |
   | --- | --- |
   | Name | forma-commerce (or another available name) |
   | Language / Runtime | Node |
   | Branch | main |
   | Root Directory | Leave empty (repository root) |
   | Build Command | `npm ci --include=dev && npm run build` |
   | Start Command | `npm start` |
   | Instance type | Free for assessment/testing, if available |
   | Health Check Path | `/api/health` |

4. Add the following environment variables in Render's dashboard (not to GitHub).

   | Name | Value |
   | --- | --- |
   | NODE_ENV | production |
   | MONGODB_URI | Production Atlas URI containing `/forma` |
   | JWT_SECRET | Fresh random secret (64+ hex characters recommended) |
   | APP_ORIGIN | Your exact Render HTTPS origin, e.g. https://forma-commerce.onrender.com |

   Render supplies PORT automatically and normally also RENDER_EXTERNAL_URL. The server binds to 0.0.0.0 and uses that provided port. Do not set development PORT or ADMIN_PASSWORD in Render; seeding was done locally. If the public URL is not assigned yet, set APP_ORIGIN as soon as it appears. Alternatively use the supplied render.yaml in a Render Blueprint.

5. Deploy. In Render's service details, use Connect → Outbound to copy the region's outbound IP ranges and add each CIDR in Atlas Network Access. This enables the application to connect without exposing Atlas to every IP. If the initial deploy fails due to the network access list, add the ranges then trigger Manual Deploy → Deploy latest commit.
6. After the service is live, open its URL and `/api/health` (should return `{"status":"ok"}`). Run the sample shopping flow again against the deployed site. Verify sign-in, cart persistence and admin access from a separate browser session.
7. Submit the actual Render HTTPS URL and your actual GitHub repository URL.

Render Free services can sleep when inactive, causing a cold start. Atlas data is external and survives Render restarts. Free tiers are suitable for assignment demos, not a high-availability production SLA.

### Optional: Vercel frontend + Render API

The one-service Render setup is sufficient and recommended. If you explicitly want a Vercel frontend:

1. Keep Render deployed as above.
2. Copy `vercel.example.json` to `vercel.json` at repository root and replace the placeholder with the actual Render hostname. The first rewrite proxies /api requests to Render; the second supports SPA navigation. Do not rewrite API requests to index.html.
3. Commit/push the new configuration.
4. In Vercel, import the repository, use root directory (repo root), framework preset Vite or Other, install command `npm ci`, build command `npm run build`, output directory `client/dist`.
5. Add the exact stable Vercel HTTPS URL to Render APP_ORIGIN as a comma-separated allowed origin, keeping the Render URL. Redeploy Render.
6. Verify sign-up, sign-in, refresh, checkout, and cookies on the Vercel origin before submitting it. Preview deployment URLs are not automatically permitted. If proxy/cookie behavior fails, use the tested single-domain Render architecture.

Official references:
- https://render.com/docs/deploy-node-express-app
- https://render.com/docs/configure-environment-variables
- https://render.com/docs/outbound-ip-addresses
- https://render.com/docs/free
- https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/
- https://www.mongodb.com/docs/atlas/troubleshoot-connection/
- https://vercel.com/docs/routing/rewrites

## API overview

All JSON requests use relative `/api` URLs. Authentication is cookie-based; customer endpoints require a session, admin APIs also enforce role on the server.

| Method | Route | Access |
| --- | --- | --- |
| GET | /api/health | Public |
| GET | /api/products, /api/products/:id | Public |
| POST | /api/auth/signup, /api/auth/signin, /api/auth/signout | Public |
| GET | /api/auth/me | Authenticated |
| GET | /api/cart | Authenticated |
| POST | /api/cart/items | Authenticated |
| PATCH, DELETE | /api/cart/items/:id | Authenticated |
| GET | /api/orders, /api/orders/:id | Owner |
| POST | /api/orders | Authenticated |
| GET | /api/admin/overview, /api/admin/products, /api/admin/orders | Admin |
| POST | /api/admin/products | Admin |
| PUT, DELETE | /api/admin/products/:id | Admin |
| PATCH | /api/admin/orders/:id | Admin |

Example cart add payload: `{"productId":"<MongoDB product ID>","quantity":1}`. Updating quantity to zero removes the row. Checkout uses `{"shipping":{"name":"...","email":"...","phone":"...","address":"...","city":"...","state":"...","postalCode":"..."},"idempotencyKey":"<UUID>"}`.

## Security and scope notes

- Cookie is HTTP-only, SameSite=Lax, Secure in production; JWT verification restricts algorithm, issuer and audience. Server loads role from MongoDB and never trusts a role sent by a customer.
- Requests are schema-validated, rate-limited, body-size limited, and checked against allowed origins for writes; Helmet adds security headers. Errors use appropriate HTTP status codes.
- Customers only access their own carts and orders. Archived products remain recorded for historical orders.
- Input values and catalog images are demo data. Checkout is limited to Indian addresses; no payment, real fulfillment, tax invoicing, email verification, password reset or account recovery is implemented.
- Free-tier hosting and in-memory rate-limit counters are not suitable for a large multi-instance store without further hardening. An actual commercial deployment should add shared rate-limit storage, security monitoring, backups, verified pricing/tax policy, email flows and stricter administrative audit logging.
- Product images and the main banner are original AI-generated demo photography, optimized into bundled WebP images; no external image service is required.

## Assignment submission checklist

- [ ] Run local and deployed shopping flow.
- [ ] Check signup, login, cart persistence and order summary.
- [ ] Verify customer cannot access admin API/dashboard.
- [ ] Confirm GitHub README and lockfile present.
- [ ] Ensure GitHub repository contains no real secrets.
- [ ] Submit deployed HTTPS URL and GitHub repository link before deadline.
- [ ] If admin access is requested, provide a temporary password privately, not in README or repository, and change/disable it after review.
