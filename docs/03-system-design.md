# 03 · Software Design Document (SDD)

This document describes how Maze Brawl is built: architecture, components, classes, behaviour over time, and the main design decisions. Data structures are detailed in [09 Data dictionary](09-data-dictionary.md); wire formats in [04 API reference](04-api-reference.md).

## 1. Architecture overview

Maze Brawl is a **client–server** system with an **authoritative server**. Browsers send inputs; the server owns the game state, simulates it at a fixed rate, and broadcasts snapshots. Code that both sides need (tunables, maps, physics) lives in `shared/` and is served to the browser as ES modules.

### 1.1 System context (C4 level 1)

```mermaid
flowchart TB
  player(["Player<br/>(phone, tablet or PC browser)"])
  operator(["Operator"])
  mb["<b>Maze Brawl</b><br/>Real-time multiplayer shooter"]
  fonts["Google Fonts<br/>(external)"]
  host["Hosting platform<br/>Render / Docker"]

  player -- "plays matches over HTTPS + WebSocket" --> mb
  operator -- "reads /healthz and logs" --> mb
  host -- "health checks, restarts" --> mb
  player -. "loads Russo One + Rubik" .-> fonts
```

### 1.2 Containers (C4 level 2)

```mermaid
flowchart LR
  subgraph Browser["Player's browser"]
    SPA["Game client<br/>HTML + CSS + ES modules<br/>Canvas 2D"]
    LS[("localStorage<br/>mb_profile, mb_options")]
    SPA <--> LS
  end

  subgraph Static["Static host (Netlify) — optional"]
    DIST["dist/<br/>public + shared + socket.io client<br/>_headers (CSP)"]
  end

  subgraph Node["Game server (Node.js 20+, Render)"]
    EXP["Express<br/>static files, /healthz, /api/matches"]
    SIO["Socket.IO server<br/>events, rooms"]
    SIM["Game simulation<br/>RoomManager + Rooms<br/>in memory"]
    EXP --- SIO --- SIM
  end

  SPA -- "GET page + modules" --> DIST
  SPA -- "GET page + modules (single-host mode)" --> EXP
  SPA <-- "WebSocket: input 30/s ↑ · state 15/s ↓ · event ↓" --> SIO
```

Two deployment modes are supported:

| Mode | Page served by | Game socket | Used for |
|---|---|---|---|
| Single host | Express (`public/` and `/shared`) | same origin | Local dev, Docker, Render alone |
| Split | Netlify (`dist/` from `npm run build:static`) | Render URL baked into `<meta name="game-server">`; allowed by `CORS_ORIGIN` | Production |

### 1.3 Layers

| Layer | Files | Responsibility |
|---|---|---|
| Presentation | `public/index.html`, `css/style.css`, `js/ui.js`, `js/renderer.js` | DOM and canvas drawing; no game rules |
| Client logic | `public/js/main.js`, `js/input.js` | Input sampling, prediction, reconciliation, interpolation, event handling |
| Transport | `server/net/socketHandlers.js` | Socket events, validation, rate limits, broadcasting |
| Domain | `server/game/Room.js`, `RoomManager.js`, `BotBrain.js` | All game rules |
| Shared kernel | `shared/constants.js`, `maps.js`, `physics.js` | Tunables, maps and physics used by both sides |
| Cross-cutting | `server/game/validation.js`, `RateLimiter.js` | Untrusted-input handling |
| Infrastructure | `server/index.js`, `config.js`, `logger.js`, `scripts/build-static.js` | Boot, game loop, config, logging, shutdown, static build |

Dependencies point downward only: Presentation → Client logic → Shared; Transport → Domain → Shared. `Room` never imports socket code; it reports through an `onEvent` callback.

## 2. Component design

