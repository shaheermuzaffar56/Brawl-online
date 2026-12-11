# 02 · Software Requirements Specification (SRS)

Format loosely follows IEEE 830 / ISO/IEC/IEEE 29148.

## 1. Introduction

### 1.1 Purpose
This document specifies what Maze Brawl v1.0 must do (functional requirements) and how well it must do it (non-functional requirements). It is the baseline for the design in [03](03-system-design.md) and the tests in [05](05-testing.md).

### 1.2 Product scope
Maze Brawl is a browser game. A Node.js server runs every match; browsers on phones and PCs connect over WebSockets, send their controls, and draw what the server reports.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Match / room | One running game, identified by a 5-character code such as `2n9ms` |
| Human | A player controlled by a person through a browser |
| Bot | A player controlled by the server |
| Tick | One fixed simulation step on the server (1/30 s) |
| Snapshot | The server's description of a room, sent 15 times per second |
| Input | One packet of controls from a client (move vector, aim, fire, swap) |
| Special weapon | Any weapon other than the pistol; picked up from the map |
| Practice room | A private room filled with bots that nobody else can join |
| Authoritative server | The server decides every outcome; clients cannot change game state directly |

### 1.4 References
[03 System design](03-system-design.md) · [04 API reference](04-api-reference.md) · [09 Data dictionary](09-data-dictionary.md) · [11 Traceability matrix](11-traceability-matrix.md)

## 2. Overall description

### 2.1 Product perspective

```mermaid
flowchart LR
  P(["Player<br/>phone or PC"]) -- "HTTPS: page, scripts" --> CL["Static client<br/>Netlify or the game server"]
  P -- "WebSocket: inputs / snapshots" --> GS["Maze Brawl<br/>game server"]
  OP(["Operator"]) -- "GET /healthz, logs" --> GS
  GF["Google Fonts"] -. "fonts" .-> P
```

### 2.2 User classes

| Class | Description | Frequency |
|---|---|---|
| Casual player | Opens the link, hits Quick play | Most users |
| Host player | Creates a private match and shares the code | Frequent |
| Solo player | Plays practice against bots | Occasional |
| Operator | Deploys, checks `/healthz`, reads logs | Rare |

### 2.3 Operating environment
- **Client:** current Chrome, Safari, Firefox or Edge, on phones (portrait or landscape), tablets and PCs. JavaScript ES modules and Canvas 2D required.
- **Server:** Node.js 20 or later, or the Docker image (Node 22 Alpine). Host must support WebSockets.

### 2.4 Constraints
- C1: No build step for the client; it runs as plain ES modules.
- C2: Physics and tunables must be shared between client and server (`shared/`).
- C3: Free-tier hosting (Render), which sleeps after 15 minutes without traffic.
- C4: One server process; all state is in memory.

### 2.5 Assumptions
- A1: Players have a connection with under ~150 ms round-trip time to the server.
- A2: Matches are short-lived; nothing needs to survive a server restart.
- A3: Players accept a random default name, so no sign-up is needed.

## 3. Use cases

### 3.1 Use case diagram

```mermaid
flowchart LR
  Player(["👤 Player"])
  Host(["👤 Host player"])
  Op(["👤 Operator"])
  Bot(["🤖 Bot (server)"])

  subgraph System["Maze Brawl"]
    UC1(["UC-1 Customise fighter"])
    UC2(["UC-2 Browse public matches"])
    UC3(["UC-3 Quick play"])
    UC4(["UC-4 Create match"])
    UC5(["UC-5 Join by code"])
    UC6(["UC-6 Practice vs bots"])
    UC7(["UC-7 Play a round"])
    UC8(["UC-8 Pick up / swap weapon"])
    UC9(["UC-9 View scoreboard"])
    UC10(["UC-10 Leave match"])
    UC11(["UC-11 Monitor server"])
  end

  Player --- UC1 & UC2 & UC3 & UC5 & UC6 & UC7 & UC9 & UC10
  Host --- UC4
  Host -. "is a" .-> Player
  UC7 -. "include" .-> UC8
  UC3 -. "extend: no room found" .-> UC4
  Bot --- UC7
  Op --- UC11
```

### 3.2 Use case specifications

**UC-3 Quick play**

