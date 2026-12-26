# Phone Login, One-Time Admin Bootstrap & Owner Handover (Brick 04)

## 1. Phone Normalization & Roles
- Login for admins and online customers uses **Ethiopian mobile phone + password only** (no email or private admin notes on customer profiles).
- Accepted mobile formats normalize to canonical `+251[79]XXXXXXXX`:
  - `0911223344`, `911223344`, `251911223344`, `+251911223344` → `+251911223344`
  - `0711223344`, `711223344`, `251711223344`, `+251711223344` → `+251711223344`
- Roles begin with **`admin`** and **`customer`** only. Customers cannot promote themselves (`app_identities` RLS denies client `INSERT`/`UPDATE`/`DELETE`, and API routes enforce server-verified role checks).

---

## 2. Password sign-in without SMS

Keep the Supabase Email provider enabled. The server maps an Ethiopian phone number to the existing Auth user and uses a random internal @login.invalid identifier. No user supplies an email, receives an OTP, or needs an SMS account. Keep operator-assisted recovery. Internal identifiers are not passwords. Do not enable public email recovery for these non-deliverable identifiers.

From the project root, run node --env-file=.env.local scripts/migrate-login.mjs once for existing phone-only identities. This preserves IDs and passwords. New bootstrap accounts receive an alias automatically. Run npm run auth:verify to test the backend with a temporary customer. When this gym is running locally on port 3000, node --env-file=.env.local scripts/check-local-login.mjs exercises both phone formats through the application and verifies a customer cannot save settings.

## 3. Private One-Time Admin Provisioning (CLI)
There is **no public admin signup** and **no default password**. Provision the first admin once from your private operator terminal:

```powershell
npm run admin:bootstrap -- --phone 0911223344 --password "<strong-unique-password>"
```

- Sets `installation_settings.admin_bootstrapped_at = now()` and inserts the single initial `admin` identity.
- Any second `npm run admin:bootstrap` call is permanently rejected (`Bootstrap rejected: first admin has already been provisioned`).

---

## 4. Owner Handover & Session Revocation
When handing an installation to the gym owner:
1. Sign in at `/login` and open `/admin` (or `/account/security`).
2. Under **Owner Handover & Credential Rotation**:
   - Enter your **current password** (server-verified reauthentication).
   - Enter the owner's **new password** and/or **new Ethiopian mobile phone**.
   - Check the **manual identity verification confirmation** and enter a short handover note.
   - Submit: the server updates Supabase Auth + `app_identities`, stamps `installation_settings.owner_handover_at`, writes an audit entry in `auth_audit_events`, and runs `public.revoke_user_sessions(user_id)` (deleting all rows in `auth.sessions` for that user so **all prior developer/admin sessions and old credentials immediately lose access**).
3. Rotate `SUPABASE_SERVICE_ROLE_KEY` in Supabase Dashboard if developer credentials were shared during setup.

---

## 5. Operator-Managed Recovery (No Public Bypass)
If an admin or customer forgets their password or changes SIM/phone numbers:
- **Customer recovery**: Admin signs into `/admin`, verifies the member's identity in person, and uses **Operator-Managed Customer Recovery** (requires admin reauthentication + verification reason, revokes customer's prior sessions).
- **Admin or CLI recovery**:
  ```powershell
  npm run admin:recover -- --target-phone 0911223344 --reason "Verified owner ID in person" --new-password "<new-strong-password>"
  ```
  *(Optional `--new-phone 0911998877` also updates `auth.users` and `app_identities` and revokes all active sessions.)*