```mermaid
flowchart TB
  subgraph Client["public/js"]
    main["main.js<br/>socket, game loop,<br/>prediction, interpolation"]
    input["input.js<br/>Input"]
    ui["ui.js<br/>lobby, HUD, toast,<br/>localStorage"]
    rend["renderer.js<br/>renderMapImage, drawFrame,<br/>drawCharacter"]
    main --> input
    main --> ui
    main --> rend
    ui --> rend
  end

  subgraph Shared["shared"]
    consts["constants.js"]
    maps["maps.js<br/>buildMap, SOLID_TILES"]
    phys["physics.js<br/>moveEntity, hasLineOfSight,<br/>findPath, circleHitsWall"]
    phys --> consts
    phys --> maps
    maps --> consts
  end

  subgraph Server["server"]
    idx["index.js<br/>Express, Socket.IO,<br/>fixed-timestep loop"]
    cfg["config.js"]
    log["logger.js"]
    sh["net/socketHandlers.js"]
    rm["game/RoomManager.js"]
    room["game/Room.js"]
    bot["game/BotBrain.js"]
    val["game/validation.js"]
    rl["game/RateLimiter.js"]
    idx --> cfg & log & rm & sh
    sh --> rl & val
    sh --> rm
    rm --> room
    room --> bot
  end

  main --> consts & maps & phys
  ui --> consts
  room --> consts & maps & phys
  bot --> phys
  val --> consts
  main <-. "Socket.IO" .-> sh
```

| Component | Provides | Requires |
|---|---|---|
| `index.js` | Process entry point; HTTP routes; 30 Hz loop; snapshot fan-out; lobby broadcast every 3 s; graceful shutdown | `config`, `logger`, `RoomManager`, `socketHandlers` |
| `socketHandlers.js` | `registerSocketHandlers(io, manager, logger)` → `{ broadcastLobby, onRoomEvent }` | `RateLimiter`, `validation` |
| `RoomManager` | Room lifecycle, matchmaking, player→room index, stats | `Room` |
| `Room` | One match's simulation and snapshot | `BotBrain`, `shared/*` |
| `BotBrain` | Per-bot intent each tick | `physics` |
| `validation.js` | `sanitizeName`, `sanitizeProfile`, `parseRoomCode`, `parseCreateOptions`, `parseInput` | `constants` |
| `RateLimiter` | Token bucket `take()` | — |
| `main.js` | Client state machine, netcode, frame loop | everything client-side |
| `build-static.js` | `dist/` for Netlify, CSP `_headers` | `GAME_SERVER_URL` |

## 3. Class design

```mermaid
classDiagram
  direction LR

  class RoomManager {
    +maxRooms: number
    +rooms: Map~code, Room~
    +playerRoom: Map~playerId, code~
    -rng() number
    -now() number
    -onRoomEvent(code, type, payload)
    +generateCode() string
    +createRoom(opts) Result
    +join(code, playerId, profile) Result
    +quickPlay(playerId, profile, preferred) Result
    +createAndJoin(playerId, profile, options) Result
    +place(room, playerId, profile) Result
    +leave(playerId) Room
    +roomOf(playerId) Room
    +listPublic() MatchSummary[]
    +tickAll(dt)
    +stats() Stats
  }

  class Room {
    +code: string
    +mode: "dm"|"tdm"
    +mapKey: string
    +map: GameMap
    +visibility: "public"|"private"
    +botsEnabled: boolean
    +minPlayers: number
    +practice: boolean
    +players: Map~id, Player~
    +projectiles: Projectile[]
    +pickups: Pickup[]
    +teamScores: object
    +round: RoundState
    +humanCount: number
    +isEmpty: boolean
    +isFull: boolean
    +addHuman(id, profile) Player
    +removePlayer(id)
    +queueInput(id, input) boolean
    +tick(dt)
    +buildSnapshot() Snapshot
    +summary() MatchSummary
    -applyInput(p, input, playing)
    -tryFire(p, t)
    -updateProjectiles(dt, t)
    -explode(pr, t)
    -damage(target, amount, attackerId, weapon, t)
    -checkPickups(p, t)
    -spawn(p)
    -balanceBots()
    -rebalanceBotTeams()
    -removeOneBot()
    -updateRound(t)
    -endRound(t)
    -startRound(t)
    +nearestEnemy(p) Player
    +nearestAvailablePickup(p, maxDist) Pickup
  }

  class BotBrain {
    -path: Point[]
    -repathIn: number
    -strafeDir: number
    -seenFor: number
    -wobble: number
    +think(bot, room, dt) Intent
    +preferWeapon(bot)
  }

  class Player {
    <<data>>
    +id: string
    +isBot: boolean
    +name, color, hat
    +team: 0|1|2
    +x, y, angle, aimDist
    +hp: number
    +alive: boolean
    +weapon, special, ammo
    +kills, deaths
    +inputs: Input[]
    +lastSeq: number
    +brain: BotBrain
  }

  class Projectile {
    <<data>>
    +id: number
    +kind: bullet|rocket|grenade
    +x, y, vx, vy
    +ownerId, team, weapon, damage
    +life, radius, fuse, moveLeft
  }

  class RateLimiter {
    +capacity: number
    +perSecond: number
    -tokens: number
    +take(cost) boolean
  }

  class Input_client["Input (client)"] {
    +keys: Set
    +mouse: object
    +sticks: move/aim
    +touch: boolean
    +aim: number
    +active: boolean
    +reset()
    +sample(scale) Intent
  }

  RoomManager "1" *-- "0..200" Room : owns
  Room "1" *-- "0..10" Player : players
  Room "1" *-- "*" Projectile : projectiles
  Player "1" o-- "0..1" BotBrain : brain (bots only)
  BotBrain ..> Room : reads nearestEnemy / pickups
```

