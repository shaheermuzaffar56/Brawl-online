# 01 · Vision, Scope and Project Plan

| | |
|---|---|
| Project | Maze Brawl (repository: `Brawl-online`) |
| Type | Cross-platform, real-time multiplayer top-down shooter for the browser |
| Team | M. Alrayyan Umar · M. Najam-ul-Hassan · Shaheer Muzaffar |
| Version | 1.1.0 (see [CHANGELOG](../CHANGELOG.md)) |
| Status | Released; deployed as a Netlify client + Render game server |
| Last updated | 2026-12-11 |

---

## 1. Problem statement

Most casual browser shooters either run only on desktop, or let each browser decide its own hits, which makes them trivial to cheat. Players who want a quick match with a friend on a phone and a friend on a laptop usually have to install an app or create an account.

## 2. Vision

> A no-install, no-account arena shooter where a phone player and a PC player can be in the same match within ten seconds of opening a link, and where nobody can cheat by editing the page.

## 3. Goals and success criteria

| # | Goal | Measured by |
|---|---|---|
| G1 | Crossplay between touch and keyboard/mouse | A phone and a PC join the same private match by code (integration test I-01) |
| G2 | Cheat resistance | All rules run on the server; clients send inputs only (NFR-1, tests T-13, T-14, T-18) |
| G3 | Responsive feel on normal home internet | Own movement is predicted locally; others are smoothed (NFR-5) |
| G4 | Always someone to play against | Bots fill empty slots and power practice mode (FR-G12) |
| G5 | Engineered like a production service | Requirements, design, 49 automated tests, health checks, structured logs, repeatable deployment |

## 4. Stakeholders and users

| Stakeholder | Interest |
|---|---|
| **Player** (phone, tablet or PC) | Fast, fair, fun matches without installing anything |
| **Host player** | Creates a private match and shares the code with friends |
| **Operator** | Deploys the server, watches health and logs |
| **Developer / maintainer** | Can tune weapons and add maps in one place (`shared/`) |
| **Instructor / reviewer** | Reviews the requirements, design, tests and demo |

## 5. Scope

### In scope (v1.0)

- Lobby: name, colour and hat; public match list; Quick play; create public or private matches; join by 5-character code; practice against bots
- Two modes (Deathmatch, Team deathmatch) and two maps (Fields, Streets)
- Pistol with infinite ammo, plus assault rifle, shotgun, RPG and grenades as map pickups
- Server-side bots
- Authoritative server with client-side prediction and interpolation
- PC (keyboard + mouse) and touch (twin virtual sticks) controls
- Hosting: one Node.js process, or a static client on Netlify plus a game server on Render

### Out of scope (v1.0)

- User accounts, persistent stats, leaderboards
- Voice or text chat
- Running several server instances behind a load balancer
- Native mobile apps, sound effects

## 6. Technology choices

| Concern | Choice | Why |
|---|---|---|
| Runtime | Node.js 20+ (ES modules) | Same language on client and server, so physics code is shared |
| HTTP | Express 4 | Static files, health check, small JSON API |
| Realtime | Socket.IO 4 | Rooms, acknowledgements, reconnection, polling fallback |
| Rendering | HTML5 Canvas 2D | Runs on every phone and PC browser, no engine needed |
| Client build | None (native ES modules) | Nothing to compile; `scripts/build-static.js` only copies files for Netlify |
| Tests | `node:test` | Built into Node, no test dependency |
| Hosting | Render (server), Netlify (static client), Docker for anywhere else | Free tiers, WebSocket support on Render |

## 7. SDLC model

The project followed an **iterative (incremental) model**. Each iteration ended with a working build.

```mermaid
flowchart LR
  I0["0 · Prototype<br/>single-file, peer-to-peer"] --> I1["1 · Requirements<br/>and design"]
  I1 --> I2["2 · Authoritative<br/>server"]
  I2 --> I3["3 · Browser client"]
  I3 --> I4["4 · Verification<br/>42 tests + browser runs"]
  I4 --> I5["5 · Release<br/>Docker, Render"]
  I5 --> I6["6 · Lobby redesign<br/>+ Netlify split"]
  I6 --> I7["7 · Game feel<br/>+ onboarding (v1.1)"]
  I4 -. "defect BUG-01" .-> I2
```

