# Deploying Hassify CV on Vercel

Vercel spreads visitors across as many copies of the site as traffic needs and
replaces any copy that fails, so the site needs no load balancer of its own.
Things that must be shared between those copies (sign-in attempt limits,
sessions, data) live in Supabase.

## 1. Import the project

1. On vercel.com: **Add New → Project**, pick the `CareerForge.ai` repository.
2. Framework: **Next.js** (detected). Leave the build command as it is: it runs
   `npm run build`, which also applies database changes (`prisma migrate deploy`).
3. **Settings → Functions → Region**: pick the region closest to your Supabase
   project (Supabase → Project Settings → General shows it). Far apart, every
   page waits on the distance.

## 2. Environment variables

**Settings → Environment Variables**, for *Production*. Copy each one from your
`.env`; never commit them. All the names are in `.env.example`.

- `DATABASE_URL`: the **pooled** address (port `6543`) ending in
  `?pgbouncer=true&connection_limit=1`. Many copies of the site each opening
  several connections would otherwise run out of database connections.
- `DIRECT_URL`: the direct address (port `5432`), used only for database changes.
- `NEXT_PUBLIC_APP_URL`: your real `https://` address.
- Variables starting with `NEXT_PUBLIC_` are built into the pages: after
  changing one, **redeploy**.

## 3. Point the services at your domain

- **Vercel → Settings → Domains**: add your domain and follow the DNS steps.
- **Supabase → Authentication → URL Configuration**: Site URL = your domain;
  add `https://<your domain>/auth/confirm` to Redirect URLs.
- **SasPay** webhook: `https://<your domain>/api/billing/saspay/webhook`.

## 4. Check it

Sign up, sign in with Google, make a test payment, and open a CV export.
Errors show under **Vercel → your project → Logs**.
