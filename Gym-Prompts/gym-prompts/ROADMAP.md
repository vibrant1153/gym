## Brick 01 — Foundation and local test loop

Inspect the workspace before scaffolding. Establish the stack, environment validation, .env.example, scripts, local Supabase prerequisites, basic accessible shell and test harness. Document Windows setup, local ports and Git workflow. No gym features yet.

**Acceptance checks**

Start clean, run a unit test and browser smoke test, load the shell at phone and desktop sizes, build successfully and demonstrate a helpful missing-setting error without leaking secrets.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 02 — Branding, themes and Ethiopian localization

Build design tokens with black and neon green defaults, configurable colors with readable contrast, dark/light switch, mobile navigation, Ethiopic font support and language selector. Persist preferences. Implement tested Gregorian/Ethiopian conversion and international/Ethiopian clock display with clear day periods. Use one canonical date internally. Use complete translations and flag copy needing native review.

**Acceptance checks**

Switch all three languages, themes, calendars and clocks independently. Refresh. Verify 11 September 2024 equals Meskerem 1, 2017 and 07:00 local equals 1 in the Ethiopian morning. Round-trip leap-year Pagume dates and test midnight.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 03 — Database and branch boundaries

Create versioned migrations for installation settings, branches, identities, member profiles and branch associations. Diagram later membership, payment, attendance, content and expense relationships without implementing them. Add RLS and isolated local fixtures for anonymous, admin and two customer identities. Document which data is global and which is branch-specific.

**Acceptance checks**

Rebuild an empty local database from migrations. Create two branches and two members. Prove anonymous access is denied to private rows and customer A cannot read or mutate B through direct API requests.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 04 — Phone login and owner handover

Implement Supabase phone/password authentication, local Ethiopian and +251 normalization, protected server sessions, logout, admin/customer routing and private one-time admin provisioning via CLI. No default secrets. Require reauthentication for credential changes, secure verification of phone ownership or controlled manual identity checks, and session revocation at handover. Document any SMS dependency and provide a tested operator-managed recovery path without public bypasses.

**Acceptance checks**

Provision privately, sign in using both phone formats, reject wrong passwords and duplicate numbers, rotate phone/password, verify old credentials and previous sessions lose access. Customer cannot promote themselves. Verify no second bootstrap.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 05 — Owner settings and branches

Build admin settings for required gym name and logo, contact phone distinct from login phone, colors, social links, address, hours, map coordinates, directions and branch management. Allow branch-specific contacts, hours and locations. Require setup before publishing. Validate media, URLs and phone formats. Allow replacing logo and editing all settings without code.

**Acceptance checks**

Configure two locations, change logo and phone, reload and switch branches. Reject invalid map input and unauthorized edits. Verify contact edits do not change login.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 06 — Public pages and content editor

Build polished mobile-first Home, About, Trainers, Gallery, Location with interactive map and directions, Contact, FAQs, Announcements and Promotions pages. Include editable hero, calls to action, Telegram/social links, opening hours and advertised discounts with dates. Admin edits all copy, translations, media, ordering, visibility and publishing without code. Link real login and add later routes only when ready. No equipment content on Home beyond navigation. No automatic discount arithmetic.

**Acceptance checks**

Publish a promotion, hide a section, replace a hero image and change each branch map. Check translations, expired promotions, preview vs published content, keyboard navigation and safe rendering of untrusted text.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 07 — Dedicated equipment catalog

Use /equipment and /equipment/[slug] with prominent desktop and mobile navigation. Keep inventory off Home. Provide filterable categories and branch availability, varied replaceable demo photography, protected admin image ordering, and no demo inventory on live installations. Preserve the approved Anton headings, neon accents, rotating hero, hover and focus effects, reduced-motion support and all three locales.

Create a standalone Equipment page and detail views, linked from navigation. Admin manages name, image, description, muscle groups, usage instructions, validated YouTube tutorial, quantity, branch, availability and private maintenance status. Include search and filters. No separate maintenance management module.

**Acceptance checks**

Add an item, find it by muscle group, change availability and inspect public API output for absence of maintenance fields. Confirm no catalog or equipment cards on Home.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 08 — Plan builder and membership rules

