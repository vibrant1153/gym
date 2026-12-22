# Database Architecture & Branch Boundaries (Brick 03)

This installation is a **single-owner, multi-branch** database: one owner manages one installation (`installation_settings.id = 1`) and zero or more branches (`branches`) inside that installation. There is no multi-tenant SaaS routing.

---

## 1. Global vs. Branch-Specific Data Boundaries

| Table | Scope | Implemented in | Rationale & Access Boundary |
| --- | --- | --- | --- |
| `installation_settings` | **Global** | Brick 03 | Singleton (`id = 1`) holding installation-wide defaults, setup state, and owner decisions (`freeze_enabled = false`, `partial_payments_enabled = false`). Admin-only raw table access. |
| `app_identities` | **Global** | Brick 03 | Maps `auth.users(id)` to `role` (`admin` or `customer`) and normalized `+251` login phone. Users can read only their own identity; only active admins can mutate roles. |
| `member_profiles` | **Global identity** | Brick 03 | One member identity across all branches (`member_code`, `full_name`, `phone_e164`, nullable `identity_user_id` for offline accountless members). Strictly excludes `email` and private admin notes. |
| `branches` | **Branch-specific** | Brick 03 | Each gym location (`slug`, `name`, `contact_phone`, `address`, `is_active`, `is_primary`). Admins manage all branches; active authenticated customers may read active branches. |
| `member_branches` | **Branch-specific** | Brick 03 | Associates a global `member_profiles` record with one or more `branches` (`is_home_branch`, `association_status`, `assigned_addis_date`). |

---

## 2. Full System Entity Relationship Diagram (Brick 03 + Planned Future Bricks)

Solid tables exist after Brick 03. Planned tables (Bricks 06–17) are **diagrammed here for foreign-key compatibility only** and are **not created yet**.

```mermaid
erDiagram
    installation_settings {
        smallint id PK "CHECK id = 1"
        text gym_name
        text default_theme
        text default_locale
        text accent_color
        boolean freeze_enabled
        boolean partial_payments_enabled
        boolean setup_completed
    }

    branches {
        uuid id PK
        text slug UK
        text name
        text contact_phone
        text address
        boolean is_active
        boolean is_primary
    }

    app_identities {
        uuid user_id PK "FK auth.users"
        text role "admin | customer"
        text phone_e164 UK
        boolean is_active
    }

    member_profiles {
        uuid id PK
        text member_code UK
        uuid identity_user_id UK "FK nullable for offline members"
        text full_name
        text phone_e164 UK
        text status
        date joined_addis_date
    }

    member_branches {
        uuid id PK
        uuid member_id FK
        uuid branch_id FK
        boolean is_home_branch
        text association_status
        date assigned_addis_date
    }

    membership_plans_PLANNED {
        uuid id PK "Brick 08"
        uuid branch_id FK "nullable = multi-branch"
        integer price_santim
        text duration_unit
    }

    member_memberships_PLANNED {
        uuid id PK "Brick 08-10"
        uuid member_id FK
        uuid plan_id FK
        uuid branch_id FK
        date start_addis_date
        date exclusive_expiry_addis_date
    }

    payments_PLANNED {
        uuid id PK "Brick 10-11"
        uuid member_id FK
        uuid branch_id FK
        uuid membership_id FK
        integer amount_santim
        text method
    }

    transfer_proofs_PLANNED {
        uuid id PK "Brick 11"
        uuid member_id FK
        uuid branch_id FK
        uuid payment_id FK
        text reference_code
    }

    qr_passes_PLANNED {
        uuid id PK "Brick 12"
        uuid member_id FK
        text opaque_token UK
        boolean is_revoked
    }

    attendance_logs_PLANNED {
        uuid id PK "Brick 13-14"
        uuid member_id FK
        uuid branch_id FK
        uuid qr_pass_id FK
        timestamptz scanned_at
    }

    site_content_blocks_PLANNED {
        uuid id PK "Brick 06"
        uuid branch_id FK "nullable = global"
        text page_key
        boolean is_published
    }

    equipment_items_PLANNED {
        uuid id PK "Brick 07"
        uuid branch_id FK
        text name
        text private_maintenance_status
    }

    expenses_PLANNED {
        uuid id PK "Brick 16"
        uuid branch_id FK "nullable = shared"
        integer amount_santim
        date incurred_addis_date
    }

    telegram_links_PLANNED {
        uuid id PK "Brick 15"
        uuid member_id FK
        text chat_id
    }

    customer_feedback_PLANNED {
        uuid id PK "Brick 17"
        uuid member_id FK
        uuid branch_id FK
        text status
    }

    app_identities ||--o| member_profiles : "optional online account"
    member_profiles ||--o{ member_branches : "belongs to"
    branches ||--o{ member_branches : "contains"

    branches ||--o{ membership_plans_PLANNED : "scopes"
    member_profiles ||--o{ member_memberships_PLANNED : "holds"
    membership_plans_PLANNED ||--o{ member_memberships_PLANNED : "snapshotted into"
    branches ||--o{ member_memberships_PLANNED : "issued at"

    member_profiles ||--o{ payments_PLANNED : "pays"
    branches ||--o{ payments_PLANNED : "records"
    member_memberships_PLANNED ||--o{ payments_PLANNED : "funds"
    payments_PLANNED ||--o{ transfer_proofs_PLANNED : "verified from"

    member_profiles ||--o{ qr_passes_PLANNED : "carries"
    member_profiles ||--o{ attendance_logs_PLANNED : "checks in"
    branches ||--o{ attendance_logs_PLANNED : "logs"
    qr_passes_PLANNED ||--o{ attendance_logs_PLANNED : "resolved via"

    branches ||--o{ site_content_blocks_PLANNED : "publishes"
    branches ||--o{ equipment_items_PLANNED : "houses"
    branches ||--o{ expenses_PLANNED : "incurs"
    member_profiles ||--o| telegram_links_PLANNED : "links"
    member_profiles ||--o{ customer_feedback_PLANNED : "submits"
    branches ||--o{ customer_feedback_PLANNED : "context"
```

---

## 3. Applying & Rolling Back Migrations

### Online Supabase (Primary)
1. Open your Supabase Dashboard → **SQL Editor → New query**.
2. Paste the contents of `supabase/migrations/202612220001_brick03_core_boundaries.sql` and click **Run**.
3. Verify RLS and boundaries with the isolated direct-API suite:
   ```powershell
   npm run db:verify-rls
   ```
   *(The script provisions temporary synthetic users/branches with unique run-scoped IDs, tests anonymous denial, Customer A vs Customer B isolation, and Admin access via real Supabase Auth + REST API requests, then deletes all synthetic test rows.)*

### Reversible Rollback & Recovery
- To revert Brick 03 on a disposable or empty test database, run `supabase/migrations/rollback/202612220001_brick03_core_boundaries.down.sql`.
- **Never** run down-migrations or reset commands on a live/shared database with real owner or member records without exporting a verified backup first.
