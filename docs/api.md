# REST API Reference

Base URL: `http://localhost:3000`

All `/api/` routes require `Authorization: Bearer <API_KEY>` header (if `API_KEY` is set in `.env`).

## Creators

### List Creators
```
GET /api/creators
```
Returns all monitored creators with their connection status.

### Add Creator
```
POST /api/creators
Body: { "username": "tiktok_username" }
```

### Get Creator
```
GET /api/creators/:id
```

### Update Creator
```
PATCH /api/creators/:id
Body: { "displayName": "New Name", "isActive": true }
```

### Delete Creator
```
DELETE /api/creators/:id
```
Removes the creator and stops monitoring.

### Creator Status
```
GET /api/creators/:id/status
```
Returns: `{ "status": "connected|connecting|waiting|not_configured", "roomId": "..." }`

---

## Relay Targets (Discord Channels)

### List Relay Targets
```
GET /api/relay-targets
```

### Add Relay Target
```
POST /api/relay-targets
Body: {
  "creatorId": 1,
  "guildId": "discord_guild_id",
  "channelId": "discord_channel_id",
  "eventTypes": ["tiktok:chat", "tiktok:gift", "tiktok:follow"]
}
```

### Delete Relay Target
```
DELETE /api/relay-targets/:id
```

---

## Triggers

### List Triggers
```
GET /api/triggers
GET /api/triggers?creator=username&eventType=tiktok:gift&enabled=true
```

### Create Trigger
```
POST /api/triggers
Body: {
  "name": "Big Gift Alert",
  "eventType": "tiktok:gift",
  "creatorUsername": "*",
  "conditions": [
    { "field": "totalDiamonds", "op": "gte", "value": 100 },
    { "field": "streakEnd", "op": "eq", "value": true }
  ],
  "actions": [
    {
      "type": "overlay-alert",
      "config": { "duration": 5000, "sound": "/sounds/celebration.mp3" }
    },
    {
      "type": "discord-embed",
      "config": {
        "channelId": "123456789",
        "title": "Big Gift!",
        "description": "{{data.displayName}} sent {{data.giftName}} x{{data.repeatCount}}",
        "color": "16766720"
      }
    }
  ],
  "cooldownGlobal": 5000,
  "cooldownPerUser": 30000,
  "priority": 0
}
```

### Update Trigger
```
PUT /api/triggers/:id
Body: { full trigger object }

PATCH /api/triggers/:id
Body: { "enabled": false }
```

### Delete Trigger
```
DELETE /api/triggers/:id
```

### Test Trigger
```
POST /api/triggers/:id/test
Body: { "testData": { "displayName": "TestUser", "totalDiamonds": 500 } }
```

### Available Event Types
```
GET /api/triggers/event-types
```

### Condition Operators

| Operator | Description |
|----------|-------------|
| `eq` | Equals |
| `neq` | Not equals |
| `gt` | Greater than |
| `gte` | Greater than or equal |
| `lt` | Less than |
| `lte` | Less than or equal |
| `contains` | String contains (case-insensitive) |
| `not_contains` | String does not contain |
| `starts_with` | String starts with |
| `matches` | Regex match |
| `in` | Value in array |
| `nin` | Value not in array |
| `exists` | Field exists and is not null |
| `not_exists` | Field is null or undefined |

### Action Types

| Type | Config Fields |
|------|--------------|
| `discord-message` | `channelId`, `message` |
| `discord-embed` | `channelId`, `title`, `description`, `color`, `thumbnailUrl`, `authorName`, `authorIcon` |
| `overlay-alert` | `overlayToken`, `template`, `duration`, `sound`, `animation` |
| `play-sound` | `overlayToken`, `sound` (URL), `volume` |
| `tts` | `overlayToken`, `text`, `voice`, `rate`, `volume`, `lang` |
| `http-webhook` | `url`, `method`, `headers` |

All string config values support `{{path}}` template interpolation (e.g. `{{data.displayName}}`).

---

## Overlays

### List Overlays
```
GET /api/overlays
```

### Create Overlay
```
POST /api/overlays
Body: {
  "creatorId": 1,
  "type": "chat-feed",
  "name": "Main Chat",
  "config": { "maxMessages": 25 }
}
```
Response includes `url` field for OBS Browser Source.

### Update Overlay
```
PUT /api/overlays/:id
Body: { "name": "Updated Name", "config": { ... }, "enabled": true }
```

### Delete Overlay
```
DELETE /api/overlays/:id
```

### Test Overlay
```
POST /api/overlays/:id/test
Body: { "testData": { "message": "Hello!", "username": "TestUser" } }
```

### Available Overlay Types
```
GET /api/overlays/types
```

| Type | Description | Config Options |
|------|-------------|---------------|
| `chat-feed` | Scrolling chat messages | `maxMessages` (default: 25) |
| `alert-box` | Animated alerts with queue | — |
| `goal-bar` | Progress bar | `title`, `goalType` (followers/likes/gifts/diamonds/shares), `targetValue`, `startValue` |
| `leaderboard` | Top gifters | `title`, `maxEntries` (default: 5) |
| `event-feed` | Compact all-events feed | `maxEvents` (default: 15) |

### OBS Browser Source Setup
1. Create an overlay via the API
2. Copy the `url` from the response
3. In OBS: Sources → Add → Browser
4. Paste the URL, set width/height, check "Shutdown source when not visible"

---

## Chatbot

### List Rules
```
GET /api/chatbot/rules?creator_id=1
```