Create Membership Plans and Prices page and admin plan editor. Support custom names, ETB price, branch access, fixed days defaulting to 30, weeks, Gregorian or Ethiopian calendar months, yearly, visit packs, time windows and daily limits defaulting to unlimited. Support daily, student, VIP, morning and evening plans by configuration. Define month-end clamping, exclusive expiry and remaining-day calculation. Snapshot terms on purchase. Keep owner-pending options off.

**Acceptance checks**

A 30-day plan starting 1 December expires at the start of 31 December. Ten remaining days plus 30 gives 40. An expired member starts from activation. Test short months, time windows, zero visits, branch restrictions and plan edits preserving past terms.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 09 — Registration and customer portal

Build Join Now with pending admin review, approval/rejection, and separate staff registration without an account. Capture full name, phone, required photo via camera or upload, optional gender, birth date, address and emergency contact, automatic member ID/date, branch and chosen plan. Allow optional verified account linking later without claiming a record by phone alone. Provide profile, status, remaining days, last payment, next due date, attendance and payment history as data becomes available. Registration approval alone never activates unpaid membership.

**Acceptance checks**

Register an offline member and an online applicant. Test camera refusal fallback, duplicate phone handling, rejected applicant access, approved but unpaid state and guarded linking. Verify private photos and separate customer histories.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 10 — Cash, renewals and receipts

Implement one transactional payment and entitlement service. Record branch, authorized operator, plan snapshot, amount, payment and activation dates. Apply early/expired rules exactly once. Reject partial amounts by default. Generate numbered printable and downloadable PDF receipts with gym branding, customer, plan, amount, method, dates, balance and operator. Show history in both dashboards. Support offline members.

**Acceptance checks**

Record 2,000 ETB cash, retry the identical submission and verify one payment, receipt and extension. Test early and expired renewal, invalid amount, private receipt access and printed Ethiopic characters.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 11 — Transfer proof and admin approval

Admin adds, edits or disables Telebirr, CBE and other accounts with logo, holder, number, instructions and optional payment QR. After selecting a plan show accounts directly. Customer transfers externally and submits reference and receipt image(s). Validate file bytes, type and size. Use private storage and short-lived authorized previews. Show pending queue and admin notification. Admin verifies actual funds independently, approves or rejects with reason. Allow corrected resubmission with history. Detect duplicate references per provider/account, preserve review records and reuse the atomic payment service. No gateway or screenshot auto-approval.

**Acceptance checks**

Upload a valid proof and verify no extension before approval. Reject, correct and approve. Race two approvals, retry a duplicate reference, upload a disguised file and attempt another customer’s proof URL. Confirm one receipt and no double credit. Pending renewal must not remove existing paid access.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 12 — Digital and printed QR cards

Issue opaque random revocable QR identifiers independent of credentials, payment details and expiry. Resolve only for authorized admins. Provide a digital card, QR-only print, wallet ID with name, photo, member ID and logo, PDF download and A4 multi-card layout. Admin prints for accountless customers. Keep codes stable across renewals and support lost-card replacement.

**Acceptance checks**

Decode a printed sample and phone screen. Confirm no personal details in payload, correct margins and scannable quiet zones. Renew with same code, replace it and verify original fails online.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 13 — Reception scanner and check-in

Support phone, tablet, laptop cameras over HTTPS and USB keyboard scanners. Display a large photo and EXTRA-LARGE DAYS LEFT, name, ID, plan, last amount/date, expiry, next payment, balance, last entry and today’s visits. Show text and color for active green, expiring yellow, expired red, pending orange, suspended dark and frozen blue if enabled later. Keep pending payment separate from valid access. Sound a warning for invalid or expired scans after user interaction with visual fallback. Staff visually matches photo and selects Confirm Entry or Deny, View Profile or Renew. Enforce access, plan limits and visit decrements atomically. Debounce continuous camera frames without restricting legitimate repeat visits. No checkout.

**Acceptance checks**

Scan active, expired, unknown, suspended and pending examples. Deny a photo mismatch. Confirm twice on unlimited plan, enforce a configured cap, verify last visit and branch counts. Test muted audio and camera permission denial. List device tests separately.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 14 — Offline reception

Implement a narrowly scoped offline scanner for enrolled staff devices. Cache only minimal protected verification data and small photos with explicit expiry, branch scope, last-sync time and purge on logout. Require prior online setup and a bounded offline session. Explain stale revocations and cross-device limits. Mark offline entries provisional, queue unique events, synchronize once on reconnect and flag conflicts for review. Block unknown, stale or unverifiable access. No offline payment approvals or general customer data cache.

