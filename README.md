# Krikbuzz Live

I built Krikbuzz Live, a real-time T20 cricket match centre with live ball-by-ball streaming, over-by-over predictions, moderated fan chat, AI match Q&A, innings summaries, and wicket push alerts.

- Live deployment: https://krikbuzz-live-k7nh.onrender.com
- Architecture and design details: [ARCHITECTURE.md](./ARCHITECTURE.md)

## Screenshots

### Desktop

![Krikbuzz Live desktop match centre](./docs/screenshots/Screenshot%202026-12-27%20154624.png)
_Desktop match centre with sticky score header, timeline feed, and chat._

![Krikbuzz Live desktop predictions and leaderboard](./docs/screenshots/Screenshot%202026-12-27%20154639.png)
_Over prediction and leaderboard view._

![Krikbuzz Live desktop ask and chat](./docs/screenshots/Screenshot%202026-12-27%20154719.png)
_Ask the match and live chat._

### Mobile

<img src="./docs/screenshots/mobile-preview1.jpeg" alt="Krikbuzz Live mobile scoreboard and feed" width="260" /> <img src="./docs/screenshots/mobile-preview2.jpeg" alt="Krikbuzz Live mobile tabs and chat" width="260" />

_Mobile layout with bottom navigation tabs._

## Features

- Always-live T20 match simulator (`demo`) bowling one delivery every 2.5 seconds and looping across cycles.
- WebSocket streaming with gap-free `seq` replay on reconnect.
- Over-by-over run-bucket predictions (`0-5`, `6-10`, `11+`) with live leaderboard updates.
- Fan chat with rate limiting and AI-powered abuse detection.
- Text and voice "Ask the match" Q&A computed from stored deliveries.
- Three-highlight innings summaries generated when an innings ends.
- Installable PWA with offline shell/scorecard caching and Web Push wicket alerts.

## Tech Stack

| Layer              | Technology                                                              |
| ------------------ | ----------------------------------------------------------------------- |
| Frontend           | React 19, Vite, Tailwind CSS v4, Framer Motion                          |
| Backend            | Node.js, Express 5, `ws` WebSockets                                     |
| Database           | MongoDB with Mongoose                                                   |
| Validation & Auth  | Zod, JWT (`jsonwebtoken`), `bcrypt`                                     |
| Scaling (optional) | Redis (`ioredis`) pub/sub and leader lock                               |
| AI & Push          | Gemini API(`gemini-3.5-flash-lite`), Groq API(`allam-2-7b`), `web-push` |
| Testing            | Vitest                                                                  |

## Setup and Environment Variables

1. Install dependencies and build the client:
   ```powershell
   npm install --prefix server
   npm install --prefix client
   npm run build
   ```
2. Create `server/.env` with these variable names (no values committed):

| Variable            | Purpose                                             |
| ------------------- | --------------------------------------------------- |
| `PORT`              | HTTP and WebSocket port (default `4000`)            |
| `MONGODB_URI`       | MongoDB connection string                           |
| `JWT_SECRET`        | Secret for signing JWTs                             |
| `JWT_EXPIRES_IN`    | Token lifetime (e.g. `7d`)                          |
| `ADMIN_EMAIL`       | Seeded admin email                                  |
| `ADMIN_PASSWORD`    | Seeded admin password (min 6 chars)                 |
| `ADMIN_NAME`        | Seeded admin display name                           |
| `GEMINI_API_KEY`    | Optional Gemini API key                             |
| `GEMINI_MODEL`      | Gemini model name (default `gemini-3.5-flash-lite`) |
| `GROQ_API_KEY`      | Optional Groq fallback API key                      |
| `GROQ_MODEL`        | Groq model name                                     |
| `VAPID_PUBLIC_KEY`  | Optional Web Push public key                        |
| `VAPID_PRIVATE_KEY` | Optional Web Push private key                       |
| `VAPID_SUBJECT`     | Web Push contact URI                                |
| `REDIS_URL`         | Optional Redis URL for multi-instance scaling       |

3. Start the server:
   ```powershell
   npm start
   ```

## API and WebSocket Messages

### HTTP Endpoints

