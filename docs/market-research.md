# TikTok LIVE Tools — Market Research
> Compiled 2026-06-21

---

## Pricing Landscape (Direct Competitors)

| Tool | Free Tier | Paid Price | Annual Option | Notes |
|------|-----------|-----------|---------------|-------|
| **TikFinity** | Yes (basic) | ~$19/mo ($16.99 founders) | Not confirmed | Market leader, built on tiktok-live-connector |
| **BetterTok** | Yes (generous) | $9.99/mo | Mentioned but discount unknown | Newer (2024), 10K+ creators, positions as 47% cheaper than TikFinity |
| **TikLink** | Yes (auctions free) | EUR 7.50/mo (~$8) | No | Smallest, Belgium-based, auction-focused |
| **TikOps** | Yes | GBP 9.99/mo (~$13) | Not confirmed | UK-based, emphasizes simplicity |
| **Tiktory** | Yes | PRO (price unclear) | 1-day free demo | Drag-and-drop flow editor, AI animations |
| **StreamToEarn** | Yes (limited) | $19-36/mo | Not confirmed | Game mods only (47+ games) |
| **Crowd Control** | Yes (5 gifts/game) | Pro/Max tiers | Not confirmed | 175+ game library, multi-platform |
| **StreamDPS** | — | EUR 14.99 one-time | N/A | One-time payment model |
| **StreamAlert** | — | From $9.99/mo | 30-day trial | Direct donation alerts (bypass TikTok's cut) |
| **ai_licia** | 3 free streams | Subscription after | — | AI co-host, not overlays |

**50% price target**: If TikFinity is the ceiling at ~$19/mo, your target would be ~$9.50/mo — right around BetterTok's price. To truly undercut everyone, $5-7/mo puts you below every competitor.

---

## Feature Comparison Matrix

### Event Types / Triggers

| Event | TikFinity | BetterTok | TikLink | TikOps | Tiktory | Your Bot |
|-------|-----------|-----------|---------|--------|---------|----------|
| Chat messages | Y | Y | Y | Y | Y | **Y** |
| Any gift | Y | Y | Y | Y | Y | - |
| Gift by coin threshold | Y | Y | - | Y | - | - |
| Specific gift IDs | Y | Y | - | - | - | - |
| Gift combos/repeats | Y | - | - | - | - | - |
| Follow | Y | Y | Y | Y | Y | - |
| Like (individual) | Y | Y | Y | Y | - | - |
| Like threshold | Y | Y | - | - | - | - |
| Share | Y | Y | - | - | - | - |
| Subscribe / Superfan | Y | Y | - | - | - | - |
| Fan club join | - | Y | - | - | - | - |
| Viewer count milestone | Y | Y | - | - | - | - |
| Raid | - | Y | - | - | - | - |
| Shop purchase | - | Y | - | - | - | - |
| First activity | - | Y | - | - | - | - |
| Gifter level-up | - | Y | - | - | - | - |
| Sub level-up | - | Y | - | - | - | - |
| Top gifter rank | - | Y | - | - | - | - |
| Chat keyword match | Y | Y | - | - | - | - |
| Channel points redemption | Y | - | - | - | - | - |

**BetterTok leads with 17 trigger types. TikFinity close behind. All available via tiktok-live-connector WebcastEvents.**

### Actions (What Happens When Triggered)

| Action | TikFinity | BetterTok | TikLink | TikOps |
|--------|-----------|-----------|---------|--------|
| Play sound | Y | Y | - | Y |
| TTS (text-to-speech) | Y (100+ voices) | Y (100+ voices) | - | Y (Google Cloud) |
| Premium TTS voices | Pro only | Creator plan | - | - |
| Overlay animation | Y | Y | Y | Y |
| Switch OBS scene | Y | Y | - | - |
| Toggle OBS source | Y | Y | - | - |
| Discord webhook | Y | Y | - | - |
| Keystroke injection | Pro only | Y | - | - |
| Alert text display | Y | Y | Y | Y |
| IFTTT / smart home | Y | - | - | - |
| Streamer.bot trigger | Y | - | - | - |
| VoiceMod integration | Y | - | - | - |
| Per-action cooldowns | Y | Y | - | - |
| Role gating | Y | Y | - | - |

### Overlays & Widgets

| Widget | TikFinity | BetterTok | TikLink | TikOps | Tiktory |
|--------|-----------|-----------|---------|--------|---------|
| Goal bars (likes/follows/coins) | Y | Y | - | Y | Y |
| Top gifters leaderboard | Pro | Y | Y | Y | Y |
| Latest follower/gifter/etc | Y | Y | - | Y | - |
| Chat feed overlay | Y | Y | - | - | Y |
| Gift feed overlay | Y | Y | - | Y | Y |
| Gift cannon/animations | Y | Y | - | - | - |
| Like fountain | Y | Y | - | - | - |
| Timer / countdown | Y | Y | Y | - | Y |
| Auction board | - | Y | Y | - | - |
| Coin match / battle | - | Y | Y | - | - |
| Spin wheel | Y | - | - | - | - |
| Interactive games | Y (MC, GTA) | Y (dice, spin, etc) | Y (MC, GTA) | - | Y |
| Webcam borders | Y | - | - | - | - |
| Song request display | Y | Y | - | - | Y |
| Social media links | - | Y | - | - | - |
| Profile cards (Roblox/MC) | - | Y | - | - | - |
| Subathon timer | Y | - | - | - | - |
| Rotator (multi-widget) | - | - | - | Y | - |
| Themed overlay packs | Y | 200+ themes | - | - | Y |

### Platform & Integrations

| Feature | TikFinity | BetterTok | TikLink | TikOps |
|---------|-----------|-----------|---------|--------|
| Web app | Y | Y | Y | Y |
| Desktop app | Y (Windows only) | Y (Win/Mac/Linux) | Y | - |
| Mobile app | Y (iOS/Android) | - | Mobile support | - |
| Browser extension | - | Y (Chrome/Firefox) | - | - |
| Discord bot | Via webhooks | Dedicated bot | - | - |
| OBS integration | Y | Y | Y | Y |
| Streamlabs | Y | Y | Likely | Y |
| TikTok Live Studio | Y | Y | Y | Y |
| Elgato Stream Deck | - | Y | - | - |
| Spotify | Y | Y | - | Y |
| Minecraft server | Y | - | Y | - |
| GTA 5 | Y | - | Y | - |
| Streamer.bot | Y | - | - | - |
| VoiceMod | Y | - | - | - |
| IFTTT | Y | - | - | - |
| Developer API / WebSocket | Y | - | - | - |
| Webhooks (outbound) | Y | - | - | - |

### Additional Features

| Feature | TikFinity | BetterTok | TikLink | TikOps |
|---------|-----------|-----------|---------|--------|
| Chatbot / auto-responses | Y | Y | - | - |
| Channel points system | Y | Y | - | - |
| Giveaways | - | Y | - | - |
| Gift calculator | - | Y (free tool) | - | - |
| Gift database | - | 1400+ gifts | - | - |
| Sticker maker | - | Y (free tool) | - | - |
| Stream profiles (presets) | Pro | - | - | - |
| Import/export settings | Pro | - | - | - |
| Agency platform | Y | - | - | - |
| Analytics dashboard | - | Y | - | - |
| Anti-mention protection | - | - | - | - |
| Auto live roles (Discord) | - | Y | - | - |
| XP/points in Discord | - | Y | - | - |

---

## Ecosystem Architecture (Critical)

All third-party TikTok LIVE tools depend on reverse-engineered access to TikTok's internal WebCast push service. There is NO official public API for LIVE events.

### Signing Backends

| Backend | URL | Powers | Pricing |
|---------|-----|--------|---------|
| **Euler Stream** | eulerstream.com | tiktok-live-connector (Node.js), TikTokLive (Python) | Free: 1K req/day, 10 WebSockets. Pro: $50/mo |
| **Tik.Tools** | tik.tools | Own SDK (`tiktok-live-api`), Unreal Engine plugin | Own infrastructure |

**Your bot uses tiktok-live-connector which uses Euler Stream. Same foundation as TikFinity.**

### Open Source Libraries

| Library | Language | Status | Stars |
|---------|----------|--------|-------|
| TikTok-Live-Connector | Node.js | Active (v2.4.0) | ~1.5K |
| TikTokLive | Python | Active (v6.6.5) | — |
| TikTokLiveJava | Java | Active | — |
| TikTokLiveRust | Rust | Active | — |
| TikTokLiveSharp | C# / Unity | Active | — |
| GoTikTokLive | Go | Active | — |

---

## Discord Notification Bots (Adjacent Market)

| Bot | Free Tier | Paid | Differentiator |
|-----|-----------|------|----------------|
| FreshTok | 1 creator | $1/slot, LIVE needs paid | TikTok-focused |
| PingSync | 1 TikTok Live + 1 Video | Premium for unlimited | Free LIVE notifications |
| Pingcord | Freemium | — | Multi-platform |
| NotifyMe | 35 accounts | $99-374 lifetime | Lifetime pricing |
| Noti | Freemium | — | Multi-platform |
| TikNotify | 1 streamer | $3.99/mo | <30s latency on Premium |

---

## Free/Open Source Tools Worth Studying

| Project | What It Does |
|---------|-------------|
| Social Stream Ninja | Multi-platform chat consolidation, GPLv3, browser extension + web |
| TikTok-Chat-Reader | Web UI for chat/gifts, demo app by zerodytrash |
| TikTokStreamingToolkit | Node.js OBS widgets + HUE light integration |
| streamer-alerts-discord-bot | Multi-platform alerts to Discord, no API keys |
| tiktok-alerts-discord-bot | TikTok LIVE events to Discord |

---

## Adjacent Tools (Multi-Platform)

| Tool | TikTok Support | Free | Key Feature |
|------|---------------|------|-------------|
| Streamlabs | Themes/overlays | Core free | Dual output (H+V) |
| SE.Live | Native login | 100% free | OBS multistream plugin |
| Lumia Stream | Gift/like/share alerts | Core free | Smart light integration |
| Tangia | Full support | Freemium | AI voice clone TTS |
| Meld Studio | Multi-canvas | 100% free | Modern GPU streaming software |
| Streamer.bot | Via TikFinity only | Free | Deep automation |
| Touch Portal | Via plugins | $12.99 one-time | Phone as Stream Deck |

---

## Analytics Platforms

| Platform | Focus | Pricing |
|----------|-------|---------|
| TikTokStats.com | LIVE streaming trends | Free |
| Streams Charts | Multi-platform analytics | Freemium |
| EchoTik | TikTok Shop analytics | From $9.90/mo |
| Stickler | Live commerce analytics | SaaS (won TikTok award) |
| Tingtalks Data | Engagement curves, sentiment | Paid |
| SocialBlade | Creator stats | Free core |

---

## Key Takeaways for Our Build

### 1. The stack is the same for everyone
TikFinity, BetterTok, and most tools all use the same unofficial WebCast feed via tiktok-live-connector or TikTokLive (Python). Nobody has official API access for LIVE events. We're on the same footing.

### 2. Feature parity checklist (table stakes)
To match the market, we need:
- All WebcastEvent types relayed (chat, gift, follow, like, share, subscribe, member join, viewer count)
- Configurable trigger → action system
- Sound alerts + TTS
- OBS browser-source overlays (goals, leaderboards, alerts, chat feed)
- Discord integration (webhooks + bot features)
- Auction/battle/competition widgets
- Chatbot with keyword triggers
- Channel points / loyalty system
- Spotify song requests
- Analytics dashboard

### 3. Differentiators to consider
- **BetterTok's free tools** (gift calculator, sticker maker, gift database) drive organic traffic
- **TikFinity's developer API** (WebSocket + webhooks) creates an ecosystem
- **StreamAlert's direct donation** approach bypasses TikTok's 50-67% gift cut
- **ai_licia's AI co-host** is a genuinely novel feature
- **Tangia's AI voice clone TTS** is compelling
- **Cross-platform** (Twitch/Kick/YouTube) would widen the market
- **Self-hosted / open-source core** could be a differentiator against all SaaS competitors

### 4. Pricing sweet spot
- TikFinity: ~$19/mo (market ceiling)
- BetterTok: $9.99/mo
- TikOps: ~$13/mo
- TikLink: ~$8/mo
- StreamDPS: EUR 14.99 one-time
- **50% of market = $5-10/mo range, or a one-time/lifetime option**

### 5. Risk
The entire ecosystem is built on reverse-engineered access. TikTok could break everyone at any time. Euler Stream ($50/mo at scale) is a dependency. Plan for resilience.
