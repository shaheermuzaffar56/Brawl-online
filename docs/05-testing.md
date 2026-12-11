# 05 · Test Plan and Test Report

## 1. Test strategy

```mermaid
flowchart BT
  U["Unit · 15 tests<br/>physics, maps, validation, rate limiter"]
  C["Component · 27 tests<br/>Room simulation, RoomManager lifecycle"]
  I["Integration · 4 scenarios<br/>real server + browsers (Playwright, manual run)"]
  M["Manual / exploratory<br/>real phone + PC"]
  U --> C --> I --> M
```

| Level | Tool | Scope | Automated |
|---|---|---|---|
| Unit | `node:test` + `node:assert/strict` | Pure functions in `shared/` and `server/game/validation.js`, `RateLimiter` | Yes |
| Component | `node:test` | `Room` with a fake clock and seeded RNG; `RoomManager` | Yes |
| Integration | Playwright (run by hand) | Real server + two browser viewports in one match | No |
| Manual | Phone + PC | Controls, readability, feel | No |
| Measurement | Node scripts | Snapshot size, movement speed under input flooding | One-off |

**Determinism.** Tests build rooms with `now: () => t` (a clock the test advances) and a Park–Miller seeded RNG, so spawns, spreads and bot decisions are the same on every run.

**Not covered by automated tests:** `server/index.js` (loop and HTTP), `socketHandlers.js`, everything in `public/`. These are covered by integration runs I-01 to I-04.

## 2. Test environment

| Item | Value |
|---|---|
| OS | Linux (developer machine) |
| Node.js | 20+ (`engines`), Docker image uses 22 |
| Browsers (integration) | Chromium via Playwright, 1200×750 desktop and 844×390 touch viewports |
| Command | `npm test` → `node --test "tests/**/*.test.js"` |
| Coverage | `node --test --experimental-test-coverage "tests/**/*.test.js"` |

## 3. Entry and exit criteria

| | Criteria |
|---|---|
| Entry | Code builds and starts locally; requirement IDs assigned |
| Exit | All automated tests pass; I-01 to I-04 pass; no open High-severity defects; known limitations documented in [08](08-maintenance.md) |

## 4. Automated test cases