| Method & Path                            | Auth   | Purpose                                             |
| ---------------------------------------- | ------ | --------------------------------------------------- |
| `GET /api/health`                        | Public | Returns `{"status":"ok"}`                           |
| `POST /api/auth/signup`                  | Public | Creates a `fan` user, returns `{token, user}`       |
| `POST /api/auth/login`                   | Public | Authenticates user, returns `{token, user}`         |
| `GET /api/matches`                       | Public | Lists matches and current `seq`/`cycle`             |
| `GET /api/matches/:id/balls?since=<seq>` | Public | Returns `{balls}` with `seq > since`                |
| `POST /api/matches/:id/simulate`         | Admin  | Bowls the next ball immediately                     |
| `POST /api/matches/:id/predictions`      | User   | Submits `{innings, over, bucket}` for the open over |
| `GET /api/matches/:id/leaderboard`       | Public | Returns ranked `{leaderboard}`                      |
| `GET /api/matches/:id/chat`              | Public | Returns last 50 chat messages                       |
| `POST /api/matches/:id/chat`             | User   | Posts `{text}` (rate-limited, moderated)            |
| `POST /api/matches/:id/ask`              | User   | Answers `{question}` from match data                |
| `GET /api/push/vapid-key`                | Public | Returns `{publicKey}`                               |
| `GET /api/push/status`                   | User   | Returns `{subscribed}`                              |
| `POST /api/push/subscribe`               | User   | Saves Web Push subscription                         |
| `DELETE /api/push/subscribe`             | User   | Removes user's Web Push subscriptions               |

### WebSocket (`/ws?matchId=<id>&since=<seq>`)

- `{"type":"ball","seq":<n>,"ball":{...}}` — live or replayed delivery.
- `{"type":"commentary","ballSeq":<n>,"text":"..."}` — async commentary update.
- `{"type":"leaderboard","leaderboard":[...]}` — updated standings after over scoring.
- `{"type":"chat","message":{...}}` — moderated chat message.
- `{"type":"summary","summary":{...}}` — 3-highlight innings summary.

## Prediction and Scoring Rules

- Only the next over that has not started is open; it locks as soon as its first delivery (including a wide or no-ball) is bowled.
- Buckets are `"0-5"`, `"6-10"`, and `"11+"` runs in that over, counting all runs including extras.
- Scoring: `10` points for an exact bucket match, `3` points for a neighbouring bucket, `0` otherwise.
- Predictions for overs that never happen (e.g., innings ends early) score `0`.

## Testing and Load Results

Run all unit and contract tests from the project root:

```powershell
npm test
```

Run the 50-client WebSocket load test:

```powershell
node scripts/load-test.js "ws://localhost:4000/ws?matchId=demo"
```

Observed results with 50 concurrent WebSocket clients:

| Scenario                    | Balls Observed | Missed Deliveries | Max Live Delay | Notes                                         |
| --------------------------- | -------------- | ----------------- | -------------- | --------------------------------------------- |
| Live (no `since`)           | 24 balls       | 0                 | 110 ms         | —                                             |
| Live with `since=0`         | —              | 0 live missed     | 252 ms         | No gaps or wrong order; 15s reconnect passed  |
| Two local instances + Redis | 23 balls each  | 0 on each         | 3 ms / 7 ms    | 50/50 connected on both; 15s reconnect passed |

The first two rows were measured on the live app before the Redis merge. A later 15-minute live check received 359 balls with none missing or repeated; the longest gap seen by the client was 5.1 s.

## Two-Instance Redis Failover Test

1. Start Redis on port `6379` and set `REDIS_URL=redis://127.0.0.1:6379` in `server/.env`.
2. Start two server instances in separate terminals from `server/`:
   ```powershell
   $env:PORT=4000; npm start
   $env:PORT=4001; npm start
   ```
3. Run `scripts/load-test.js` against both `ws://localhost:4000/ws?matchId=demo` and `ws://localhost:4001/ws?matchId=demo`.
4. Stop the leader terminal (`Ctrl+C`) and observe the other instance log `[Leader] Became leader` and resume bowling from `lastSeq + 1`.
