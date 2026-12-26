# Telegram setup

Use one dedicated bot per gym. Until configured, the website can edit templates but cannot send alerts. Keep the existing gym-settings bucket private. Store these variables only on the server and in the trusted scheduler environment as needed. Never commit .env.local.

- TELEGRAM_BOT_TOKEN from BotFather and TELEGRAM_BOT_USERNAME without @
- TELEGRAM_WEBHOOK_SECRET and CRON_SECRET as separate random 64-character hexadecimal values
- TELEGRAM_SITE_URL set to the gym's trusted HTTPS origin for the script

Restart the app. From outputs, run `node --env-file=.env.local scripts/telegram.mjs --register` once to replace this bot’s webhook. Telegram needs a public HTTPS site.

Schedule this command every ten minutes with a server task scheduler, using absolute paths or the outputs working directory.

```
*/10 * * * * cd /path/to/outputs && node --env-file=.env.local scripts/telegram.mjs --jobs
```

Alternatively schedule POST /api/telegram/jobs with Authorization set to Bearer followed by a space and CRON_SECRET. Choose one scheduler. Check failures and allow enough runtime for the member list. Jobs read current records, so short-lived pending states between runs can be missed. Successful sends are deduplicated. A lost response can cause a repeat. A still-current alert gets up to six attempts with increasing delays. Membership dates use Addis Ababa time. The default reminder hour is 09 and the offsets are 7, 3 and 1 days. Empty offsets disable advance reminders. Expiry still sends once per end date. Outstanding balances are disabled.

## Optional live test

Start your dedicated test bot from your own private test chat. Set TELEGRAM_TEST_CHAT_ID to that chat's numeric ID and TELEGRAM_BOT_TOKEN to the test bot token in a separate private .env.test.local file. Only if you want a real test message, run `node --env-file=.env.test.local scripts/telegram.mjs --send-test`. It sends one fixed message to that chat only. It does not run jobs or change the webhook.

## Use

Open Admin → Telegram for staff alerts and message settings. The language selector chooses the template language. Keep {code}, {plan}, {date} and {days} where shown. Save the linked chat language separately. Members use Portal → Telegram. For a member without a login, verify identity and consent at reception, then use Members → select member → Telegram. Share the private link directly with that member. Whoever redeems it first receives alerts. Press Start within ten minutes and check the connection. Use Disconnect or send /stop in the bot chat to opt out.

Run `npm test -- tests/unit/telegram.test.ts` for offline mock checks.