| ID | Suite (file) | Test | Requirement | Result |
|---|---|---|---|---|
| T-01 | physics | Every map has correct size, solid border, mirrored pickups | FR-G11 | Pass |
| T-02 | physics | Unknown map throws | FR-G11 | Pass |
| T-03 | physics | All open tiles reachable (no sealed areas) | FR-G11, FR-G12 | Pass |
| T-04 | physics | Outside the map counts as solid | FR-G1 | Pass |
| T-05 | physics | Movement stops at walls and slides along them | FR-G1 | Pass |
| T-06 | physics | Diagonal movement is not faster | FR-G1 | Pass |
| T-07 | physics | Line of sight blocked by walls | FR-G12 | Pass |
| T-08 | physics | Angle difference wraps around ±π | FR-G12 | Pass |
| T-09 | validation | Names trimmed, markup stripped, length-limited | FR-L1, NFR-2 | Pass |
| T-10 | validation | Profile falls back to safe defaults | FR-L1, NFR-2 | Pass |
| T-11 | validation | Room codes match alphabet and length | FR-L5 | Pass |
| T-12 | validation | Create options whitelisted (incl. `__proto__`) | FR-L4, NFR-2 | Pass |
| T-13 | validation | Malformed and replayed inputs rejected | NFR-1, NFR-2 | Pass |
| T-14 | validation | Inputs clamped (no oversized move vector) | NFR-1 | Pass |
| T-15 | validation | Rate limiter blocks and refills | NFR-3 | Pass |
| T-16 | room | Players spawn alive in open ground at full HP | FR-G7 | Pass |
| T-17 | room | One input moves exactly `PLAYER_SPEED × INPUT_DT` | FR-G1 | Pass |
| T-18 | room | Duplicate / out-of-order inputs ignored | NFR-1 | Pass |
| T-19 | room | Pistol damage and fire rate enforced | FR-G2 | Pass |
| T-20 | room | Kill → score, death, respawn after 3 s | FR-G7 | Pass |
| T-21 | room | No friendly fire in TDM | FR-G9 | Pass |
| T-22 | room | Teams balanced | FR-G9 | Pass |
| T-23 | room | Pickup gives one mag; empty → pistol | FR-G3, FR-G4 | Pass |
| T-24 | room | Swap toggles pistol / special | FR-G5 | Pass |
| T-25 | room | Rocket splash damage; self-damage halved | FR-G6 | Pass |
| T-26 | room | Grenade travels, waits for fuse, explodes | FR-G6, FR-G15 | Pass |
| T-27 | room | Round ends at score limit, restarts clean | FR-G8, FR-G10 | Pass |
| T-28 | room | Round ends when timer runs out | FR-G10 | Pass |
| T-29 | room | Bots fill to minimum and leave as humans join | FR-G12 | Pass |
| T-30 | room | Room refuses humans past 10 | FR-G14 | Pass |
| T-31 | room | Bots fight each other unattended (a kill within a simulated minute) | FR-G12 | Pass |
| T-32 | room | Snapshot has every field the client draws and is under 4 KB | NFR-4 | Pass |
| T-33 | manager | Create, join by code, leave | FR-L4, FR-L5 | Pass |
| T-34 | manager | Room destroyed when last human leaves | NFR-6 | Pass |
| T-35 | manager | Unknown codes and practice rooms not joinable | FR-L5, FR-L6 | Pass |
| T-36 | manager | One room per player | FR-L3 – FR-L6 | Pass |
| T-37 | manager | Only public, non-practice rooms listed | FR-L2, FR-L6 | Pass |
| T-38 | manager | Quick play joins fullest room or creates one | FR-L3 | Pass |
| T-39 | manager | Capacity limit enforced | NFR-12 | Pass |
| T-40 | manager | Room codes unique | FR-L4 | Pass |
| T-41 | room | TDM teams stay balanced as humans replace bots (regression for BUG-01) | FR-G9 | Pass |
| T-42 | room | Flooding inputs at 40/s for 2 s does not move a player faster than `PLAYER_SPEED` (regression for K1) | FR-G1, NFR-1 | Pass |

| T-43 | room | Hit events carry the damage dealt and the target position (used for damage numbers) | FR-G16 | Pass |
| T-44 | room | Damage shown never exceeds the health the target had left | FR-G16 | Pass |
| T-45 | effects | The canvas ease-out curve starts at 0, ends at 1 and never goes backwards | FR-G16 | Pass |
| T-46 | effects | Shotgun pellets hitting one target within 90 ms show as one combined number | FR-G16 | Pass |
| T-47 | effects | Hits further apart, or on different targets, get their own numbers | FR-G16 | Pass |
| T-48 | effects | Screen shake is capped at 14 px, fades out and stops completely | FR-G16 | Pass |
| T-49 | effects | Damage numbers and respawn rings are removed when their animation ends | FR-G16 | Pass |

**Result (2026-12-11): 49 / 49 passing**, about 0.4 s. T-43 and T-44 were written first and seen failing before the server change (test-driven). T-45 to T-49 were checked by deliberately breaking `effects.js` (merge window set to 0, shake cap removed): T-46 and T-48 failed as expected, then passed again once the code was restored.

**v1.1 browser checks (2026-12-11, Chromium via Playwright):** the How to play dialog opens on the first visit and closes with "Got it"; a practice match was played for about 12 s with movement, aiming and firing, with no console errors and no server errors; each new effect was drawn mid-animation and checked by eye (damage numbers including a merged shotgun total, respawn ring, low-health vignette).

### 4.1 Coverage