Notes:
- `Player` and `Projectile` are plain objects, not classes; they are shown as `<<data>>` for clarity.
- `RoomManager` and `Room` take `rng` and `now` in their constructors. Tests inject a seeded RNG and a fake clock, which makes every test deterministic.
- `RateLimiter` instances are created per socket in `socketHandlers.js` (actions, inputs, pings).

## 4. Dynamic behaviour

### 4.1 Connecting and Quick play

```mermaid
sequenceDiagram
  autonumber
  actor U as Player
  participant C as Client (main.js / ui.js)
  participant S as socketHandlers
  participant V as validation
  participant M as RoomManager
  participant R as Room

  U->>C: open page
  C->>S: connect (WebSocket)
  S->>S: join channel "lobby"
  C->>S: profile:set {name, color, hat}
  S->>V: sanitizeProfile
  S-->>C: ack {ok, profile}
  C->>S: lobby:list
  S->>M: listPublic()
  S-->>C: ack {ok, matches}
  U->>C: tap Quick play
  C->>S: match:quick {mode, map, visibility, bots}
  S->>S: actions.take() (rate limit)
  S->>V: parseCreateOptions
  S->>M: quickPlay(id, profile, opts)
  alt public room of that mode has space
    M->>R: addHuman(id, profile)
  else none
    M->>R: new Room (public, bots on)
    M->>R: addHuman(id, profile)
  end
  R->>R: balanceBots()
  R-->>S: onEvent("join")
  S-->>C: ack {ok, code, mode, map, you}
  S-->>C: match:joined
  S->>S: leave "lobby", join "room:code"
  S-->>C: lobby:update (to remaining lobby sockets)
  C->>C: enterMatch(): build map, hide lobby, show HUD
```

### 4.2 Input → simulation → snapshot loop

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant S as socketHandlers
  participant L as Game loop (index.js)
  participant R as Room

  loop every frame (requestAnimationFrame)
    C->>C: sample input every 1/30 s
    C->>C: predict own move with moveEntity()
    C->>S: input {seq, mx, my, aim, aimDist, fire, swap}
    S->>S: inputs.take() · parseInput(raw, lastSeq)
    S->>R: queueInput(id, input) (max 10 queued)
  end
  loop every 33.3 ms (fixed step)
    L->>R: tick(1/30)
    R->>R: apply queued inputs within each human's movement budget · bots think
    R->>R: fire · projectiles · damage · respawn · pickups
    opt every 2nd tick (15 Hz)
      L->>R: buildSnapshot()
      L-->>C: state {…snapshot, ack: lastSeq} (volatile)
      C->>C: reconcile(): drop acked inputs, replay the rest
    end
  end
