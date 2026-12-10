# 09 · Data Dictionary and Data Model

Maze Brawl has **no database**. All state lives in memory in the game server and disappears when a room closes or the process restarts. The only data stored on the client is the player's profile and lobby options in `localStorage`.

## 1. Entity–relationship model

```mermaid
erDiagram
  ROOM_MANAGER ||--o{ ROOM : "owns (max 200)"
  ROOM_MANAGER ||--o{ PLAYER_INDEX : "playerRoom map"
  ROOM ||--|| GAME_MAP : "built from mapKey"
  ROOM ||--|| ROUND : "current round"
  ROOM ||--o{ PLAYER : "players (max 10)"
  ROOM ||--o{ PROJECTILE : "in flight"
  ROOM ||--o{ PICKUP : "8 per map"
  GAME_MAP ||--o{ PICKUP : "defines positions"
  PLAYER ||--o| BOT_BRAIN : "bots only"
  PLAYER ||--o{ PROJECTILE : "owns (ownerId)"
  PLAYER ||--o{ INPUT : "queue (max 10)"
  PLAYER }o--|| WEAPON : "weapon in hand"
  PLAYER }o--o| WEAPON : "special held"
  PICKUP }o--|| WEAPON : "gives"
  PROJECTILE }o--|| WEAPON : "fired from"

  ROOM {
    string code PK "5 chars"
    string mode "dm | tdm"
    string mapKey "field | streets"
    string visibility "public | private"
    bool botsEnabled
    int minPlayers "4, or 6 for practice"
    bool practice
    object teamScores "1: red, 2: blue"
    int createdAt "ms"
  }
  ROUND {
    int number
    string state "playing | ended"
    int endsAt "ms"
    int stateEndsAt "ms"
    string winner
  }
  PLAYER {
    string id PK "socket id or bot-N"
    bool isBot
    string name
    string color
    int hat
    int team "0, 1, 2"
    float x
    float y
    float angle
    float aimDist
    float hp
    bool alive
    string weapon FK
    string special FK
    int ammo
    int cooldownUntil "ms"
    int respawnAt "ms"
    int kills
    int deaths
    string lastKiller
    int lastSeq
    float inputBudget
  }
  PROJECTILE {
    int id PK
    string kind "bullet | rocket | grenade"
    string ownerId FK
    int team
    string weapon FK
    float damage
    float x
    float y
    float vx
    float vy
    float life "s"
    float radius "explosives"
    float fuse "grenades"
    float moveLeft "grenades"
  }
  PICKUP {
    float x
    float y
    string weapon FK
    int respawnAt "ms"
  }
  WEAPON {
    string key PK "pistol ar sg rpg nade"
    string name
    float rate
    float dmg
    int mag
  }
  INPUT {
    int seq
    float mx
    float my
    float aim
    float aimDist
    bool fire
    bool swap
  }
  GAME_MAP {
    string key PK
    array grid "22 x 32 chars"
  }
  BOT_BRAIN {
    array path
    float repathIn
    int strafeDir
    float seenFor
    float wobble
  }
  PLAYER_INDEX {
    string playerId PK
    string roomCode FK
  }
```

## 2. Server entities

### 2.1 Room (`server/game/Room.js`)

| Field | Type | Description |
|---|---|---|
| `code` | string | Unique 5-character id (alphabet excludes `i l o 0 1`) |
| `mode` | `'dm' \| 'tdm'` | Game mode key into `MODES` |
| `modeDef` | object | `{ name, scoreLimit, teams }` |
| `mapKey`, `map` | string, `GameMap` | Map key and the built map |
| `visibility` | `'public' \| 'private'` | Practice rooms are always private |
| `botsEnabled` | boolean | Whether bots fill up to `minPlayers` |
| `minPlayers` | number | 4 normally, 6 for practice |
| `practice` | boolean | Set by `RoomManager`; practice rooms are never listed or joinable |
| `players` | `Map<id, Player>` | Humans and bots, max 10 |
| `projectiles` | `Projectile[]` | Live projectiles |
| `nextProjectileId`, `nextBotId` | number | Counters |
| `pickups` | `Pickup[]` | Copy of map pickups with `respawnAt` |
| `teamScores` | `{1: number, 2: number}` | Red / blue kills this round |
| `round` | `Round` | See below |
| `createdAt` | number (ms) | For the `room.closed` log line |
| `rng`, `now`, `onEvent` | functions | Injected; make tests deterministic |

