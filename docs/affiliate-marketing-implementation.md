# Libaas-e-Rahat Affiliate System — isolated implementation

Status: development branch only. This branch is not deployed to GitHub Pages and the migration has NOT been applied to Supabase.

## Confirmed business rules
- Commission rate: 5% (admin-adjustable later).
- Affiliate registration is open to customers with an email/password account.
- Every application starts as `pending`; only a store admin can approve, reject, or suspend it.
- Referral link/code is issued on registration but only approved partners can receive attribution.
- Attribution window: 30 days.
- Commission is created only when an attributed order changes to `delivered`.
- Commission basis: product subtotal less discount, excluding delivery fee; amounts are recorded in PKR.
- Payout methods: Easypaisa, JazzCash, or bank transfer.
- Existing storefront, checkout, order handling, admin access, and production database must remain untouched until owner approval.

## Existing integration facts verified
- Storefront checkout inserts into `public.store_orders`.
- Existing order statuses include `pending`, `confirmed`, `packed`, `shipped`, `delivered`, and `cancelled`.
- Store admin identity is represented by `public.store_admins`.
- Supabase Auth is already initialized in the storefront.
- The production project currently contains existing products, orders, admin users, and visitor data; no affiliate schema exists yet.

## Automated validation added
- A GitHub Actions workflow provisions a disposable PostgreSQL 16 database on each relevant branch update.
- A fixture creates only the minimal Supabase-compatible auth and store tables needed for the migration.
- Lifecycle SQL checks pending registration, approved referral attachment, immutable attribution, 5% commission calculation, unpaid cancellation reversal, partial and final payouts, paid-return recovery flags, and direct self-referral blocking.
- These tests use synthetic records only; they do not connect to or write to the production Supabase project.
- The test workflow still needs a successful run before this work can be described as database-tested.

## Implementation sequence
1. Review the additive migration and storefront changes in this branch.
2. Run the isolated PostgreSQL integration workflow and fix any failures.
3. Add authorization/RLS tests and mobile/browser checks with dedicated test accounts.
4. Review the diff and migration with the owner.
5. Only after a separate explicit approval: take a production backup, apply the migration, deploy the branch, and verify rollback readiness.

## Important deployment gate
Never apply `supabase/migrations/202612270001_affiliate_marketing.sql` to the connected production project, merge this branch into `main`, or publish it to GitHub Pages without a separate explicit approval from the owner.
