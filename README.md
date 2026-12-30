# Bazar Zroort
**Tagline:** Har Zaroorat, Ek Hi Jagah
**Email:** bazarzroort@gmail.com
**Colors:** Navy `#0B2545`, Orange `#F28C28`, White `#FFFFFF`

This project runs on **free infrastructure**: Cloudflare Pages + Pages Functions (Workers) + D1 (SQLite) + R2 (images), with source on GitHub.

> Free does **not** mean unlimited. See `docs/PLAN.md` for exact free limits and what happens at limits. No paid service is activated by this code.

---

## What is built so far (Phase 1 foundation + core API + DB schema)

- Branded responsive website (`public/`): Home, Shop, Product, Cart, Checkout, Order Confirmation, Digital Services, AI Tools, Mobile Apps, Courses, Business Solutions, About, Contact, Privacy, Terms, Shipping, Return policies.
- Cart (browser localStorage) and checkout form with COD / Bank / Easypaisa / JazzCash.
- Admin Panel base at `/admin/` (login + dashboard shell). Passwords are hashed with PBKDF2; sessions stored in D1 with HttpOnly cookies.
- Cloudflare D1 database schema (`migrations/0001_init.sql`) and safe seed data (`migrations/0002_seed.sql` — clearly labelled **own** sample products and **editable example** shipping defaults, never fake HHC data).
- Server APIs (`functions/api/`):
  - Public settings, products, product detail (never exposes `original_hhc_id` or `supplier_cost` to customers), order placement (server-side price + shipping calculation + immutable price snapshots), order lookup, contact.
  - Admin login, logout, `me`, `stats`, `settings`, `categories`, secure `setup`.

## What is NOT finished yet (roadmap phases 2–8)
Admin full CRUD screens for products/orders/shipping/profit, HHC API connector (requires official HHC API docs + credentials), WhatsApp Bulk Post Manager UI, customer accounts, and remaining admin modules are scheduled in `docs/PLAN.md`. Old orders keep their saved snapshots so future price changes never alter history.

---

## Deployment steps (simple, non-technical steps)

### 1) Put the code on GitHub (free)
1. Create a free GitHub account (or sign in).
2. Create a **new private repository** named `bazar-zroort`.
3. On your computer, install **Git** and **Node.js (LTS)** (both free).
4. Open a terminal in this project folder and run:
   ```bash
   git init
   git add .
   git commit -m "Bazar Zroort initial foundation"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/bazar-zroort.git
   git push -u origin main
   ```

### 2) Create a free Cloudflare D1 database
1. Log in to Cloudflare Dashboard (free account, no card needed for free tier).
2. Go to **Storage & Databases → D1 → Create database**.
3. Name it `bazar-zroort-db`. Copy its **Database ID**.
4. Open `wrangler.toml` in this project and replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` with that ID.
5. Create a free R2 bucket for images:
   - Go to **R2 Object Storage → Create bucket** → name `bazar-zroort-media`.
   - (R2 free tier is 10 GB storage + monthly operation allowances; check R2 billing page to confirm you stay on free tier — Cloudflare may ask to enable R2 with a payment method on file even when usage is free. If you prefer not to add a card, images can first be uploaded to GitHub repo `/public/assets/img/` instead.)

### 3) Connect to Cloudflare Pages (free)
1. In Cloudflare Dashboard go to **Workers & Pages → Create → Pages → Connect to Git**.
2. Select your `bazar-zroort` repo.
3. **Build settings:**
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: `public`
4. Click **Save and Deploy**. You will get a free subdomain like `https://bazar-zroort.pages.dev`.

### 4) Bind D1 and R2 and set Secrets in Cloudflare
In Cloudflare Dashboard → your Pages project → **Settings → Bindings / Functions**:
- **D1 database binding:** Variable name `DB`, value `bazar-zroort-db`.
- **R2 bucket binding:** Variable name `MEDIA`, value `bazar-zroort-media`.
- **Environment variables / Secrets (Production):**
  - `ADMIN_SETUP_TOKEN` = a long random secret you choose (for initial admin creation only).
  - Later (Phase 5): `HHC_APP_KEY` and `HHC_REGISTERED_URL` as secrets (never put in frontend).

After changing bindings/secrets, redeploy once from the **Deployments** tab so they apply.

### 5) Create the database tables and sample data
Run using Wrangler (free CLI, installed via `npm install` in the project folder):
```bash
npm install
npx wrangler login
npm run db:migrate:prod
npm run db:seed:prod
```

### 6) Create your first Admin account (secure — no hardcoded password)
After deploying and setting `ADMIN_SETUP_TOKEN`, run this once from your computer (replace values):
```bash
curl -X POST https://YOUR-SUBDOMAIN.pages.dev/api/admin/setup \
  -H "Content-Type: application/json" \
  -d "{\"token\":\"YOUR_ADMIN_SETUP_TOKEN\",\"name\":\"Owner\",\"email\":\"bazarzroort@gmail.com\",\"password\":\"CHOOSE_A_STRONG_PASSWORD\"}"
```
(Windows PowerShell: use `Invoke-RestMethod` with a hashtable body if `curl` aliases cause issues.)
Then go to `https://YOUR-SUBDOMAIN.pages.dev/admin/` and log in.
**After creating the admin**, remove `ADMIN_SETUP_TOKEN` from Production env vars (or keep it secret) so nobody else can create admins. Do not share it.

---

## HHC Integration rules (Phase 5)
- Base URL configured: `https://api.hhcdropshipping.com/api`.
- **No endpoints/fields are invented.** Live HHC calls will be enabled only after you share the official HHC API documentation and credentials.
- `HHC_APP_KEY` stays on the server (Cloudflare secret). Never in frontend JS.
- Test mode is ON by default (`hhc_test_mode = 1`) — **no real customer orders are submitted to HHC during testing**.
- Every HHC product gets a permanent `BZ-` code (e.g., `BZ-10001`) mapped to its original HHC ID. Customers only see the `BZ-` code. Own products have `BZ-` codes too and never have an HHC ID or get sent to HHC.

## Backup & maintenance (simple)
- **Code:** on GitHub (every push is backed up). Redeploys do **not** wipe D1 data.
- **Database:** download a backup periodically using:
  ```bash
  npx wrangler d1 export bazar-zroort-db --remote --output=backup-bazar-zroort.sql
  ```
  (D1 Free also has 7-day Time Travel point-in-time recovery.)
- **Settings/profit/shipping changes:** saved in `settings` and `shipping_rules` tables in D1 — they persist across redeployments.

## Phase plan
See `docs/PLAN.md` for the complete architecture, verified free-plan limits, database design, Admin Panel menu map, and development phases.
