# TikTok LIVE Toolkit

An open-source TikTok LIVE streaming toolkit. Event relay, trigger-action automation, OBS overlays, Discord bot, chatbot, loyalty points, and analytics — all in one self-hosted package.

Built on `tiktok-live-connector` (the same library that powers TikFinity). Connects to TikTok's WebCast push service to capture 20+ real-time event types.

## Features

### Event Engine
- **20+ TikTok LIVE event types**: chat, gifts (with streaks/combos/diamond values), follows, likes, shares, subscriptions, Super Fans, questions, treasure chests, battles, viewer stats, polls, shop purchases, rank updates, and more
- Normalized event bus — every subsystem gets clean, consistent event data
- Deduplication, reconnect with exponential backoff, offline polling

### Trigger → Action System
- **"When X happens, do Y"** — the core automation competitors charge $10-20/mo for
- 12+ condition operators: equals, greater than, contains, regex, in array, etc.
- Built-in actions: Discord message, Discord embed, overlay alert, sound, TTS, HTTP webhook
- Per-action cooldowns (global and per-user)
- Role filtering (subscriber, moderator, top gifter)

### OBS Overlays (Browser Sources)
- **Chat Feed** — scrolling chat messages with avatars
- **Alert Box** — animated alerts for gifts, follows, subscribes with queuing
- **Goal Bar** — progress bars for follower/like/gift/diamond goals
- **Leaderboard** — real-time top gifters with gold/silver/bronze ranking
- **Event Feed** — compact all-events feed with color-coded event types
- All overlays connect via Socket.IO with auto-reconnect
- Transparent backgrounds for OBS browser source integration

### Discord Bot
- `/tiktok add|remove|list|status` — manage relays per channel
- `/stats` — stream statistics with rich embeds
- `/leaderboard` — top gifters and points leaders
- Rich embeds for all event types (gifts show diamond values in USD, follower alerts, etc.)
- Chat message batching to respect Discord rate limits
- Stream start/end notifications

### Chatbot
- Keyword-triggered auto-responses in TikTok LIVE chat
- Match types: exact, contains, starts_with, regex
- Welcome messages for new viewers (with first-time-only option)
- Per-rule and per-user cooldowns

### Loyalty Points
- Viewers earn points for chat, gifts, follows, likes, shares, subscribes
- Configurable earning rates per event type
- Gift-scaled points (bigger gifts = more points)
- Leaderboard and level system
- Redeemable rewards

### Analytics
- Stream session tracking (start/end, peak viewers, total gifts/diamonds/follows/messages)
- 60-second snapshots for timeline charts
- Viewer lifetime stats (total diamonds sent, messages, likes)
- Per-creator summary aggregations
- Gift revenue tracking with USD conversion

### Plugin System
- Built-in plugins: discord-relay, chatbot, loyalty, analytics
- Enable/disable plugins at runtime
- Third-party plugin support (external plugin directory)

### REST API
- Full CRUD API for all resources (creators, triggers, overlays, chatbot rules, loyalty, analytics)
- Real-time WebSocket events via Socket.IO (`/panel` namespace)
- API key authentication

## Quick Start

### Requirements
- Node.js 22+
- A Discord application (optional — system works without Discord)

### Install & Run

```bash
git clone <repo-url> && cd tiktok-live-toolkit
npm install
cp .env.example .env
```

Edit `.env` with your Discord bot token and client ID (or leave blank to run without Discord).

```bash
npm start
```

The API server starts on `http://localhost:3000`.

### Add a Creator via API

```bash
# Add a TikTok creator to monitor
curl -X POST http://localhost:3000/api/creators \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"username": "creator_username"}'
```

### Add a Creator via Discord

```
/tiktok add creator:@username channel:#tiktok-live
```

### Create an OBS Overlay

```bash
# Create a chat feed overlay
curl -X POST http://localhost:3000/api/overlays \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"creatorId": 1, "type": "chat-feed", "name": "Main Chat"}'
```

The response includes a `url` field — paste that into OBS as a Browser Source.

### Create a Trigger

```bash
# Alert on gifts worth 100+ diamonds
curl -X POST http://localhost:3000/api/triggers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "name": "Big Gift Alert",
    "eventType": "tiktok:gift",
    "conditions": [
      {"field": "totalDiamonds", "op": "gte", "value": 100},
      {"field": "streakEnd", "op": "eq", "value": true}
    ],
    "actions": [
      {
        "type": "overlay-alert",
        "config": {"duration": 5000}
      }
    ],
    "cooldownGlobal": 5000
  }'
```

## Docker

```bash
docker compose up -d
```

The SQLite database persists in `./data/`.

## Discord Bot Setup

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a bot and copy the token
3. Under Installation, enable Guild Install
4. Add `applications.commands` and `bot` scopes
5. Grant: View Channels, Send Messages, Embed Links, Read Message History
6. Set `DISCORD_TOKEN` and `DISCORD_CLIENT_ID` in `.env`

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DISCORD_TOKEN` | — | Discord bot token (optional) |
| `DISCORD_CLIENT_ID` | — | Discord application client ID (optional) |
| `TIKTOK_SIGN_API_KEY` | — | Euler Stream API key for premium signing |
| `PORT` | 3000 | API server port |
| `HOST` | 0.0.0.0 | API server bind address |
| `API_KEY` | — | API authentication key |
| `PUBLIC_URL` | http://localhost:3000 | Public URL for overlay browser sources |
| `DB_PATH` | ./data/tiktok-toolkit.db | SQLite database path |
| `LOG_LEVEL` | info | Logging level (debug/info/warn/error) |
| `BATCH_WINDOW_MS` | 750 | Chat message batching window |
| `OFFLINE_POLL_MS` | 60000 | Offline creator polling interval |
| `PLUGINS_DIR` | ./plugins | Built-in plugins directory |
| `EXTERNAL_PLUGINS_DIR` | — | External plugins directory |
| `V1_DATA_PATH` | — | Path to v1 relays.json for one-time migration |
| `EXTENDED_GIFT_INFO` | false | Fetch extended gift images/details |

## API Reference

See [docs/api.md](docs/api.md) for the full REST API reference.

## Architecture

```
TikTok WebSocket ──→ Source Manager ──→ Event Bus
                                           │
                     ┌─────────────────────┼─────────────────────┐
                     │                     │                     │
              Trigger Engine        Discord Relay         Overlay Server
              (conditions →         (embeds, batching)    (Socket.IO → OBS)
               actions)                    │
                     │              Analytics Plugin
              Built-in Actions      (sessions, viewers)
              • Discord embed
              • Overlay alert       Chatbot Plugin
              • HTTP webhook        (keyword responses)
              • Sound / TTS
                                    Loyalty Plugin
                                    (points, rewards)
```

## Upgrading from v1

Set `V1_DATA_PATH=./data/relays.json` in `.env` to automatically import your v1 relay configuration on first startup. The import is skipped if the database already has relay data.

## License

MIT