### Create Rule
```
POST /api/chatbot/rules
Body: {
  "creatorId": 1,
  "name": "Hello Response",
  "matchType": "contains",
  "matchValue": "hello",
  "response": "Hey {displayName}, welcome!",
  "cooldownMs": 5000,
  "userCooldownMs": 15000,
  "modOnly": false
}
```

Response templates support: `{username}`, `{displayName}`, `{comment}`

Match types: `exact`, `contains`, `starts_with`, `regex`

### Update Rule
```
PUT /api/chatbot/rules/:id
```

### Delete Rule
```
DELETE /api/chatbot/rules/:id
```

### Welcome Messages
```
GET /api/chatbot/welcome?creator_id=1
POST /api/chatbot/welcome
Body: { "creatorId": 1, "message": "Welcome {displayName}!", "firstTimeOnly": true }

PUT /api/chatbot/welcome/:id
DELETE /api/chatbot/welcome/:id
```

---

## Loyalty Points

### Get Earning Rules
```
GET /api/loyalty/config/:creatorId
```

### Set Earning Rules
```
PUT /api/loyalty/config/:creatorId
Body: {
  "rules": [
    { "eventType": "chat", "points": 1, "cooldownMs": 30000 },
    { "eventType": "gift", "points": 10, "cooldownMs": 0 },
    { "eventType": "follow", "points": 50, "cooldownMs": 0 },
    { "eventType": "subscribe", "points": 100, "cooldownMs": 0 }
  ]
}
```

### Leaderboard
```
GET /api/loyalty/leaderboard/:creatorId?limit=10
```

### Rewards
```
GET /api/loyalty/rewards/:creatorId
POST /api/loyalty/rewards
Body: { "creatorId": 1, "name": "Shoutout", "cost": 500, "description": "Get a shoutout on stream" }
```

### Viewer Points
```
GET /api/loyalty/viewer/:viewerId?creator_id=1
POST /api/loyalty/viewer/:viewerId/adjust
Body: { "creatorId": 1, "amount": 100 }
```

---

## Analytics

### Sessions
```
GET /api/analytics/sessions?creator_id=1&limit=20&offset=0
GET /api/analytics/sessions/:id
```
Session detail includes `snapshots` array with 60-second interval data points.

### Summary
```
GET /api/analytics/summary/:creatorId
```
Returns: total_sessions, total_gifts, total_diamonds, total_messages, total_follows, all_time_peak, avg_peak_viewers

### Top Gifters
```
GET /api/analytics/top-gifters/:creatorId?limit=10
```

### Gift Catalog
```
GET /api/analytics/gifts
```

---

## System

### Health Check
```
GET /api/system/health
```
No auth required.

### Status
```
GET /api/system/status
```
Returns uptime, memory usage, connected sources, creator count.

---

## Plugins

### List Plugins
```
GET /api/plugins
```

### Enable Plugin
```
POST /api/plugins/:name/enable
```

### Disable Plugin
```
POST /api/plugins/:name/disable
```

---

## Discord Info

### List Guilds
```
GET /api/discord/guilds
```

### List Channels
```
GET /api/discord/guilds/:guildId/channels
```

---

## WebSocket (Socket.IO)

### Panel Namespace: `/panel`
Connect with auth: `io("/panel", { auth: { token: "API_KEY" } })`

| Event | Direction | Description |
|-------|-----------|-------------|
| `event` | server → client | All TikTok events (normalized envelope) |
| `system` | server → client | System events (source connect/disconnect, session start/end) |

### Overlay Namespace: `/overlay`
Connect with token: `io("/overlay", { query: { token: "OVERLAY_TOKEN" } })`

| Event | Direction | Description |
|-------|-----------|-------------|
| `event` | server → client | TikTok events (filtered by creator) |
| `alert` | server → client | Alert data from trigger actions |
| `sound` | server → client | Sound play command |
| `tts` | server → client | Text-to-speech command |
| `test` | server → client | Test event from API |

---

## Event Types

| Type | Description | Key Data Fields |
|------|-------------|----------------|
| `tiktok:chat` | Chat message | userId, username, displayName, comment, badges |
| `tiktok:gift` | Gift sent | userId, giftId, giftName, repeatCount, diamondCount, totalDiamonds, isStreak, streakEnd |
| `tiktok:follow` | New follower | userId, username, displayName |
| `tiktok:like` | Likes sent | userId, likeCount, totalLikes |
| `tiktok:share` | Stream shared | userId, username |
| `tiktok:member` | Viewer joined | userId, viewerCount |
| `tiktok:subscribe` | Subscription | userId, subMonth |
| `tiktok:super_fan` | Super Fan | content |
| `tiktok:question` | Q&A question | userId, question |
| `tiktok:emote` | Subscriber sticker | userId, emoteId |
| `tiktok:envelope` | Treasure chest | envelopeId, diamondCount, senderName |
| `tiktok:battle_start` | Battle started | battleId, participants |
| `tiktok:battle_update` | Battle scores | battleId, groups |
| `tiktok:room_stats` | Viewer stats | viewerCount, topGifters[] |
| `tiktok:goal_update` | Goal progress | description, contributeCount, targetCount |
| `tiktok:poll` | Poll | title, options, timeRemain |
| `tiktok:shop_purchase` | Shop purchase | title, priceString |
| `tiktok:rank_update` | Rank change | updates[] |
| `tiktok:pin` | Pinned message | operator, pinnedMessage |
| `tiktok:stream_end` | Stream ended | reason |
| `tiktok:barrage` | Barrage message | content |
