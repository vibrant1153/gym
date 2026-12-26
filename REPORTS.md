# Brick 16 · Reports

Sign in as admin and open Reports. Start with All branches, choose inclusive Gregorian dates and apply. Changing the period groups transactions by day, Monday-start week, month or year. The calendar preference controls display and monthly/yearly grouping. Weeks are labeled by their first day. Only periods with recorded transactions appear. Export buttons use the last applied filters and include all tabs. Keep downloads private.

## Reading the numbers

- Revenue sums recorded cash and approved transfer receipts on their Addis payment dates. Payment mix groups that amount by provider or payment method. Pending transfers show the count and face value of currently unreviewed proofs submitted in the range. Rejected proofs are excluded. Balance sums outstanding amounts on recorded receipts. Partial payments remain disabled.
- Expenses sum costs dated within the range. Add expense accepts existing or typed categories. Choose a monthly end date only for fixed costs. The same Gregorian day repeats through the inclusive end date, clamped to shorter months. A receipt image applies to its original cost only. Occurrences are derived when reading the schedule. No cron is needed. Retrying the same request ID cannot insert a duplicate. A new form creates a separate expense. Verify the dates before saving as this version has no edit or delete control.
- Net operating income is recorded revenue less these expenses, including equipment purchases in full. It is a cash-based measure. Plan popularity counts receipts grouped by plan name and shows their revenue. No plan-specific profit is inferred.
- Registration counts use the member’s home branch and join date. Status counts are a current snapshot independent of the date range. Application, rejection and suspension take priority. Approved members are unpaid without receipts, active with remaining time or visits, otherwise expired.
- Transactions use their recorded branches. New buyers paid for the first time in the selected range. Returning buyers first paid earlier. Each buyer counts once per report, so distinct counts across branches may overlap. Renewals count every receipt after the first, including multiple renewals by one buyer.
- Retention is the percentage of distinct buyers from the immediately preceding equal-length period who bought again. Revenue growth is the percentage change from that same period. A dash indicates no baseline.
- Attendance counts accepted entries at the scanned branch. Today uses the current Addis date regardless of filters. Weekday rankings and hourly cells use the selected range and Addis time. They never estimate occupancy.

## Verification

Run npm test and npm run typecheck from outputs. For a browser check, run npm run dev and visit http://127.0.0.1:3000/admin in a disposable installation with two branches. Record one 2,000 ETB payment per branch and leave another 2,000 ETB transfer pending. Add 500 ETB rent with a small JPEG for the first branch. Confirm 4,000 revenue, 500 costs and 3,500 net. Filter each branch, check the receipt, then open both exports. Reverse the dates and verify the form rejects them. Sign out and confirm the receipt URL denies access. Discard the disposable installation and remove private downloads when done.

The server reads the existing member, payment, proof and visit histories and private gym-settings/expenses objects on demand. Check runtime on large installations before production use. No new environment variables or database migrations are required.
