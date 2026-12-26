# Brick 17 · Feedback and acceptance

## Where to find it

- Customers open Portal → Feedback / Complaint. Select the gym or the registration branch. The form identifies the member to management. Feedback is private, not anonymous.
- For a customer without a login, an admin opens Members → select member → Feedback / Complaint. Confirm the member wants the message recorded. The inbox labels assisted submissions.
- Open Admin → Feedback. Use the status selector to filter the list. Mark as read records review. Resolve closes the item, including an unread item. Refresh reloads the current state. Resolution does not send a message to the customer.

Messages and state markers use the private gym-settings bucket under feedback, feedback-read and feedback-resolved. Keep this bucket private. The API derives identity and branch from the signed-in account or verified accountless member record. Only admins can list messages or change state. No migration or new environment variables are required.

## Repeatable checks

From outputs, run npm test, npm run typecheck, npm run lint, npm run build and npm run test:e2e -- --workers=2. Use npm run dev for manual checks at http://127.0.0.1:3000. Use a disposable gym installation with mock credentials, no production uploads and no live Telegram bot.

1. Register a member without a login and take 2,000 ETB cash twice on a 30-day plan. Print the member card. Record an assisted gym-wide note. Expect two receipts, one renewal and one staff-labeled note.
2. Register and approve a different member online. In the portal submit a branch complaint. Simulate a failed request, verify the text remains, then retry. Expect one message. Check read and resolved after refreshing. A different member must get HTTP 403 from GET /api/feedback and from status changes.
3. Submit an invalid receipt image. Expect rejection. Submit a valid transfer, reject it, resubmit the corrected proof, approve and renew with another 2,000 ETB transfer. Verify another member cannot preview the proof. Duplicate approval must not create another receipt.
4. Confirm one scan per member during allowed hours. Reports should show two entries, two renewals and 8,000 ETB revenue. With the mock bot linked, simulate seven days remaining. Each member should get one reminder. A repeated job must deliver zero. A corrected proof must suppress its old correction alert.
5. Discard the disposable store and test downloads. Do not add test entries to the live gym. There is no inbox deletion control.

## Remaining human checks

Test a printed QR in actual reception lighting on intended phones, including camera permissions, offline reload and reconnect. Verify physical printer margins. Review Amharic and Afaan Oromoo wording with fluent speakers, including the consent wording and complaint status labels. Manually check screen reader announcements and touch navigation. Live Supabase policies and Telegram delivery require separate installation checks. Automated tests use simulated storage, mock Telegram, electronic card files and local browsers.
