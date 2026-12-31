<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Mangal Seva / Mangal Hands)

- **Migrated from a React Router project.** Components keep react-router call conventions through `src/lib/router-compat.tsx`; import routing helpers from there in migrated code instead of rewriting call sites. Why: one shim keeps ~30 files working and type-checked.
- **Pages live in `src/routes/*` with their guards.** `ProtectedRoute` / `RoleBasedRoute` wrap the page inside the route's `component`. Why: mirrors the original access rules per page.
- **No edge functions.** Google Maps, MSG91 SMS and phone login run as server functions in `src/lib/*.functions.ts` with helpers in `*.server.ts`. Why: this stack deploys server logic with the app.
- **Google Maps server calls go through the connector gateway and need a signed-in user** (`geo.server.ts` + `requireSupabaseAuth` in `geo.functions.ts`); the browser only loads the map with the connector's browser key. Why: lookups are billed per call and the gateway key is not a Google key.
- **A booking's city link is set by the database** (`set_booking_city` matches `bookings.city` to `service_cities`); app code writes only city, state and postal_code. Why: later city-wise staff access relies on a link customers cannot change.
- **Phone login codes are checked only on the server** (`phone_verifications` has no client access); the browser gets a one-time session token after the code is confirmed. Why: the original kept a guessable password in browser code.
- **Online payments go through Razorpay orders the server creates and confirms** (`razorpay.server.ts` `startOrder` / `confirmOrder`, table `razorpay_orders`, webhook `/api/public/razorpay-webhook`). Amounts are computed on the server; only `razorpay_fulfil_order` (service role) marks a booking, advance or membership paid, and `set_booking_charge_status` decides a new booking's charge status. No simulated payment path. Why: the browser and webhook bodies cannot be trusted with money.
- **Booking texts need `ENABLE_BOOKING_SMS=true` in addition to an approved template; `ENABLE_REAL_SMS` switches only login codes.** Why: login SMS went live before the booking templates were approved.
- **MSG91 calls use the linked connector gateway; OTP uses its OTP template API and booking texts require an approved SMS template.** Never log provider response bodies or OTP request URLs. Why: gateway credentials are not provider keys, and responses/URLs can contain private codes.
- **Roles come from `user_roles` via `has_role` / `get_current_user_role`.** Catalogue, blog and billing writes are admin-only in the database. Why: the browser cannot be trusted with role checks.
- **Database rows are nullable where the schema is.** Local interfaces that hold query results use `| null` and handle it at the point of use. Why: strict TypeScript, no casts or `@ts-nocheck`.
- **Provider photos sit in a private bucket** and are shown through long-lived signed links created at upload. Why: public buckets are not allowed in this workspace.
- **Wallet balances move only through database functions** (`wallet_post_entry` and the admin/provider functions that call it), each writing a `wallet_ledger` row; app code never updates `provider_wallets` or booking commission fields directly. Why: every balance change must be auditable and tamper-proof.

- **KYC documents are separate from public provider profiles.** Store private file paths in owner/admin-only document rows and create short-lived signed links on authenticated clicks. Why: identity documents must never become publicly shareable profile fields.

- **Customer-facing service lists come from `serviceCatalogueQuery` in `src/lib/service-categories.ts`.** Homepage and booking read categories and services through it; admin screens invalidate it after changes. Why: one place decides which categories and services customers may see.

- **Staff roles live in `staff_members` (+ `staff_assignments` for areas), changed only through the Super Admin database functions.** The `admin` row in `user_roles` is written only by the staff trigger; app code never writes it. Why: one place decides who is staff, and an Admin cannot promote anyone.
- **Staff actions are recorded by database triggers into `activity_log`** (`record_activity` / `write_activity`); app code never writes to it. Why: the record must be complete and tamper-proof whatever screen made the change.
- **Staff permissions are decided in the database by `staff_can` (role) and `staff_area_match` (city/state/category)**, used by the staff read policies and by every `admin_*` action; `staffCan` / `dashboardSections` in `src/lib/staff.ts` only mirror them to hide what would be refused. Change both together. Why: a hidden button is not a permission.