**Acceptance checks**

Disconnect after sync, reload scanner, scan a printed card, reconnect twice and check one entry. Test conflicting last visit, revoked card, stale cache, logout and first use without network. Document remaining risks.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 15 — Telegram automation

I configure one Telegram bot per installation through server secrets. Provide setup and test instructions, authenticated webhook, expiring single-use account linking, opt-in, language preference and unlinking. Support accountless linking via staff-issued one-time invitation. Send welcome, activation, approval, rejection, renewal, 7/3/1-day and expired reminders plus outstanding balance only if later enabled. Admin receives new applications and proof submissions. Configurable templates and timing. No revenue summaries, attendance summaries or suspicious-activity alerts. Use scheduled jobs, deduplication, retries and cancellation of obsolete reminders.

**Acceptance checks**

Use a mock bot and simulated Addis dates. Run jobs twice, renew before expiry, unlink, retry a timeout and reject reused linking tokens. Provide a separate opt-in test with my bot and test chat only.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 16 — Expenses and business reports

Create custom categories plus rent, salaries, electricity, water, internet, equipment purchases and repairs, cleaning and marketing. Include private receipt images and recurring expenses with duplicate protection. Build branch and consolidated reports with date filters, daily/weekly/monthly/yearly revenue, expenses, net operating income, balances, pending payments, membership counts by status, new members, renewals, retention, today’s entries, peak-hour heatmap, busiest days, growth, payment mix, plan popularity, new vs returning members and revenue vs expenses. Define each metric. Report plan profitability only with attributable costs, otherwise label revenue. Export Excel and PDF. No occupancy.

**Acceptance checks**

With two approved 2,000 ETB payments, one pending 2,000 and 500 expenses expect 4,000 revenue and 3,500 net. Repeat recurring job, compare branch totals, test midnight heatmap bins, zero data and export access.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 17 — Feedback and full acceptance testing

Add customer feedback and complaints with private admin inbox, read/resolved states and gym/branch context. Include staff-assisted submission for offline members. No other optional modules. Run end-to-end journeys across all previous bricks. Review responsive layouts, translations, permissions, file privacy, accessibility, slow connections and error recovery.

**Acceptance checks**

Submit feedback, resolve it, verify another member cannot read it. Run both offline-member cash and online-member proof journeys from registration through renewal, printing, scanning, reminders and financial reconciliation. Record device and translation checks still awaiting human review.

Follow the master testing and approval procedure. Stop after this brick.

## Brick 18 — Hosting, monitoring and repeatable sale

Prepare local, staging and commercial production runbooks. Apply hosting guidance below. Provide migration, private storage, HTTPS, bot, scheduler, domain, rollback, data export/restore and credential handover steps. Include independent fresh installation checklist, branch setup, owner decisions, who pays for hosting and who maintains it. Transfer app admin securely, rotate credentials and revoke developer access unless retained by agreement. Do not share personal provider logins. No real launch without approval.

**Acceptance checks**

Install from clean checkout twice with separate test projects. Confirm no shared branding, members, secrets or files. Verify health job and failure reporting, restore a disposable copy, simulate owner handover and run the complete acceptance checklist before proposing launch.

Follow the master testing and approval procedure. Stop after this brick.

## Hosting guidance for Brick 18

Use local Supabase for development where possible. For hosted Free development, implement an optional automated database health check from an independent scheduler such as a private GitHub Actions workflow. Run three times daily at staggered UTC hours. Query a dedicated harmless single-row health resource with read-only access through the Supabase API. Check the expected response, fail visibly on timeouts, keep logs free of sensitive values and document enabling, disabling, checking job history and manually testing it. Use scheduler secrets, no service role. Do not insert dummy records. Test a wrong endpoint in isolation. Explain scheduler quotas and delays. Check provider warning emails and document Dashboard → project → Resume project, then verify jobs and data. Activity reduces pause risk but does not guarantee continuous availability. Use a paid plan if automatic pausing is unacceptable.

[Supabase pausing rules](https://supabase.com/docs/guides/platform/free-project-pausing) · [Vercel Terms, section 4](https://vercel.com/legal/terms)

Use Vercel Hobby only for eligible personal or noncommercial work. For this commercial product prepare a Vercel Pro path and a portable Node server path with separate scheduled jobs. Recheck terms, prices, storage and traffic limits before provisioning. Never silently start billing.