```

### 4.3 Firing and a kill

```mermaid
sequenceDiagram
  autonumber
  participant A as Attacker
  participant R as Room
  participant V as Victim
  participant N as socketHandlers
  participant Cs as Clients in room

  A->>R: input {fire: true}
  R->>R: tryFire(): cooldown ok? spawn projectile(s)
  R->>R: ammo-- (special only) · empty → back to pistol
  loop each tick, sub-steps of ≤12 px
    R->>R: move projectile
    alt hits wall
      R->>R: bullet dies / rocket explodes
    else within 19 px of an enemy
      R->>R: damage(target)
    end
  end
  R->>N: onEvent("hit", attackerId, targetId)
  N-->>Cs: event {type: "hit"}
  alt hp ≤ 0
    R->>V: alive=false, deaths++, drop special, respawnAt = now+3 s
    R->>R: killer.kills++ (and team score in TDM)
    R->>N: onEvent("kill", …)
    N-->>Cs: event {type: "kill"} → kill feed, toast
    opt leader reached score limit
      R->>R: endRound()
      R->>N: onEvent("roundEnd", winner)
    end
  end
```

### 4.4 Round lifecycle

```mermaid
sequenceDiagram
  participant R as Room
  participant N as socketHandlers
  participant C as Clients

  Note over R: round.state = playing, endsAt = now + 5 min
  alt score limit reached (15 DM / 30 TDM)
    R->>R: endRound(t)
  else timer reaches 0
    R->>R: updateRound(): endRound(t)
  end
  R->>N: roundEnd {number, winner}
  N-->>C: event → scoreboard opens, "Round over"
  Note over R: state = ended for 8 s, fire disabled, damage ignored
  R->>R: startRound(): reset scores, pickups, projectiles, respawn all
  R->>N: roundStart {number+1}
  N-->>C: event → "Round N · go!", pending inputs cleared
```

### 4.5 Leaving and room cleanup

```mermaid
sequenceDiagram
  participant C as Client
  participant S as socketHandlers
  participant M as RoomManager
  participant R as Room

  alt player taps Leave
    C->>S: match:leave
  else socket disconnects
    S->>S: on "disconnect"
  end
  S->>M: leave(id)
  M->>R: removePlayer(id) (drops their bullets)
  R->>R: balanceBots() (bots refill if enabled)
  alt no humans left
    M->>M: rooms.delete(code) · log room.closed
  end
  S->>S: leave "room:code", join "lobby"
  S-->>C: lobby:update (all lobby sockets)
```

## 5. State machines

### 5.1 Room round state

```mermaid
stateDiagram-v2
  [*] --> Playing: Room created (round 1)
  Playing --> Ended: score limit reached
  Playing --> Ended: 5 min timer expired
  Ended --> Playing: 8 s elapsed / startRound()
  Playing --> [*]: last human leaves (room destroyed)
  Ended --> [*]: last human leaves
```

### 5.2 Player life cycle

```mermaid
stateDiagram-v2
  [*] --> Alive_Pistol: createPlayer() → spawn()
  state "Alive · pistol only" as Alive_Pistol
  state "Alive · has special" as Alive_Special
  state "Dead (respawn timer)" as Dead
  Alive_Pistol --> Alive_Special: walks over available pickup
  Alive_Special --> Alive_Special: swap (Q) / refill same weapon
  Alive_Special --> Alive_Pistol: ammo reaches 0
  Alive_Pistol --> Dead: hp ≤ 0
  Alive_Special --> Dead: hp ≤ 0 (special lost)
  Dead --> Alive_Pistol: 3 s elapsed and round playing
  Dead --> Alive_Pistol: new round starts
  Alive_Pistol --> [*]: leaves / bot removed
  Alive_Special --> [*]: leaves / bot removed
  Dead --> [*]: leaves / bot removed
```

### 5.3 Client screens

```mermaid
stateDiagram-v2
  [*] --> Connecting
  Connecting --> Lobby: connect, then send profile and list request
  Connecting --> Offline: connect_error
  Offline --> Lobby: Socket.IO reconnects
  Lobby --> Joining: Quick play / Create / Join / Practice
  Joining --> Lobby: error ack (toast + message)
  Joining --> InMatch: ok ack → enterMatch()
  state InMatch {
    [*] --> Playing
    Playing --> Dead: me.al = 0
    Dead --> Playing: respawn
    Playing --> RoundOver: round.s = ended
    Dead --> RoundOver: round.s = ended
    RoundOver --> Playing: roundStart
  }
  InMatch --> Lobby: Leave button (match leave)
  InMatch --> Lobby: disconnect ("Connection lost")