| | |
|---|---|
| Actor | Player |
| Precondition | Client connected; player not in a match |
| Main flow | 1. Player picks a mode and taps **Quick play**. 2. System looks for public, non-practice rooms of that mode that have space. 3. System places the player in the one with the most humans. 4. Client switches to the game view. |
| Alternative | 2a. No room found → system creates a public room with bots (mode as chosen, map from the player's saved option) and places the player in it. |
| Exceptions | Server at `MAX_ROOMS` → "The server is at capacity. Try again soon." Over the rate limit → "Slow down a little." |
| Postcondition | Player is alive in a room; the room appears in the public list. |

**UC-4 Create match**

| | |
|---|---|
| Actor | Host player |
| Main flow | 1. Host chooses arena (Fields / Streets), access (Public / Private), mode, and whether bots fill slots. 2. Taps **Launch lobby**. 3. System creates a room with a new unique code and places the host in it. 4. HUD shows the code. |
| Exceptions | Capacity reached; host already in a match → "You are already in a match." |

**UC-5 Join by code**

| | |
|---|---|
| Actor | Player |
| Main flow | 1. Player types a 5-character code and taps **Join**. 2. Client checks the format. 3. System validates the code, finds the room and places the player (in team mode, on the smaller team). |
| Exceptions | Bad format → "Codes are 5 letters or numbers." Unknown or practice room → "No match found with that code." 10 humans already → "That match is full." |

**UC-6 Practice vs bots**

| | |
|---|---|
| Main flow | 1. Player taps **Practice vs bots**. 2. System creates a private, unlisted room with `minPlayers = 6`, so 5 bots join. |
| Postcondition | Room is not listed and cannot be joined by code. |

**UC-7 Play a round**

| | |
|---|---|
| Actors | Player, Bot |
| Main flow | 1. Player moves and aims; client sends inputs 30 times a second. 2. Server simulates and sends snapshots. 3. Hits reduce HP; at 0 HP the victim is eliminated and respawns 3 s later far from enemies. 4. The round ends when a player/team reaches the score limit or 5 minutes pass. 5. Scoreboard shows for 8 s, then a new round starts with scores reset. |

**UC-11 Monitor server**

| | |
|---|---|
| Actor | Operator |
| Main flow | 1. Operator (or the host platform) requests `GET /healthz`. 2. System returns status, uptime, rooms, players and bots. |

## 4. Functional requirements

Priority uses MoSCoW: **M**ust, **S**hould, **C**ould.

### 4.1 Lobby (FR-L)

| ID | Requirement | Priority |
|---|---|---|
| FR-L1 | The player can set a display name (1–14 characters), one of 8 colours and one of 5 hats. The choice persists in the browser (`localStorage`). | M |
| FR-L2 | The lobby shows a live list of public matches with mode, map, human count, whether bots are present, and a Join button. The list refreshes on change and at least every 3 s. | M |
| FR-L3 | Quick play joins the fullest public match of the selected mode with space, or creates a new public match with bots. | M |
| FR-L4 | The player can create a match choosing mode, map, visibility (public/private) and whether bots fill empty slots. | M |
| FR-L5 | The player can join a match by its 5-character code. | M |
| FR-L6 | The player can start a practice match against 5 bots that no one else can join or see. | S |
| FR-L7 | The lobby shows connection status and the number of connected clients. | S |
| FR-L8 | The lobby shows a short description of the selected mode and an animated preview of the fighter. | C |
| FR-L9 | A "How to play" dialog explains the goal, modes, controls, weapons and rules. It opens automatically on the first visit and from a lobby button afterwards; weapon stats are read from `shared/constants.js`. (v1.1) | S |

### 4.2 Gameplay (FR-G)

| ID | Requirement | Priority |
|---|---|---|
| FR-G1 | Players move in any direction at a fixed speed (220 px/s; bots 185 px/s) and aim independently of movement. Diagonal movement is not faster. | M |
| FR-G2 | Every player always has a pistol with infinite ammo. | M |
| FR-G3 | Assault rifle, shotgun, RPG and grenades spawn at fixed points (8 per map). Picking one up gives one magazine (30 / 6 / 2 / 3); the point refills after 15 s. | M |
| FR-G4 | When a special weapon runs out, the player returns to the pistol automatically. | M |
| FR-G5 | The player can swap between pistol and the special weapon. | M |
| FR-G6 | RPG rockets and grenades explode with splash damage that falls off with distance; self-damage is halved. | M |
| FR-G7 | Players have 100 HP; at 0 HP they are eliminated, lose their special weapon, and respawn after 3 s at the open spot farthest from living enemies. | M |
| FR-G8 | Deathmatch: every player for themselves; first to 15 kills wins. | M |
| FR-G9 | Team deathmatch: Red vs Blue, balanced on join, no friendly fire (but explosives still hurt their owner); first team to 30 kills wins. | M |
| FR-G10 | A round lasts at most 5 minutes; after it ends the scoreboard shows for 8 s and a new round starts with scores reset and everyone respawned. | M |
| FR-G11 | Two maps: Fields and Streets, 32 × 22 tiles, mirrored left/right so neither side has an advantage, with every open tile reachable. | M |
| FR-G12 | Bots move, seek pickups, path around walls and fight using the same rules as humans. Bots fill a room up to 4 players (6 in practice) and leave as humans join. | S |
| FR-G13 | The HUD shows health, weapon, ammo, timer, score, a kill feed, a hit marker, ping, a death/respawn notice and a scoreboard. | M |
| FR-G16 | Game-feel feedback (v1.1): floating damage numbers for damage you deal (hits on one target within 90 ms merge into one number), screen shake from nearby explosions and damage taken, a red vignette after damage and below 30 HP, a burst in the victim's colour on elimination, a ring where a fighter respawns, sparks where bullets hit walls, and a banner for 2+ eliminations within 4 s. With reduced motion turned on, there is no shake and nothing slides. Based on [00 Research §6](00-research.md). | S |
| FR-G14 | Up to 10 players per match (humans + bots). | M |
| FR-G15 | Thrown grenades land at the aim distance, clamped to 60–330 px. | S |

### 4.3 Platform (FR-P)

| ID | Requirement | Priority |
|---|---|---|
| FR-P1 | PC: WASD/arrow keys move, mouse aims, left click fires, Q or mouse wheel swaps, Tab toggles scores. | M |
| FR-P2 | Touch: left half of the screen is a movement stick; right half is an aim stick that fires when pushed past 60%. | M |
| FR-P3 | Phone and PC players can play in the same match. | M |
| FR-P4 | If the connection drops during a match, the client returns to the lobby and shows "Connection lost". | S |

### 4.4 Operations (FR-O)

| ID | Requirement | Priority |
|---|---|---|
| FR-O1 | `GET /healthz` returns status, uptime, room, player and bot counts. | M |
| FR-O2 | `GET /api/matches` returns the public match list as JSON. | S |
| FR-O3 | The server shuts down cleanly on SIGTERM/SIGINT within 5 s. | S |
| FR-O4 | The client can be built as a static site pointing at a separate game server. | S |

## 5. Non-functional requirements

| ID | Category | Requirement | Verified by |
|---|---|---|---|
| NFR-1 | Security | The server is authoritative. Clients send only inputs; health, damage, ammo, position and score are computed on the server. | Design review, T-13, T-18 |
| NFR-2 | Security | Every client payload is validated and clamped; invalid ones are dropped. Names are sanitised to letters, numbers, space, `.`, `_`, `-`. | T-09 – T-14 |
| NFR-3 | Security | Lobby actions are rate-limited (burst 10, 2/s); inputs (burst 60, 40/s); pings (burst 3, 1/s); messages over 16 KB are rejected; connections are capped (`MAX_CONNECTIONS`). | T-15, code review |
| NFR-4 | Performance | Server simulates at 30 ticks/s and sends snapshots at 15/s. A snapshot for a full room is under 4 KB. | T-32 |
| NFR-5 | Responsiveness | Own movement responds immediately (client-side prediction); other players are interpolated 110 ms behind. | Manual test |
| NFR-6 | Availability | `/healthz` lets the host restart a failed instance. A room is freed as soon as its last human leaves. A crash in one room's tick does not stop other rooms. | T-34, I-03 |
| NFR-7 | Portability | Runs on any Node.js 20+ host or as a Docker container. | Docker build |
| NFR-8 | Usability | Usable at 360 px wide; touch targets at least 40 px; controls explained on screen. | Manual test |
| NFR-9 | Maintainability | Shared rules live in one place (`shared/`). `Room` has no socket code, so it is unit-testable with a fake clock and seeded randomness. | 49 tests |
| NFR-10 | Observability | Structured JSON logs for server start/stop, room lifecycle and errors. | I-03 |
| NFR-11 | Security | Responses carry a Content-Security-Policy, `nosniff`, `X-Frame-Options: SAMEORIGIN` and `no-referrer`; `x-powered-by` is off. | Code review |
| NFR-12 | Capacity | Default limits: 200 rooms, 1000 connections, 10 players per room. | T-30, T-39 |

## 6. External interface requirements

- **User interface:** see [10 UI design](10-ui-design.md).
- **Software interface:** Socket.IO events and HTTP endpoints in [04 API reference](04-api-reference.md).
- **Communication:** WebSocket (with long-polling fallback) over HTTPS in production.

## 7. Traceability
Every requirement is mapped to design elements, code and tests in [11 Traceability matrix](11-traceability-matrix.md).
