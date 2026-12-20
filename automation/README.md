# Telegram automation setup

## 1. Create the Telegram bot
1. Open @BotFather and run `/newbot`.
2. Copy the bot token into n8n credentials; do not add it to Vercel or source files.
3. Send `/start` to the bot, then find your numeric chat id via `@userinfobot` or Telegram API logs.

## 2. Deploy n8n
1. Copy `automation/.env.example` to `automation/.env` and fill in real values.
2. Set `WEBHOOK_URL` and `N8N_HOST` to a public HTTPS origin.
3. Use an HTTPS reverse proxy (Caddy) or a Cloudflare Tunnel.
4. Run `docker compose --env-file .env -f automation/docker-compose.yml up -d` from the repository root.
5. Open the editor only after HTTPS is configured.

## 3. Configure n8n
1. Add the Telegram API credential using the BotFather token.
2. Import `workflows/resume2apply-telegram.json` and `workflows/resume2apply-cron.json`.
3. Set an HTTP Header Auth or the environment bearer values shown in the workflows.
4. Activate both workflows.

## 4. Configure Vercel
Set `AUTOMATION_API_KEY`, `AUTOMATION_USER_ID`, `GEMINI_API_KEY`, `GEMINI_MODELS`, `APPLY_TIMEZONE`, `CRON_SECRET`, `NEXT_PUBLIC_BASE_URL`, and the existing email/Mongo variables.

## 5. Smoke test
1. Send `/start` to the bot.
2. Paste a realistic job post containing a normal apply email.
3. Confirm a pending card appears and the bot offers Schedule, Send now, Skip, and Open card.
4. Do not tap Send or Schedule unless you want to send/schedule an application.

## Troubleshooting
- Telegram webhook not registering: verify public HTTPS, `WEBHOOK_URL`, DNS, and n8n logs.
- 401 responses: confirm the bearer key exactly matches Vercel and n8n environment values.
- HTTP timeout: set HTTP Request nodes to at least 90 seconds.
- AI unavailable: check Gemini quota and model names in `GEMINI_MODELS`.
