# Alarm and Availability Bot

## Dashboard
Host `index.html`, `sw.js` and `manifest.json` together on any HTTPS host (Vercel works).
Phone: open the site, then Alarms > Enable notifications.
On iPhone/iPad, use Share > Add to Home Screen first and open it from there.

## Server (Messenger and Instagram)
    cd server
    pip install -r requirements.txt
    export ADMIN_KEY=...        # long and random: python -c "import secrets;print(secrets.token_urlsafe(32))"
    export DASHBOARD_ORIGIN=https://your-dashboard.vercel.app
    uvicorn main:app --port 8000
It needs a public HTTPS URL. Enter the Meta values on the dashboard's Messenger and Instagram pages.
They are saved in server/secrets.json (never commit it). On hosts with a temporary disk, set them as
environment variables instead: APP_ID, APP_SECRET, VERIFY_TOKEN, PAGE_ID, PAGE_TOKEN, IG_ID, GRAPH_VERSION.

## Messenger (phase 3)
1. Create an app at developers.facebook.com and add Messenger.
2. Connect your Facebook Page and generate a Page access token.
3. Webhook URL: https://YOUR-SERVER/webhook, with your VERIFY_TOKEN. Subscribe to `messages`.
4. Grant pages_messaging and pages_manage_metadata.

## Instagram (phase 4)
1. Switch to a Business or Creator account and link it to the Page.
2. Add the instagram_manage_messages permission (see Meta's Instagram Messaging docs).
3. Subscribe the Instagram webhook to `messages` using the same URL.
Replying to people without a role on your app needs Advanced Access.

## Connect them
Dashboard > Config > Bot server: enter the URL and ADMIN_KEY, then Sync now.
To get a contact's sender ID, have them message you and read the server log.

## Limits
- State is held in memory: after a restart the bot stays silent until you sync again.
- Schedules and timers run in the open dashboard. The server only knows the last sync and its expiry.

## Automation API
All `/api/*` calls need the header `x-admin-key`. Interactive docs: `/docs` on your server.

| Method | Path | Body |
|---|---|---|
| GET | /api/status | |
| GET | /api/rules | |
| POST | /api/rules | {"keyword":"free","reply":"Free after 5 PM (auto-reply)","channel":"both"} |
| DELETE | /api/rules/{id} | |
| POST | /api/messages/{messenger or instagram} | {"recipient":"SENDER_ID","text":"On my way"} |

    curl -X POST https://YOUR-SERVER/api/rules -H "x-admin-key: $ADMIN_KEY" \
      -H "content-type: application/json" -d '{"keyword":"free","reply":"Free after 5 PM (auto-reply)"}'

A matching keyword replaces the status message. Contact selection, cooldown and emergency stop still apply.
Manual messages work only within 24 hours of that person's last message (tracked until restart).