```

## 6. Server tick (activity diagram)

```mermaid
flowchart TD
  A(["setInterval every ~16.7 ms"]) --> B["accumulator += min(250 ms, elapsed)"]
  B --> C{"accumulator ≥ 33.3 ms?"}
  C -- no --> Z(["wait for next interval"])
  C -- yes --> D["for each room: room.tick(1/30)<br/>(errors logged, other rooms continue)"]
  D --> D1["updateRound(t)"]
  D1 --> D2{"for each player"}
  D2 -- bot --> E["BotBrain.think() → move, aim, fire<br/>preferWeapon()"]
  D2 -- human --> F["refill movement budget by 1 (max 3)<br/>apply queued inputs while budget ≥ 1<br/>(move by INPUT_DT each, swap)"]
  E --> G{"fire && alive && playing?"}
  F --> G
  G -- yes --> H["tryFire(): cooldown, spawn projectiles, ammo"]
  G -- no --> I
  H --> I["updateProjectiles(): sub-steps ≤12 px,<br/>walls, hits, explosions, damage"]
  I --> J["respawn dead players whose timer passed<br/>check pickups"]
  J --> K["accumulator -= 33.3 ms; tickCount++"]
  K --> L{"tickCount % 2 == 0?"}
  L -- yes --> M["sendSnapshots(): buildSnapshot() per room,<br/>emit volatile 'state' + ack to each human"]
  L -- no --> C
  M --> C
```

## 7. Bot AI

```mermaid
flowchart TD
  S(["think(bot, room, dt)"]) --> T["target = nearestEnemy(bot)<br/>update strafe timer"]
  T --> V{"target within 620 px<br/>and line of sight?"}
  V -- yes --> A1["clear path; seenFor += dt"]
  A1 --> A2["aim toward target + small sine wobble<br/>turn at most dt×8 of the gap"]
  A2 --> A3{"distance"}
  A3 -- "> 280 px" --> A4["approach + strafe"]
  A3 -- "< 150 px" --> A5["back off + strafe"]
  A3 -- "150–280 px" --> A6["strafe only"]
  A4 & A5 & A6 --> A7{"seenFor > 0.4 s and<br/>aim error < 0.25 rad?"}
  A7 -- yes --> F1["fire = true"]
  A7 -- no --> F0["fire = false"]
  V -- no --> B1["seenFor = 0; goal = target"]
  B1 --> B2{"no special weapon and<br/>pickup within 420 px?"}
  B2 -- yes --> B3["goal = nearest pickup"]
  B2 -- no --> B4
  B3 --> B4{"repath timer (0.7 s) expired<br/>or path empty?"}
  B4 -- yes --> B5["path = BFS findPath(map, bot, goal)"]
  B4 -- no --> B6
  B5 --> B6["walk to next waypoint<br/>(pop it within 10 px)"]
  F1 & F0 & B6 --> R(["return intent {mx, my, aim, fire, aimDist}"])
```

Bots produce the same intent shape as a human input and go through the same `moveEntity`, `tryFire` and damage code, so they cannot do anything a human cannot. They are slower (185 vs 220 px/s) and have a 0.4 s reaction time.

## 8. Netcode

### 8.1 Rates

| Item | Value | Constant |
|---|---|---|
| Simulation | 30 Hz (33.3 ms) | `TICK_RATE` |
| Snapshots | 15 Hz, `volatile` (dropped rather than queued when the socket is busy) | `SNAPSHOT_RATE` |
| Client inputs | 30 Hz; each input = 1/30 s of movement | `INPUT_RATE`, `INPUT_DT` |
| Interpolation delay | 110 ms | `INTERP_MS` in `main.js` |
| Ping | every 3 s via `latency` ack | — |

### 8.2 Prediction and reconciliation

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>C: input 41: move locally, add to pending
  C->>S: input {seq: 41, …}
  C->>C: input 42: move locally, add to pending
  C->>S: input {seq: 42, …}
  S->>S: tick: apply 41
  S-->>C: state {ack: 41, me: {x, y}}
  C->>C: drop pending with seq ≤ 41
  C->>C: start from server x, y and replay 42
  C->>C: show the difference as an offset that decays (e^-12t)
  Note over C: offsets over 120 px (respawn, teleport) snap instead
```

