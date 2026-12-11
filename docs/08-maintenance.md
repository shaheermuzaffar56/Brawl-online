# 08 · Maintenance, Known Issues and Roadmap

## 1. Versioning and branching

- [Semantic Versioning](https://semver.org): `MAJOR.MINOR.PATCH`. Changes go in [CHANGELOG.md](../CHANGELOG.md) under *Unreleased* until a version is tagged.
- `main` is always deployable; Render and Netlify deploy it on push.
- Work on `feature/<name>` or `fix/<name>` branches and open a pull request.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`. See [CONTRIBUTING.md](../CONTRIBUTING.md).

## 2. Common changes

| Task | Where | Also update |
|---|---|---|
| Tune a weapon (damage, fire rate, ammo) | `shared/constants.js` → `WEAPONS` | [09 §3.3](09-data-dictionary.md#33-weapons), user manual |
| Change round length or score limits | `shared/constants.js` → `ROUND_MS`, `MODES` | Mode text in `public/js/ui.js` (`modeDescriptions`) |
| Add a map | 22-row half map in `HALF_MAPS` (`shared/maps.js`); name in `MAPS` (`constants.js`); colours in `renderer.js` | Run `npm test` (T-01, T-03 check size, border and reachability) |
| Add a weapon | `WEAPONS`; pickup letter in `PICKUP_TILES` (`maps.js`); behaviour in `Room.tryFire` | Renderer and HUD labels |
| Change bot difficulty | `server/game/BotBrain.js` → `SIGHT_RANGE`, `REACTION_TIME`, `REPATH_INTERVAL`, wobble; `BOT_SPEED` | — |
| Change room limits | `MAX_PLAYERS` (`constants.js`); `MAX_ROOMS`, `MAX_CONNECTIONS` (env) | — |
| Change rate limits | `new RateLimiter(…)` calls in `socketHandlers.js` | [04 API](04-api-reference.md). Speed is bounded by `inputBudget` in `Room.tick`, not by these limits |

Because `shared/` is used by both client and server, a tuning change applies everywhere after one redeploy of **both** the server (Render) and the client (Netlify).

## 3. Code health summary

| Area | State |
|---|---|
| Size | ~2,900 lines of JavaScript/HTML across 20 files; 2 runtime dependencies (`express`, `socket.io`) |
| Tests | 49 automated (42 in v1.0, 7 added in v1.1), 98.5% line coverage of the v1.0 server files |
| Untested | `server/index.js`, `socketHandlers.js`, all of `public/` |
| Lint / format | No linter configured |

## 4. Known issues and limitations

| # | Issue | Impact | Suggested fix |
|---|---|---|---|
| ~~K1~~ | **Fixed.** Input flooding speed-up: a client sending inputs at the 40/s rate limit moved at ~293 px/s instead of 220. | — | Each player now has an `inputBudget` that refills by one input per tick (max 3 banked), so sustained speed is capped at `PLAYER_SPEED`. Regression test T-42; re-measured in [05 P-02](05-testing.md#6-measurements). |
| K2 | No lag compensation for hits | High-ping players must lead their shots | Server-side rewind of target positions |
| K3 | No CI workflow (`.github/workflows/` does not exist) | Broken tests can reach `main` and deploy | Add GitHub Actions: `npm ci && npm test` on Node 20 and 22, plus a `/healthz` smoke test |
| K4 | Single process; rooms live in memory | A restart ends all matches; one instance caps concurrency | Socket.IO Redis adapter + sticky sessions |
| K5 | Free hosting sleeps when idle | 30–60 s first load | Paid instance or an uptime ping |
| K6 | `MAX_CONNECTIONS` check uses `>` | One more connection than the limit is accepted | Use `>=` |
| K7 | Server CSP allows `connect-src ws: wss:` (any host) | Weaker than the Netlify CSP, which pins the server URL | Use `'self'` plus the configured origin |
| K8 | `profile:set` during a match does nothing until the next join | Name changes are not visible mid-match | Document, or apply to the current player |
| K9 | Browser tests run by hand | UI regressions could slip | Playwright in CI |
| K10 | No accounts, chat, sound or persistent stats | Limited retention | See roadmap |
| K11 | Touch controls not yet re-checked on a real device after the lobby redesign (M-01) | Possible mobile usability issues | Run M-01 before demos |

## 5. Technical debt

| Item | Location | Note |
|---|---|---|
| `main.js` mixes networking, prediction, effects and the frame loop (341 lines) | `public/js/main.js` | Could split into `net.js` and `effects.js` if it grows |
| Magic numbers in the client (`INTERP_MS`, correction threshold 120 px, interpolation jump 150 px) | `main.js` | Move to `shared/constants.js` if tuned often |
| Bot names and colours hard-coded | `Room.js` | Fine for now |
| README quick-start URL uses a placeholder repository name | `README.md` | Replace with the real GitHub URL |

## 6. Scaling path

```mermaid
flowchart LR
  LB["Load balancer<br/>sticky sessions"] --> A["Game server A"]
  LB --> B["Game server B"]
  A <--> R[("Redis<br/>Socket.IO adapter<br/>+ public room list")]
  B <--> R
```

A room must stay on one process (its simulation is in memory), so scaling means routing every player of a room to the same instance and sharing only the lobby list and broadcasts through Redis.

## 7. Roadmap

| Version | Planned |
|---|---|
| 1.0.1 | Fix K6, K7; add CI (K3) (K1 already fixed) |
| 1.1 | Sound effects, mobile aim assist, a third map |
| 1.2 | Lag compensation, Playwright tests in CI |
| 2.0 | Accounts, persistent stats, global leaderboard, horizontal scaling |