| Iteration | Goal | Output |
|---|---|---|
| 0. Prototype | Prove game feel and controls | Peer-to-peer single HTML file (v0.1.0). Fun, but any player could edit the page to cheat. |
| 1. Requirements and design | Turn the prototype into a specification; pick client–server | [02 SRS](02-requirements.md), [03 SDD](03-system-design.md) |
| 2. Core server | Simulation, rooms, matchmaking, validation | `server/`, `shared/` |
| 3. Client | Rendering, input, prediction, lobby, HUD | `public/` |
| 4. Verification | Unit, component and multi-browser tests | `tests/`, [05 Testing](05-testing.md) |
| 5. Release | Docker image, Render blueprint, docs | `Dockerfile`, `render.yaml` (v1.0.0) |
| 6. Post-release | New lobby UI; static client on Netlify | `scripts/build-static.js`, `netlify.toml` |
| 7. Game feel and onboarding | Research the genre; add hit, death and respawn feedback and an in-game rules guide; full Figma UI/UX file | [00 Research](00-research.md), `public/js/effects.js`, How to play dialog, [Figma file](https://www.figma.com/design/rNOGMwFdWB4gnKieJfXOdb) (v1.1.0) |

## 8. Work breakdown structure

```mermaid
flowchart TD
  MB["Maze Brawl"] --> S["Server"]
  MB --> C["Client"]
  MB --> SH["Shared kernel"]
  MB --> Q["Quality"]
  MB --> O["Operations"]
  S --> S1["Game loop<br/>index.js"]
  S --> S2["Rooms and matchmaking<br/>RoomManager.js"]
  S --> S3["Simulation<br/>Room.js"]
  S --> S4["Bot AI<br/>BotBrain.js"]
  S --> S5["Validation and rate limits"]
  C --> C1["Lobby and HUD<br/>ui.js"]
  C --> C2["Input<br/>input.js"]
  C --> C3["Netcode<br/>main.js"]
  C --> C4["Renderer<br/>renderer.js"]
  SH --> SH1["constants.js"]
  SH --> SH2["maps.js"]
  SH --> SH3["physics.js"]
  Q --> Q1["Unit tests"]
  Q --> Q2["Browser tests"]
  Q --> Q3["Documentation"]
  O --> O1["Docker"]
  O --> O2["Render"]
  O --> O3["Netlify"]
```

## 9. Schedule and milestones

| Milestone | Deliverable | Status |
|---|---|---|
| M1 | Prototype playable | Done (v0.1.0) |
| M2 | SRS and design approved | Done |
| M3 | Server feature-complete, unit tests green | Done |
| M4 | Client feature-complete, crossplay verified | Done |
| M5 | Deployed, documentation complete | Done (v1.0.0, 2026-11-19) |
| M6 | Lobby redesign, Netlify + Render split | Done |
| M7 | Game research, v1.1 game feel and How to play, Figma design file | Done (v1.1.0, 2026-12-11) |

## 10. Roles

| Member | Main contributions (from the commit history and v1.1 work) |
|---|---|
| M. Najam-ul-Hassan | v1.0 requirements, system design, authoritative server, browser client, tests, deployment (Docker, Render, Netlify), lobby redesign |
| Shaheer Muzaffar | Repository owner; initial project setup and commits; integration and documentation fixes |
| M. Alrayyan Umar | v1.1: game research ([00](00-research.md)), game-feel effects (`effects.js`), How to play dialog, hit-event damage data, tests T-43 to T-49, Figma UI/UX design file |
| Instructor / reviewer (Sadaqat Ali) | Review of requirements, design and final demo |

## 11. Risk register

| # | Risk | Likelihood | Impact | Mitigation | Status |
|---|---|---|---|---|---|
| R1 | Cheating through modified clients | High | High | Authoritative server; inputs only; every payload validated | Mitigated (input-flood speed-up K1 fixed, T-42) |
| R2 | Lag makes movement feel bad | Medium | High | Prediction + reconciliation; 110 ms interpolation buffer | Mitigated |
| R3 | Free hosting sleeps when idle | High | Medium | `/healthz`; documented 30–60 s cold start | Accepted |
| R4 | Spam or floods | Medium | Medium | Per-socket rate limits, 16 KB message cap, connection cap | Mitigated |
| R5 | Single server process is a single point of failure | Medium | Medium | Stateless restart; scaling path in [08](08-maintenance.md) | Accepted for v1 |
| R6 | Touch controls hard to use | Medium | Medium | Twin-stick layout, 60% fire threshold | Needs a real-device check (M-01) |
| R7 | Client and server drift apart after a tuning change | Low | High | All tunables and physics live in `shared/` and are served to the browser | Mitigated |
| R8 | Netlify client points at the wrong server | Medium | High | `build-static.js` fails without a valid `GAME_SERVER_URL`; CSP only allows that server | Mitigated |

## 12. Tools

Git and GitHub, Node.js, Socket.IO, Render, Netlify, Docker, Playwright (manual multi-browser checks), Figma (lobby design; full UI/UX file for v1.1: [Maze Brawl · UI/UX design](https://www.figma.com/design/rNOGMwFdWB4gnKieJfXOdb)).
