# Architecture

This document explains how Krikbuzz Live is structured internally. For setup, endpoints, and test results, see [README.md](./README.md).

## Table of Contents

- [System Overview](#system-overview)
- [Data Models and Indexes](#data-models-and-indexes)
- [Path of One Ball](#path-of-one-ball)
- [WebSocket Reconnect and Replay](#websocket-reconnect-and-replay)
- [Preventing Invented Statistics and Moderation](#preventing-invented-statistics-and-moderation)
- [Prediction Locking, Auth, and Roles](#prediction-locking-auth-and-roles)
- [Redis Scaling and Limits](#redis-scaling-and-limits)
- [What Breaks First at 100,000 Fans](#what-breaks-first-at-100000-fans)
- [Trade-offs and Known Limits](#trade-offs-and-known-limits)

## System Overview

```mermaid
flowchart LR
  Sim[Demo Simulator] -->|Save Ball| DB[(MongoDB)]
  Sim -->|Publish Event| Redis[(Redis, optional, not used live)]
  Redis -->|Fan-out| WS1[Instance 1 /ws]
  Redis -->|Fan-out| WS2[Instance 2 /ws]
  WS1 --> Clients[React PWA Clients]
  WS2 --> Clients
  Clients -->|REST| API[Express REST API]
  API --> DB
  API -->|Moderation / Q&A| LLM[Gemini / Groq]
  Sim -->|Wicket Alert| Push[Web Push]
```

## Data Models and Indexes

| Model              | Key Fields                                                                                                                         | Indexes                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `User`             | `email`, `passwordHash`, `name`, `role` (`fan` \| `admin`)                                                                         | Unique `{ email: 1 }`                                             |
| `Match`            | `matchId`, `title`, `format`, `status`, `currentCycle`, `lastSeq`                                                                  | Unique `{ matchId: 1 }`                                           |
| `Ball`             | `matchId`, `seq`, `cycle`, `innings`, `over`, `batter`, `nonStriker`, `bowler`, `runs`, `extras`, `wicket`, `totals`, `commentary` | Unique `{ matchId: 1, seq: 1 }`, `{ matchId: 1, cycle: 1 }`       |
| `Prediction`       | `userId`, `matchId`, `cycle`, `innings`, `over`, `bucket`, `points`, `settled`                                                     | Unique `{ userId: 1, matchId: 1, cycle: 1, innings: 1, over: 1 }` |
| `ChatMessage`      | `matchId`, `userId`, `name`, `text`                                                                                                | `{ matchId: 1 }`                                                  |
| `CommentaryCache`  | `matchId`, `scriptIndex`, `text`                                                                                                   | Unique `{ matchId: 1, scriptIndex: 1 }`                           |
| `InningsSummary`   | `matchId`, `cycle`, `innings`, `highlights`                                                                                        | Unique `{ matchId: 1, cycle: 1, innings: 1 }`                     |
| `PushSubscription` | `userId`, `endpoint`, `keys`, `lastSentAt`                                                                                         | Unique `{ endpoint: 1 }`, `{ userId: 1 }`                         |

## Path of One Ball

1. Every 2.5 seconds, the leader's `bowlNextBall()` in `server/src/simulator/demoSimulator.js` reads the next delivery from the deterministic `matchScript.js` array.
2. It checks `CommentaryCache` for `scriptIndex`; if missing, `commentary` starts as `null` and a background batch of 10 upcoming balls is scheduled.
3. `Ball.create(...)` persists the delivery to MongoDB before any broadcast.
4. `broadcastBall()` publishes the ball to Redis (or delivers locally if Redis is disabled), updates the in-memory `recentSerialized` cache (last 300 balls), and fans out to connected WebSocket clients.
5. If `commentary` was `null`, a template fallback is saved and broadcast as `type: "commentary"`.
6. If the over or innings ended, `settleOver()` scores predictions and broadcasts `type: "leaderboard"`. If the innings ended, `generateInningsSummary()` creates and broadcasts `type: "summary"`. If a wicket fell, `sendWicketPush()` notifies subscribers.
7. Cycles older than the last 3 are deleted from `Ball`.

## WebSocket Reconnect and Replay

```mermaid
sequenceDiagram
  participant C as Client
  participant S as /ws Server
  participant DB as MongoDB

  C->>S: Connect /ws?matchId=demo&since=40
  Note over S: Set client state = replaying
  S->>DB: Ball.find(seq > 40).sort(seq: 1)
  DB-->>S: Balls 41, 42
  S-->>C: Send balls 41, 42 (chunked)
  Note over S: Live ball 43 arrives -> buffered
  S-->>C: Drain buffer (seq > 42) -> ball 43
  Note over S: Set client state = live
```

- Connecting without `since` skips replay and enters `live` immediately.
- Each instance tracks `lastDeliveredByMatch`; if a Redis event skips a `seq`, it fetches missing balls from MongoDB in order and never sends a `seq` twice.

## Preventing Invented Statistics and Moderation

- **Commentary & Summaries**: `validateCommentaryNumbers` and `validateSummaryNumbers` extract all numbers from LLM output and reject any line containing a number not present in that ball's or innings' data, falling back to deterministic templates. Template fallbacks are never cached in `CommentaryCache`.
- **Ask the Match**: The LLM only returns `{ intent, player, team }` JSON validated with `zod`. The server computes all numbers and sentences directly from stored `Ball` documents of the current cycle. If the LLM fails, `classifyQuestionKeywords` handles common intents.
- **Chat Moderation**: `moderateChat` checks `BLOCKED_WORDS` (whole-word patterns including spaced/punctuated obfuscations) before calling the LLM; `422` responses are never saved.

## Prediction Locking, Auth, and Roles

- `getOpenOver()` derives the only open `(cycle, innings, over)` from `demoSimulator` state. Any request for a different over returns `409`; duplicate submissions hit the unique index and return `409`.
- `requireAuth` verifies `Bearer` JWTs; `requireRole('admin')` protects `POST /api/matches/:id/simulate`. Signup always creates `fan`.

## Redis Scaling and Limits

- When `REDIS_URL` is set, instances compete for `krikbuzz:leader:demo` (`SET ... NX PX 1500`) renewed every `400ms` via an atomic Lua script. Only the leader bowls, generates commentary/summaries, and sends wicket pushes.
- If Redis disconnects, a `1.5s` MongoDB poller keeps connected clients on both instances receiving balls, and rate limiting falls back to in-memory.
- **Known limit**: During a leader failover or Redis outage, there can be up to about a 20-second pause before polling/takeover settles; Redis is not used on the live Render single-instance deployment.

## What Breaks First at 100,000 Fans

1. **Single-process WebSocket fan-out**: Sending 100,000 `ws.send()` calls in one Node event loop every 2.5s will saturate CPU and socket buffers; this would require sharding WebSocket connections across many worker processes behind a load balancer.
2. **MongoDB connection & query load**: 100,000 clients reconnecting at once with `since` would overwhelm MongoDB if they miss the 300-ball in-memory cache.
3. **Web Push fan-out**: `sendWicketPush` iterates all `PushSubscription` documents in memory; at 100,000 subscribers it would need a job queue and batched workers.

## Trade-offs and Known Limits

- The simulator script is deterministic and loops every ~251 balls, which keeps demo state predictable but means `cycle` increments continuously.
- - Chat and Ask rate limits use Redis sorted sets when Redis is up, and per-instance memory otherwise.
- - Only the last 3 match loops are kept, so a `since` older than that returns only what is still stored.
- - The number check catches invented figures, but not a wrong non-numeric claim in AI commentary.
- - If both LLM providers fail, chat moderation relies on the blocklist alone.
