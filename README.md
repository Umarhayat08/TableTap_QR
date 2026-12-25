# TableTap QR — Multi-Tenant Restaurant QR Ordering & Kitchen SaaS

A production-ready, multi-tenant Restaurant QR Ordering & Kitchen Management SaaS inspired by the **Restaurant QR Playbook** workflow.

## Core Features (All 8 Playbook Jobs)
1. **Multi-Tenant Architecture**: Strict `restaurantId` isolation across menus, tables, orders, inventory, alerts, and analytics. Default currency `PKR` (configurable per restaurant).
2. **Guest Table QR Menu (`/r/[slug]/table/[tableNumber]`)**: Mobile-first menu with categories, availability status, cart drawer, order notes, optional WhatsApp opt-in, and ability to add items to an active table session.
3. **Kitchen Display System (`/dashboard/kitchen`)**: Real-time SSE ticket board (`New`, `Preparing`, `Ready`) with live elapsed timers, dish notes, one-tap status buttons, and optional audio chime.
4. **Live Guest Order Status**: Guests see real-time updates (`New -> Preparing -> Ready -> Served`) via SSE without refreshing.
5. **Call Waiter & Request Bill**: Persistent guest buttons triggering instant alerts on `/dashboard/alerts` with `Acknowledge` and `Resolve` actions.
6. **Direct-to-Restaurant Payments**: Tracks `Unpaid`, `Paid (Cash)`, `Paid (Card)`, and `Paid (QR / Raast / Bank / JazzCash / Easypaisa)`. Owners upload their own payment QR & account details.
7. **Owner Admin Dashboard (`/dashboard`)**: Today's sales, order count, open tables, top 5 dishes, busiest hours, monthly CSV export, Menu CRUD + one-click Out-of-Stock toggle, Table Manager + printable PDF QR table tents, and Stock/Inventory tracking.
8. **WhatsApp & Webhook Automation**: Outbound webhooks for New Order, Closing Day Summary, and Opt-in Post-Meal Feedback + Meta WhatsApp Business Cloud API adapter (`src/lib/whatsapp.ts`) + Guest Rating page (`/r/[slug]/feedback/[orderId]`).

---

## Local Setup

### 1. Environment Variables
```bash
cp .env.example .env
```
Update `JWT_SECRET` and `DATABASE_URL` as needed.

### 2. Start PostgreSQL & App with Docker Compose
```bash
docker compose up -d postgres
```

### 3. Install Dependencies, Push Schema & Seed Demo Data
```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo Credentials ("Chai & Karahi House")
- **Owner**: `owner@chaikarahi.pk` / `demo1234`
- **Kitchen**: `kitchen@chaikarahi.pk` / `demo1234`
- **Waiter**: `waiter@chaikarahi.pk` / `demo1234`
- **Demo Guest Menu**: `/r/chai-karahi-house/table/1`

---

## VPS Deployment with HTTPS (Docker + Caddy)

1. Provision a Linux VPS (Ubuntu 24.04) with Docker & Docker Compose installed.
2. Point your domain (`orders.yourdomain.com`) A-record to the VPS IP.
3. Clone the repo and create `.env` with production `JWT_SECRET` (`openssl rand -base64 32`) and `NEXT_PUBLIC_APP_URL=https://orders.yourdomain.com`.
4. Start the stack:
   ```bash
   docker compose up -d --build
   docker compose exec app npx prisma db push
   docker compose exec app npm run db:seed
   ```
5. Install Caddy for automatic Let's Encrypt HTTPS:
   ```caddyfile
   orders.yourdomain.com {
       reverse_proxy localhost:3000
   }
   ```
   Run `sudo systemctl reload caddy`.

---

## Nightly PostgreSQL Backup & Restore

### Nightly Automated Backup (Cron)
Add to `crontab -e` to run daily at 3:00 AM and keep 14 days of backups:
```cron
0 3 * * * docker exec tabletap-postgres pg_dump -U tabletap tabletap_db | gzip > /var/backups/tabletap-$(date +\%F).sql.gz
15 3 * * * find /var/backups -name "tabletap-*.sql.gz" -mtime +14 -delete
```

### Restore from Backup
```bash
gunzip -c /var/backups/tabletap-2026-12-25.sql.gz | docker exec -i tabletap-postgres psql -U tabletap -d tabletap_db
```
