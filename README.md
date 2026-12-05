# Digital Heroes

Digital Heroes is the web-to-print counter for six divisions: labels and stickers, race and event numbers, MTB boards, stamps, trophies, and laser-cut work.

A customer sets the size, material, quantity, and orientation, and the price updates with GST included. They design inside the print area or upload artwork, pay, and approve a proof. Staff pick the job up from quote through to production and download the print files. Customers keep the invoice. Print files stay with the production desk until a proof is approved.

## How to run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm test
```

The tests cover area pricing, volume breaks, preset prices, and bad configurations.

Copy `.env.example` to `.env.local` and fill in your own keys. `.env.local` stays on your machine.

## Test logins

| Role | Email | Password |
| --- | --- | --- |
| Customer | customer@digitalheroes.test | customer-test |
| Admin | admin@digitalheroes.test | admin-test |

New accounts need a lowercase email. The password needs 8 or more characters, with an uppercase letter, a lowercase letter, a number, and a symbol. The two test logins above are already created.

## Decisions

- Screens are in `src/app` and `src/components`. Server code is in `src/server`. Routes are in `src/app/api`. The database script is in `supabase/migrations`.
- Prices are in INR and include 18% GST. The calculator is `src/lib/pricing.ts`.
- There is no quote form. Saving a design makes a quote. Payment moves the job to proof and writes an invoice. Approving the proof moves it to production and unlocks the print files.
- Each division is one product. Size, material, orientation, and quantity are options, not separate products.
- Volume discount uses the highest break the quantity reaches: 100 (6%), 250 (12%), 500 (20%), 1000 (30%).
- The shop reads `src/lib/catalog.ts`. `src/domain` is the older pricing model used by the tests.
- On approval the server writes a print PDF, a plate PNG, and, when a spreadsheet has more than one row, a zip with one PDF per row.
- Sign-up, sign-in, and Google sign-in go through Supabase when the keys are set. A new account is a customer unless the email matches `ADMIN_EMAIL`.
- Orders, designs, invoices, and files go to Supabase. The buckets `artwork`, `proofs`, `print-files`, and `invoices` are private. Amounts are stored as paise. `.data/` is only a local fallback and is not committed.
- Stripe Checkout runs in test mode. The card on the payment screen is `5555 5555 5555 4444`, expiry `11/30`, CVC `737`. Nothing is charged. The success redirect marks the order paid.
- Each order stores an Xero ACCREC payload. The Xero API is not called.
- The gallery uses drawn samples for the six divisions.

## Schema

`supabase/migrations/0001_init.sql`

Pipeline: quote, ordered, artwork, proof, production, completed. Finished jobs are archived with `archived_at`. Buckets: `artwork`, `proofs`, `print-files`, `invoices`.

## Accounts already connected

Supabase is connected and `0001_init.sql` is applied. The app treats `admin@digitalheroes.test` as admin.

Stripe test keys are in `.env.local`. Checkout opens Stripe's test card form.

The live site is https://digital-heroes-alpha-orpin.vercel.app.
