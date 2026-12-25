# Ziloof Intelligence: database (Phase 1 draft, for review)

Nothing here has been run against the live Supabase project.

## Files, in order
1. `migrations/0001_schema.sql`: tables and constraints
2. `migrations/0002_security.sql`: grants, Row Level Security, audit
3. `migrations/0003_functions.sql`: import, reconciliation, corrections, manual entry, first-admin setup, reporting views
4. `migrations/0004_storage.sql`: private bucket for uploaded reports

## Who can do what
| Caller | Read | Write |
|---|---|---|
| Not signed in | nothing | nothing |
| Signed in, not a member | marketplace names only | nothing |
| Viewer | own organisation | nothing |
| Editor | own organisation | through the backend: import, corrections, manual entry |
| Admin | own organisation, plus audit log | through the backend: the above, plus reconciliation and members |

The browser role (`authenticated`) has SELECT only. Writes go through backend functions using `service_role`,
which bypasses RLS. So the backend must verify the user's sign-in token, and check role and organisation
for any table it writes directly. The database functions check the role themselves.

## Policies
- Every table in `public` has RLS on. Organisation data: members of that organisation can read.
- `audit_log`: admins only. `marketplaces`: any signed-in user.
- Storage `reports` bucket: members read files under their organisation's folder. No browser write policy;
  uploads will use signed URLs issued by the backend.
- `SECURITY DEFINER` functions have an empty `search_path`; execution is revoked from public and granted explicitly.
- `service_role` cannot change keyword figures, versions, decisions, corrections or the audit log directly, or delete history.

## Import rules
- Identical file: ignored. Identical row: unchanged.
- Same row with higher figures: updated, old version kept.
- Any lower figure, a different CPM replacing an earlier row, or a clash with manual work: held as pending and not counted.
- Row absent from a newer report: flagged, never removed.
- Totals use verified keyword rows, else a complete campaign summary, else keyword rows marked partial. Never both.

## Setup (only after approval)
Create the user in Supabase Authentication, turn off public sign-ups, run the migrations, then in the SQL editor:
`select private.bootstrap_admin('<admin email>', 'Ziloof');`

## Tests
On an empty throwaway Postgres 16: apply `tests/supabase_stub.sql`, then the migrations, then
`DATABASE_URL=... python tests/test_database.py`. All data in the tests is made up.

## Limits
- Tested on plain Postgres with a stand-in for Supabase's auth, roles and storage, not on Supabase itself.
  Storage policies are not exercised by the tests.
- Reversing a decision restores the state at that decision; reverse newer decisions on the same rows first.
- Members can read staged import rows.
- Not included yet: retention cleanup, backups, API sync logic.
