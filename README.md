# Message In A Bottle

Share. Send. Forget. People cast anonymous thoughts into the ocean, and up to 3 strangers' bottles wash up on their shore each day.

Moved off Base44 onto Cloudflare's free tier:

| Base44 | Cloudflare |
| --- | --- |
| Entities (Bottle, Delivery, Strike, BannedIP) | D1 database `message-in-a-bottle` (`migrations/`) |
| Functions `throwBottle`, `receiveBottles` | Worker routes `POST /api/cast`, `POST /api/shore` (`worker/index.js`) |
| `InvokeLLM` moderation | Workers AI, same prompt (`worker/moderation.js`) |
| Hosting | Worker static assets (`dist/`) |

## How it works

- **Device ID, not IP.** The browser keeps a random ID (`src/lib/api.js`) and sends it as `X-Device-Id`. Warnings, bans, and daily limits follow the device, so people sharing a mobile-network IP aren't punished together.
- **Moderation:** regex first (emails, phones, URLs, handles, coordinates, what3words), then AI for disguised contact info and explicit content. If the AI is down, casting fails closed.
- **Warnings:** 5 contact-info attempts = that device is banned for good. As a backstop against clearing browser data, 15 attempts from one IP within 24h = that IP is blocked for 24h.
- **Limits:** 3 bottles wash up per device per UTC day; 10 casts per device per day (protects the free AI quota).
- **Starter bottles:** 12 app-written bottles (`seeds/starter_bottles.sql`, `source = 'system'`) are labelled "written by the app, not a person" on the shore. Real people's bottles are always handed out first, so starter bottles fade out as the ocean fills.
- **48-hour hold:** set `HOLD_HOURS` in `wrangler.jsonc` (currently `0` = off, as it was on Base44).

## Known issues

- **Phone regex false positives** (`worker/moderation.js`, `phoneRegex`): any 7+ digits in a row, with spaces/dashes/dots between them, counts as a phone number and earns a warning. A year range like `2019-2024` triggers it. Kept as-is on purpose for now (inherited from Base44); revisit if real users get warned for normal messages.

## Deploy

Cloudflare Workers Builds, connected to this repo:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

The database tables already exist. For future schema changes add a new file in `migrations/` and run `npm run db:migrate`.

## Local development

```bash
npm install
npm run build && npx wrangler dev   # app + API at http://localhost:8787
```
