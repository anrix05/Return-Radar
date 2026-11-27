<div align="center">
  <img src="./public/logo.svg" alt="ReturnRadar — Track. Be Notified. Stay Covered." width="420" />
</div>

<p align="center">
  <strong>Never lose track of a return window or warranty again.</strong><br/>
  Add a purchase in under 15 seconds, keep invoices private, and get reminded before a deadline passes.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-App%20Router-24211F?style=flat-square" alt="Next.js App Router" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-24211F?style=flat-square" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-E85D3F?style=flat-square" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS%20%2B%20Storage-4E9F6E?style=flat-square" alt="Supabase" />
  <img src="https://img.shields.io/badge/Tests-29%20Passing-4E9F6E?style=flat-square" alt="Vitest" />
</p>

---

## Why ReturnRadar

People buy electronics, appliances, and fashion online, then the 7-day replacement window quietly closes—or a warranty claim fails months later because the invoice PDF is buried in email. ReturnRadar is built around two rules:

1. **Returns first** — Short return and replacement windows stay at the top of your dashboard.
2. **15-second capture** — Product name, seller, price, and date, with optional seller policy suggestions and invoice upload.

---

## Core Features

| Area | What's Included |
| :--- | :--- |
| **Authentication** | Email + Password and Google OAuth via Supabase Auth, automatic profile creation trigger |
| **15s Purchase Capture** | Add/edit purchases in INR (stored as exact integer `paise`), auto-fetched product thumbnail + smart icon fallback |
| **Policy Presets** | Provisional seller policy suggestions (Amazon India, Flipkart, Myntra, Croma) with official policy links and Order / Delivery / Custom date basis |
| **Private Invoice Vault** | Upload JPG, PNG, WebP, or PDF (up to 10 MB) with server-side magic-byte signature validation, private Supabase Storage, and 60-second signed URLs |
| **Dashboard & Search** | Needs Attention ordering, accurate active/warranty/expiring-soon stats, live search by product or seller, filter chips, and sorting |
| **Automated Reminders** | Timezone-aware 9:00 AM alerts via Resend (email) and Web Push (VAPID + Service Worker), atomic `FOR UPDATE SKIP LOCKED` claiming every 15 minutes |
| **Account Control** | Customizable timezone & reminder days, plus full account deletion requiring recent authentication and cleaning up all Storage files and DB rows |

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `lucide-react`, React Hook Form, Zod, TanStack Query
- **Backend & Data**: Supabase Postgres (RLS on every table), Supabase Auth, Private Supabase Storage, Edge Functions (Deno), `pg_cron` + `pg_net`
- **Notifications**: Resend (email) & Web Push (`web-push` + Service Worker)
- **Testing**: Vitest (unit tests + live Supabase RLS, Storage, RPC, and account deletion tests)
- **Hosting**: Vercel + Supabase

---

## Local Development Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` (never commit `.env.local`):

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Account deletion, admin preset updates, and live DB tests |
| `VAPID_PUBLIC_KEY` | Server / Public API | Served to authenticated browsers via `/api/push/subscribe` |
| `VAPID_PRIVATE_KEY` | Edge Function only | Signing Web Push payloads |
| `RESEND_API_KEY` | Edge Function only | Sending 9:00 AM reminder emails |
| `APP_URL` | Server / Edge Function | Base URL for email links (`http://localhost:3000` locally) |
| `GOOGLE_CSE_API_KEY` | Server-only (optional) | Google Custom Search API key for product thumbnails |
| `GOOGLE_CSE_CX` | Server-only (optional) | Programmable Search Engine ID (`cx`) |
| `ADMIN_EMAILS` | Server-only (optional) | Comma-separated emails allowed to `POST /api/presets` |

### 3. Start the dev server
```bash
npm run dev
```

---

## Database Migrations (Supabase)

Apply all migrations in `supabase/migrations/` in order via Supabase CLI (`npx supabase db push`) or the Supabase Dashboard **SQL Editor**:

1. `20261127000001_initial_schema.sql` — Enums, 7 tables, `handle_new_user()` profile trigger, RLS policies
2. `20261127000002_grant_authenticated_privileges.sql` — `authenticated` table grants
3. `20261127000003_phase2_presets_and_rpc.sql` — `policy_presets` schema + 9 initial provisional presets, `deadlines` provenance columns, atomic `create_purchase_with_deadlines` & `update_purchase_with_deadlines` RPCs
4. `20261127000004_grant_service_role_privileges.sql` — `service_role` table grants
5. `20261127000005_phase3_documents_storage.sql` — Private `documents` bucket (10 MB, JPG/PNG/WebP/PDF) + Storage RLS policies
6. `20261127000006_phase5_reminders_and_cron.sql` — Reminder retry columns + `claim_due_reminders` RPC (`FOR UPDATE SKIP LOCKED`)
7. `20261128000001_add_purchase_image_url.sql` — `image_url` column on `purchases`

---

## Edge Function & 15-Minute Cron Setup

1. **Generate VAPID keys** (once):
   ```bash
   npx web-push generate-vapid-keys
   ```
2. **Set Edge Function secrets & deploy `send-reminders`**:
   ```bash
   npx supabase secrets set RESEND_API_KEY=... VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:alerts@yourdomain.com APP_URL=https://your-app.vercel.app
   npx supabase functions deploy send-reminders
   ```
3. **Schedule `pg_cron`** (enable `pg_cron` and `pg_net` in Supabase Dashboard → **Database** → **Extensions**):
   ```sql
   select cron.schedule(
     'send-reminders-every-15m',
     '*/15 * * * *',
     $$
     select net.http_post(
       url := 'https://<PROJECT_REF>.supabase.co/functions/v1/send-reminders',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'Authorization', 'Bearer <SERVICE_ROLE_KEY>'
       ),
       body := '{}'::jsonb
     );
     $$
   );
   ```

---

## Testing & Build

```bash
# Unit tests
npx vitest run tests/money.test.ts tests/deadlines.test.ts tests/file-validation.test.ts tests/dashboard.test.ts tests/reminders.test.ts

# Full suite including live Supabase RLS, Storage, RPC, and Account Deletion tests
$env:RUN_RLS_TESTS="1"; $env:RUN_DB_TESTS="1"; npx vitest run

# Typecheck, Lint & Production Build
npx tsc --noEmit
npm run lint
npx next build --webpack
```

---

## Deploying to Vercel

1. Push to GitHub and import the repository in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PUBLIC_KEY`, and `APP_URL` in Vercel Environment Variables.
3. Add `https://your-domain.com/auth/callback` to Supabase Dashboard → **Authentication** → **URL Configuration** → **Redirect URLs**.
