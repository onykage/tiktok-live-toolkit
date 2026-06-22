# TikTok LIVE Toolkit

## Project Overview
Open-source TikTok LIVE streaming toolkit (v2). Connects to TikTok LIVE via `tiktok-live-connector` WebCast push service, normalizes 20+ event types, and distributes them through a central event bus to plugins, triggers, overlays, and a Discord bot.

## Tech Stack
- Node.js 22+, ES modules
- Fastify (HTTP/API server)
- Socket.IO (real-time overlays + web panel)
- better-sqlite3 (SQLite with WAL mode)
- discord.js v14 (bot with slash commands, embeds, buttons)
- tiktok-live-connector 2.4.0 (TikTok WebCast)

## Architecture
Single-process. All subsystems communicate through the EventBus (`src/core/event-bus.js`).

**Data flow:** TikTok WebSocket → SourceManager → EventNormalizer → EventBus → [TriggerEngine, Plugins, Overlays, API WebSocket]

## Key Directories
- `src/core/` — event bus, source manager, event normalizer
- `src/engine/` — trigger evaluation, conditions, cooldowns, action runner
- `src/api/` — Fastify server + REST routes
- `src/discord/` — Discord bot, slash commands, embed builders
- `src/overlay/` — overlay server + registry
- `src/db/` — SQLite database, migrations, repositories
- `src/plugins/` — plugin loader
- `plugins/` — built-in plugins (discord-relay, chatbot, loyalty, analytics)
- `overlays/` — overlay HTML templates (chat-feed, alert-box, goal-bar, leaderboard, event-feed)
- `migrations/` — SQL migration files

## Commands
- `npm start` — start the server
- `npm run check` — syntax check all source files
- `docker compose up -d` — run with Docker

## Database
SQLite at `./data/tiktok-toolkit.db`. Migrations run automatically on startup. WAL mode for concurrent reads.

## Plugin System
Plugins in `plugins/` are loaded automatically. Each has a `plugin.json` manifest and exports a function receiving `{ bus, config, sourceManager, discordBot }`. Plugins subscribe to events and register cleanup via a returned `disable()` method.

## API Auth
Bearer token via `API_KEY` env var. Overlay URLs use token-based auth (token in URL) since OBS browser sources can't send headers.