| File | Lines | Branches | Functions | Uncovered |
|---|---|---|---|---|
| `server/game/BotBrain.js` | 100% | 88% | 100% | — |
| `server/game/RateLimiter.js` | 100% | 100% | 67% | — |
| `server/game/Room.js` | 99.3% | 88.2% | 91.7% | 375–377 (`winnerLabel` for team draws) |
| `server/game/RoomManager.js` | 90.8% | 76% | 80% | 32 (code generation failure), 105–107 (`roomOf`), 117–124 (`tickAll`, `stats`) |
| `server/game/validation.js` | 100% | 89.7% | 100% | — |
| `shared/maps.js` | 100% | 93.3% | 100% | — |
| `shared/physics.js` | 100% | 92.9% | 100% | — |
| **All tested files** | **98.5%** | **87.7%** | **90.1%** | |

## 5. Integration and manual test cases

| ID | Scenario | Steps | Expected | Result |
|---|---|---|---|---|
| I-01 | Crossplay private match | 1. Desktop browser (1200×750) creates a private TDM match on Streets with bots. 2. Touch browser (844×390) enters the code. | Both in the same room on opposite or balanced teams; both visible; bots fill to 4 | Pass (found BUG-01, fixed) |
| I-02 | Practice | Click **Practice vs bots** | Room with 5 bots; not in public list; code cannot be joined | Pass |
| I-03 | Room cleanup | Close both browsers | `/healthz` reports 0 rooms; log shows `room.closed` | Pass |
| I-04 | Health endpoint | `GET /healthz` | 200 with `status, uptimeSec, rooms, players, bots` | Pass |
| I-05 | Split hosting | Build with `GAME_SERVER_URL`, serve `dist/`, open page | Page connects to the Render server; CSP allows only that host | Pass (deployed) |
| M-01 | Touch controls | Real phone, landscape | Left stick moves, right stick aims, fires past 60% | **Open** — re-run on target device before demo |
| M-02 | Reconnect | Stop the server mid-match | Client returns to lobby with "Connection lost"; status shows "Reconnecting…" | To run |
| M-03 | Rate limit message | Click Quick play/Leave rapidly 12+ times | "Slow down a little." appears; server stays healthy | To run |
| M-04 | Name sanitising | Name `<b>Hi</b>` | Shows as `bHib` for others | To run |

## 6. Measurements

| ID | What | Method | Result | Requirement |
|---|---|---|---|---|
| P-01 | Snapshot size, full room | 1 human + 9 bots simulated for 2 minutes; largest `JSON.stringify(snapshot)` | **3085 bytes** (< 4 KB) | NFR-4 ✔ |
| P-02 | Movement speed under input flooding | Feed inputs at the 40/s rate limit with `mx = 1` | Before fix: **293 px/s**. After fix: **227 px/s** over 2 s (the extra is the one-time 3-input burst); 30 inputs/s gives 216 px/s | NFR-1 ✔ (K1 fixed) |

## 7. Defects

| ID | Found in | Severity | Description | Status |
|---|---|---|---|---|
| BUG-01 | I-01 (TDM, Streets) | Medium | When a second human joined a TDM room with bots, teams could end up 3 v 1: humans were balanced against bots and the wrong bot was removed. | **Fixed** — humans balance against humans; bots switch sides (`Room.rebalanceBotTeams`). Covered by T-41. |
| K1 | P-02 | Medium | Server applies every queued input as 1/30 s of movement, but accepts up to 40 inputs/s, so a modified client can move ~33% faster. | **Fixed** — per-player movement budget in `Room.tick`. Covered by T-42. |

## 8. Recommended additional tests

| Gap | Suggested test |
|---|---|
| Team draw winner | Room test: equal team scores at timeout → `winner === 'Draw'` (covers lines 375–377) |
| Socket layer | Start the server on a random port in a test; use `socket.io-client` to check `match:join` errors and rate-limit replies |
| `/healthz` | HTTP test that boots `server/index.js` and checks the JSON shape (this was the planned CI smoke test) |
| Client | Playwright: lobby renders, Quick play enters a match, HUD shows timer |

## 9. Traceability
The full requirement → design → code → test matrix is in [11 Traceability matrix](11-traceability-matrix.md).
