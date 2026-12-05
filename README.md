# Digital Heroes

Web-to-print platform for six print divisions. Customers configure a job and see a GST-inclusive price immediately. Staff run the same job from quote to production.

The app lives in this `digital-heroes` folder.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm test
```

Pricing tests cover area pricing, volume breaks, preset prices, and rejected configurations.

## Decisions

The brief is silent on a few points. These are the choices the code follows.

- **Folders.** Screens live in `src/app` and `src/components`. Server logic lives in `src/server`. HTTP routes live in `src/app/api`. The Supabase schema lives in `supabase/migrations`.
- **Storefront.** The screens match the Polished Frontend Studio design: same layout, type, and colour, rebuilt in Next.js. Prices are INR and include 18% GST, from `src/lib/pricing.ts`.
- **What a quote is.** There is no quote-request form. Saving a design creates a `quote`. Payment moves it to `proof` and issues an invoice. Approving the proof moves it to `production` and unlocks print files.
- **One product, many sizes.** Each division has a parameter-driven product. Size, material, and quantity are configuration, not extra SKUs.
- **Volume discount.** The highest break the quantity reaches applies to the goods total. Breaks start at 100 (6%), 250 (12%), 500 (20%), and 1000 (30%).
- **Catalogue source.** The storefront reads `src/lib/catalog.ts`. `src/domain` is the earlier pricing model and is covered by the tests. The database `products.definition` column uses the same product shape when the SQL migration is applied.
- **Production files.** The server writes a print PDF, a plate PNG, and a CSV merge zip when a proof is approved. Customers can download the invoice. Print files are admin-only and stay locked until approval.
- **Accounts.** With the Supabase keys in `.env.local`, sign-up, sign-in, and Google sign-in use Supabase Auth. The session cookie still carries the Supabase user id and role. A new signup is a customer unless the email matches `ADMIN_EMAIL`. Without those keys, accounts stay in `.data/`.
- **Data.** With the Supabase keys set, orders, designs, invoices, and files are written to the Supabase tables and the private buckets `artwork`, `proofs`, `print-files`, and `invoices`. `.data/` is only the fallback when those keys are missing, and it is gitignored. Money is stored as integer paise. The SQL columns keep the `*_pence` names; `currency` is `INR`.
- **Payments.** Stripe Checkout is used only when test keys are present (`pk_test_` / `sk_test_`). Without those keys, checkout records a test payment and charges nothing. Do not add a live key or a bank account.
- **Xero.** Each order stores an ACCREC payload. The Xero API is not called.
- **Email.** A notice is always stored. Resend sends it only when `RESEND_API_KEY` and `EMAIL_FROM` are set.
- **Gallery.** The gallery shows drawn studio specimens so the page has real structure. Job photography can replace the drawings later.
- **Theme.** The interface stays on a warm paper ground. It does not follow the operating system into a dark theme.

## Test logins

| Role | Email | Password |
| --- | --- | --- |
| Customer | customer@digitalheroes.test | customer-test |
| Admin | admin@digitalheroes.test | admin-test |

## Schema

`supabase/migrations/0001_init.sql`

Pipeline: quote → ordered → artwork → proof → production → completed. Finished jobs are archived with `archived_at`, not a seventh status. Amounts are integer minor units in INR. Storage buckets in the migration are private: `artwork`, `proofs`, `print-files`, `invoices`.

## Still needs your accounts

The Supabase project is connected. Schema `0001_init.sql` is applied. Optional follow-up `0002_service_writes.sql` lets the server store `profiles.role = admin` for the test admin; the app already treats `admin@digitalheroes.test` as admin without it.

Stripe test keys are in `.env.local`. Checkout opens Stripe's sandbox card form and charges nothing. Do not replace them with a live key or add a bank account. `STRIPE_WEBHOOK_SECRET` is still empty; the success redirect marks the order paid.

Resend (`RESEND_API_KEY` and `EMAIL_FROM`) is optional. Notices are stored either way.

The public site is https://digital-heroes-alpha-orpin.vercel.app on the new Vercel account. Add that origin, and `https://digital-heroes-alpha-orpin.vercel.app/api/auth/callback`, to the Supabase Auth redirect allow list.
