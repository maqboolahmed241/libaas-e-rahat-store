# Affiliate pre-deployment validation

- CI uses a disposable PostgreSQL 16 database; it does not touch production Supabase.
- Validate partner registration, manual approval, referral capture, self-referral blocking, 30-day attribution, delivery-only commission, returns/refunds, partial and full payouts, and row-level security.
- Existing `store_admins` members retain the store order-status RPC permission; only owner/admin may manage Affiliate financial records.
- Production migration and GitHub PR merge remain blocked pending explicit owner approval.
- Live two-device checkout testing still requires a separate Supabase test project or production migration approval; do not test against live production data without approval.
