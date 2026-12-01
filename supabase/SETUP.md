# Supabase setup — no login

The app uses one shared set of deals with no authentication. Anyone with the project URL and publishable key can read, add, and edit these records, even if the web app is only run locally. This is the intentionally selected access model. Deletion is enabled by the separate delete migration below.

1. Keep NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.
2. In Supabase SQL Editor, run `supabase/migrations/202609180002_shared_deals.sql`. This file works for a fresh project or one where the earlier user-owned table was created. Existing rows are retained. Do not run the older migration manually afterward.
3. Start `npm run dev -- --webpack` and open http://localhost:3000. Google provider setup is not needed.
4. Use Add Brand Deal, or Import browser deals to copy the earlier localStorage records. Import skips existing IDs and leaves the browser copy unchanged.
5. Edit a deal and refresh to verify persistence. Saving requires a successful Supabase response.

The publishable key cannot create tables or apply migrations. Run the SQL in the dashboard. If switching from multiple user accounts with colliding deal IDs, the migration stops without changing data; resolve those IDs first.

## Enable deletion

Run `supabase/migrations/202609190002_allow_shared_deal_delete.sql` in SQL Editor after the shared-deals migration. The three-dot row menu includes Edit and Delete. Delete asks for confirmation and only removes the row from the dashboard after the database confirms deletion. Cancelling leaves the deal unchanged. Deletion uses the same shared, no-login access model.

If you rerun the earlier shared-deals migration, reapply the delete migration afterward because the earlier migration resets table grants.

## Instagram links

Run `supabase/migrations/202609190003_add_instagram_url.sql` in SQL Editor before saving Instagram links. Add or edit a deal and enter its optional HTTPS Instagram URL. Brand names with links open Instagram in a new tab. Empty fields are stored as NULL; existing records do not need links.

## Deliverables and notes

Run `supabase/migrations/202609190004_add_deliverables.sql` before saving the new form. Existing deals get empty deliverables and notes. Add/Edit supports up to 50 items, each with a type and quantity (1–999), and notes up to 5,000 characters. Clicking a row or its chevron expands the details; Instagram and action-menu clicks are independent. Check saving, refreshing, clearing all deliverables, and cancelling edits after applying the migration.

## Dashboard detail styling and contacts

Run `supabase/migrations/202609190005_add_brand_contact.sql` after the deliverables migration. Category, contact name, email, and WhatsApp number are optional and editable in Add/Edit. Use international phone format such as +491234567890. The WhatsApp button opens the contact without sending a message; Copy contact copies the stored details. The dashboard does not display brand avatars.

## Custom authentication (replaces Supabase Auth)

The app no longer uses Supabase Auth or the publishable key for data access. All reads/writes go through Next.js API routes (`app/api/**`) using the Supabase **service role key**, with ownership enforced in application code against a custom `public.app_users` table (email + bcrypt password hash). Sessions are our own signed JWT stored in an httpOnly cookie.

Run these migrations in order after the earlier ones:
- `202610040002_add_user_ownership_and_auth_rls.sql`
- `202610040003_scope_invoice_pdf_writes_to_owner.sql`
- `202610040004_profile_id_random_default.sql`
- `202610040005_create_app_users_and_reset_tokens.sql`
- `202610040006_repoint_user_id_to_app_users.sql`
- `202610050001_add_email_verification.sql`
- `202610060001_drop_email_verification.sql`
- `202610060002_drop_password_reset.sql`

Required `.env.local` additions (never prefix these with `NEXT_PUBLIC_`):
- `SUPABASE_SERVICE_ROLE_KEY` — from Supabase dashboard → Settings → API → service_role (secret) key.
- `AUTH_JWT_SECRET` — any long random string, used only to sign our session cookies.

Signup is open to anyone with an email/password (8-200 chars); a session is created immediately on signup or login. Every brand-new account also gets an empty profile row created automatically.

## Manager accounts and agency workspaces

Every account has `account_types`, an array holding one or both of `creator`/`manager`. Signing up a second time with the same email+password adds the other profile to the same account instead of creating a new one. A session acts as exactly one role at a time (chosen at login, or swapped via `/api/auth/switch-role` without logging out). Creators keep using the app exactly as before (`deals`, `outreach`, `invoices`, `profile`, all scoped by `user_id`). Manager accounts instead belong to one or more `workspaces` (agencies) via `workspace_members`, with `owner`/`manager`/`member` roles. An account acting only as a creator can never join a workspace, and the manager side of an account can never own creator records — this is enforced both in application code and by a database trigger on `workspace_members`.

Run these migrations in order after the earlier ones:
- `202610090002_add_account_type.sql`
- `202610090003_create_workspaces.sql`
- `202610220001_multi_role_accounts.sql`

Signing up as a manager also creates the agency's first workspace (named during signup) and adds the new account as its `owner`.

## Invoice signature

Run `202612010001_add_invoice_signature.sql` to add an optional `signatureImage` column (PNG/JPEG data URL, max 300,000 characters) to `profile` and `invoices`. Upload the signature once on the Profile page; every new invoice copies it into its own `signatureImage`, so saved invoices and their PDFs keep the signature they were created with.