Client and server use the same `moveEntity()` and the same `INPUT_DT`, so replayed positions match the server unless the client could not know something (being hit into a respawn, round start).

### 8.3 Other entities
- **Other players** are drawn 110 ms in the past, interpolated between the two snapshots around that time. Jumps over 150 px (respawns) are not interpolated.
- **Projectiles** are extrapolated from the latest snapshot using their velocity, and hidden once they would be inside a wall.
- **Own aim** uses the local input directly, so turning never lags.

## 9. Key design decisions

| # | Decision | Alternatives considered | Reason |
|---|---|---|---|
| D1 | Authoritative server; clients send inputs only | Peer-to-peer (prototype); client-decided hits | Prevents cheating (NFR-1). The prototype could be cheated by editing the page. |
| D2 | Fixed timestep (1/30 s) with an accumulator capped at 250 ms | Variable `dt` | Same results on any host; the client replays inputs with the same `dt`. The cap stops a "spiral of death" after a stall. |
| D3 | Client-side prediction + reconciliation for the local player | Wait for the server | No input lag (NFR-5). |
| D4 | Interpolate others 110 ms in the past | Extrapolation | Smooth without guessing; small fixed delay is fine for a casual shooter. |
| D5 | Shared ES modules served to the browser | Duplicated code; a bundler | One source of truth; no build step. |
| D6 | Socket.IO | Raw WebSocket; WebRTC | Reconnection, acks, rooms, polling fallback. |
| D7 | In-memory rooms, one process | Redis / database | Matches are short-lived; nothing needs to persist in v1. |
| D8 | Bots on the server through the same rules | Client-side bots | Same for everyone; cannot be cheated. |
| D9 | `Room` reports through `onEvent` and has no socket code | Room emits directly | Unit-testable with a fake clock and seeded RNG. |
| D10 | Compact snapshot keys (`pl`, `hp`, `al` …), coordinates rounded to 0.1 px | Full names | Full room snapshot stays under 4 KB (NFR-4). |
| D11 | Maps authored as a left half and mirrored | Hand-authored full maps | Fairness by construction; half the authoring. |
| D12 | Split hosting: static client on Netlify, server on Render | Everything on Render | Fast CDN for the page; server URL and CSP fixed at build time. |
| D13 | Spawn = best of 40 random open tiles, scored by distance to nearest living enemy | Fixed spawn points | No spawn-camping; works on any map without extra data. |

## 10. Security design

| Threat | Countermeasure | Where |
|---|---|---|
| Speed hack (big move vector) | Vector clamped to length 1 | `parseInput`, `moveEntity` |
| Speed hack (flooding inputs) | Movement budget refills at one input per tick (max 3 banked), so sustained speed never exceeds `PLAYER_SPEED`; max 10 queued; 40 inputs/s | `Room.tick` (`inputBudget`), `Room.queueInput`, `socketHandlers` |
| Replay / reorder | `seq` must strictly increase | `parseInput`, `queueInput` |
| Fake health, ammo, damage, position | Never accepted from clients | `Room` |
| Shooting faster | Cooldown on the server clock | `Room.tryFire` |
| Script injection via name | Names sanitised server-side (Unicode letters/numbers, space, `._-`); all DOM output escaped with `esc()`; CSP | `validation.js`, `ui.js`, `index.js` |
| Prototype pollution via options | `Object.hasOwn` whitelist on `MODES` / `MAPS` | `parseCreateOptions` |
| Floods / large messages | Rate limits per socket; `maxHttpBufferSize` 16 KB; `MAX_CONNECTIONS` | `socketHandlers`, `index.js` |
| Clickjacking / sniffing | `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy: no-referrer` | `index.js`, `_headers` |
| Cross-site socket use | `CORS_ORIGIN` whitelist (split hosting only) | `config.js` |

## 11. Map design
Maps are 32 × 22 tiles of 48 px (1536 × 1056 px). Each is authored as its left 16 columns and mirrored; the border is forced solid. Layouts and pickup positions are drawn in [10 UI design §4](10-ui-design.md#4-map-layouts).