Derived: `humanCount`, `isEmpty` (no humans), `isFull` (10 humans), `isTeamMode`.

### 2.2 Round

| Field | Type | Description |
|---|---|---|
| `number` | int | Starts at 1 |
| `state` | `'playing' \| 'ended'` | |
| `endsAt` | ms | When `playing` times out (start + 5 min) |
| `stateEndsAt` | ms | When `ended` turns back into `playing` (+ 8 s) |
| `winner` | string \| null | Player name, `Red team`, `Blue team`, `Draw`, or `Nobody` |

### 2.3 Player

| Field | Type | Description |
|---|---|---|
| `id` | string | Socket id, or `bot-N` |
| `isBot` | boolean | |
| `name` | string | Sanitised, max 14. Bots: `"<Name> (bot)"` |
| `color` | string | Hex from `COLORS` (bots from a separate list) |
| `hat` | int 0–4 | Index into `HATS` |
| `team` | 0, 1, 2 | 0 in deathmatch |
| `x`, `y` | number | World px, centre of a 16 px radius circle |
| `angle` | number | Radians |
| `aimDist` | number | Px; grenade throw distance |
| `hp` | number | 0–100 (fractional after splash) |
| `alive` | boolean | |
| `weapon` | weapon key | In hand |
| `special` | weapon key \| null | Picked-up weapon |
| `ammo` | int | Ammo for `special` |
| `cooldownUntil` | ms | Next allowed shot |
| `respawnAt` | ms | When a dead player respawns |
| `kills`, `deaths` | int | Reset each round |
| `lastKiller` | string \| null | Shown on the death screen |
| `fire` | boolean | Trigger held this tick |
| `inputs` | `Input[]` | Queue, max 10 |
| `lastSeq` | int | Last applied input sequence (sent back as `ack`) |
| `inputBudget` | number 0–3 | How many queued inputs may be applied; refills by 1 per tick. Caps movement at `PLAYER_SPEED` |
| `brain` | `BotBrain` \| null | Bots only |

### 2.4 Projectile

| Field | Type | Description |
|---|---|---|
| `id` | int | Unique per room |
| `kind` | `bullet \| rocket \| grenade` | |
| `ownerId`, `team` | string, int | Who fired; used for friendly fire and kill credit |
| `weapon`, `damage` | string, number | Copied from `WEAPONS` |
| `x`, `y`, `vx`, `vy` | number | Muzzle starts 22 px in front of the shooter |
| `life` | s | Time to live; rockets explode when it runs out |
| `radius` | px | Explosion radius (rocket, grenade) |
| `fuse` | s | Grenade fuse |
| `moveLeft` | s | Grenade flight time left (0.55 s), then it stops |
| `dead` | boolean | Marked for removal |

### 2.5 Pickup
`{ x, y, weapon, respawnAt }` — `x, y` is a tile centre; available when `respawnAt <= now`.

### 2.6 BotBrain

| Field | Description |
|---|---|
| `path` | BFS waypoints (tile centres) |
| `repathIn` | Seconds until the next path search (0.7 s interval) |
| `strafeDir`, `strafeIn` | Strafe direction ±1, flips every 0.8–2.0 s |
| `seenFor` | Seconds the current target has been visible (fires after 0.4 s) |
| `wobble` | Phase of the aim wobble (±0.08 rad) |

### 2.7 RoomManager

| Field | Description |
|---|---|
| `rooms` | `Map<code, Room>` |
| `playerRoom` | `Map<playerId, code>`; enforces one room per player |
| `maxRooms` | From `MAX_ROOMS` |

## 3. Game constants (`shared/constants.js`)

### 3.1 World and timing

| Constant | Value | Meaning |
|---|---|---|
| `TILE` | 48 | Tile size, px |
| `MAP_W` × `MAP_H` | 32 × 22 | Map size in tiles |
| `PLAYER_RADIUS` | 16 | px |
| `PLAYER_SPEED` / `BOT_SPEED` | 220 / 185 | px/s |
| `MAX_HP` | 100 | |
| `TICK_RATE` | 30 | Simulation steps/s |
| `SNAPSHOT_RATE` | 15 | Snapshots/s |
| `INPUT_RATE` / `INPUT_DT` | 30 / 1/30 s | Input packets/s and the movement time each represents |
| `RESPAWN_MS` | 3000 | |
| `PICKUP_RESPAWN_MS` | 15000 | |
| `PICKUP_RADIUS` | 30 | px |
| `ROUND_MS` / `ROUND_END_MS` | 300000 / 8000 | Round length, scoreboard pause |
| `MAX_PLAYERS` | 10 | Per room (humans + bots) |
| `MAX_NAME_LENGTH` | 14 | |
| `ROOM_CODE_LENGTH` | 5 | |
| `GRENADE_THROW_TIME` | 0.55 s | Flight time |
| `GRENADE_MIN_DIST` / `MAX_DIST` | 60 / 330 px | Throw distance clamp |

### 3.2 Modes

| Key | Name | Score limit | Teams |
|---|---|---|---|
| `dm` | Deathmatch | 15 kills (one player) | No |
| `tdm` | Team deathmatch | 30 kills (one team) | Red (1, `#ff5a4e`) vs Blue (2, `#4ea3ff`) |

### 3.3 Weapons

| Key | Name | Mag | Fire interval (s) | Damage | Spread (±rad) | Speed (px/s) | Life (s) | Special |
|---|---|---|---|---|---|---|---|---|
| `pistol` | Pistol | ∞ | 0.28 | 18 | 0.03 | 950 | 0.75 | Always held |
| `ar` | Assault rifle | 30 | 0.095 | 12 | 0.07 | 1050 | 0.70 | |
| `sg` | Shotgun | 6 | 0.75 | 11 × 7 pellets | 0.30 | 900 ±15% | 0.40 | |
| `rpg` | RPG | 2 | 1.0 | 95 (centre) | 0 | 560 | 2.0 | Explodes, radius 100 |
| `nade` | Grenades | 3 | 0.7 | 90 (centre) | — | aim distance / 0.55 s | fuse 1.15 | Explodes, radius 105 |

Explosion damage = `dmg × (1 − 0.6 × distance / radius)`, halved for the owner. Bullets hit when within `PLAYER_RADIUS + 3` = 19 px.

### 3.4 Cosmetics
- `COLORS`: `#f5c542`, `#ff6b5b`, `#4ea3ff`, `#9b6bff`, `#3ad19a`, `#ff8fd0`, `#ff9a3c`, `#e8e8e8`
- `HATS`: None, Cap, Band, Horns, Crown

## 4. Map data (`shared/maps.js`)

| Char | Meaning | Solid |
|---|---|---|
| `.` | Floor | No |
| `#` | Hedge (Fields border) | Yes |
| `o` | Rock | Yes |
| `B` | Building (Streets border) | Yes |
| `c` | Parked car | Yes |
| `A` / `H` / `R` / `G` | AR / shotgun / RPG / grenade spawn (becomes floor) | No |

`buildMap(key)` returns `{ key, grid[y][x], pickups[{x, y, weapon}] }`. Each map has 8 pickups (2 of each weapon, mirrored).

## 5. Client-side storage

| Key | Value | Written by |
|---|---|---|
| `mb_profile` | `{ name, color, hat }` | `ui.js` on every change |
| `mb_options` | `{ mode, map, visibility, bots }` | `ui.js` on every change |

Default profile: `Player###` with a random colour and the Cap. Default options: `dm`, `field`, `public`, bots on. All reads and writes are wrapped in `try/catch`, so private browsing still works.

## 6. Configuration (environment)

| Variable | Default | Read in |
|---|---|---|
| `PORT` | 3000 | `config.js` |
| `HOST` | `0.0.0.0` | `config.js` |
| `NODE_ENV` | `development` | `config.js` (enables 1 h static caching in `production`) |
| `LOG_LEVEL` | `info` | `config.js` |
| `MAX_ROOMS` | 200 | `config.js` |
| `MAX_CONNECTIONS` | 1000 | `config.js` |
| `CORS_ORIGIN` | unset | `config.js` (comma-separated) |
| `GAME_SERVER_URL` | required for the static build | `scripts/build-static.js` |

## 7. Log events

One JSON object per line: `{ time, level, msg, …meta }`. `warn`/`error` go to stderr.

| `msg` | Level | Meta |
|---|---|---|
| `server.started` | info | `port, env, tickRate, snapshotRate` |
| `server.stopping` | info | `signal` |
| `room.created` | info | `code, mode, map, visibility, bots, practice` |
| `room.closed` | info | `code, lifetimeSec` |
| `room.tick_failed` | error | `code, error` |
| `socket.handler_failed` | error | `id, error` |
| `process.unhandled_rejection` | error | `error` |
| `socket.connected` / `socket.disconnected` | debug | `id` (+ `reason`) |
