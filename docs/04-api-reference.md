# 04 · API and Protocol Reference

The game server exposes a small HTTP API and a Socket.IO protocol. Source: `server/index.js`, `server/net/socketHandlers.js`, `server/game/validation.js`.

## 1. HTTP

| Method | Path | Response | Notes |
|---|---|---|---|
| GET | `/` | Game client (`public/index.html`) | Single-host mode only |
| GET | `/css/*`, `/js/*` | Client assets | Cached 1 h when `NODE_ENV=production` |
| GET | `/shared/*.js` | Shared ES modules | Same caching |
| GET | `/socket.io/socket.io.js` | Socket.IO client | Served by Socket.IO |
| GET | `/healthz` | `200 { "status": "ok", "uptimeSec": 120, "rooms": 2, "players": 5, "bots": 3 }` | Used by Render and the Docker `HEALTHCHECK` |
| GET | `/api/matches` | `200 { "matches": MatchSummary[] }` | Public, non-practice rooms, most players first |
| * | anything else | `404 { "error": "Not found" }` | |

Every response carries:

```
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
X-Frame-Options: SAMEORIGIN
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self' ws: wss:; img-src 'self' data:
```

The Netlify build writes the same headers into `dist/_headers`, with `connect-src` narrowed to the game server's `https://` and `wss://` URLs.

## 2. Socket.IO connection

| Setting | Value |
|---|---|
| Transports (client) | `websocket`, then `polling` |
| Max message size | 16 KB (`maxHttpBufferSize`) |
| Ping interval / timeout | 10 s / 8 s |
| Connection cap | `MAX_CONNECTIONS` (default 1000) → `connect_error: "Server full"` |
| CORS | `CORS_ORIGIN` list; unset = same origin only |

Server-side channels: every socket starts in `lobby`. Joining a match moves it to `room:<code>`; leaving moves it back.

## 3. Client → server events

Events marked **ack** take a callback as the last argument. The callback receives `{ ok: true, … }` or `{ ok: false, error: string }`. Ack events share one rate limiter per socket: **burst 10, refills 2 per second**.

| Event | Payload | Ack response | Behaviour |
|---|---|---|---|
| `profile:set` | `{ name, color, hat }` | `{ ok, profile }` | Sanitised and stored for the next join. Does not change a player already in a match. |
| `lobby:list` | none | `{ ok, matches: MatchSummary[] }` | |
| `match:quick` | `CreateOptions` (only `mode` and `map` matter) | `MatchInfo` | Joins the public room **of the same mode** with the most humans and free space; otherwise creates a public room with bots using `mode` and `map`. |
| `match:create` | `CreateOptions` | `MatchInfo` | New room; bots only if `bots: true`. |
| `match:practice` | `CreateOptions` (`mode`, `map`) | `MatchInfo` | Private, unlisted room, bots fill to 6 players. |
| `match:join` | `{ code: string }` | `MatchInfo` | Code is trimmed and lower-cased. |
| `match:leave` | none | `{ ok: true }` | Also happens automatically on disconnect. |
| `input` | `Input` | none | Separate limiter: **burst 60, 40/s**. Invalid or stale packets are dropped silently. |
| `latency` | none | empty ack | Separate limiter: burst 3, 1/s. Client measures round-trip time. |

### 3.1 Payload types

```ts
type Profile = {
  name: string;   // NFKC-normalised; only letters, numbers, space . _ - ; max 14; default "Player"
  color: string;  // one of COLORS (8 hex values); default COLORS[0]
  hat: number;    // integer 0..4 (None, Cap, Band, Horns, Crown); default 0
};

type CreateOptions = {
  mode?: 'dm' | 'tdm';                 // default 'dm'
  map?: 'field' | 'streets';           // default 'field'
  visibility?: 'public' | 'private';   // anything but 'private' → 'public'
  bots?: boolean;                      // must be exactly true
};

type Input = {
  seq: number;      // integer, > last applied seq, ≤ 2^31
  mx: number;       // -1..1, clamped; vector normalised if longer than 1
  my: number;       // -1..1
  aim: number;      // radians, wrapped to (-π, π]
  aimDist?: number; // px, clamped 0..400, default 300 (grenade throw distance)
  fire?: boolean;   // must be exactly true to fire
  swap?: boolean;   // toggle pistol / special
};

type MatchInfo = {
  ok: true;
  code: string;           // e.g. "2n9ms"
  mode: 'dm' | 'tdm';
  map: 'field' | 'streets';
  visibility: 'public' | 'private';
  practice: boolean;
  you: string;            // your player id (= socket id)
};

type MatchSummary = {
  code: string; mode: 'dm' | 'tdm'; map: 'field' | 'streets';
  players: number;  // humans
  bots: number;
  max: 10;
};
```

Room codes use 5 characters from `abcdefghjkmnpqrstuvwxyz23456789` (no `i`, `l`, `o`, `0`, `1`, to avoid misreading).

### 3.2 Error messages

| Message | Cause |
|---|---|
| `No match found with that code.` | Unknown code, or the code of a practice room |
| `That match is full.` | 10 humans already in the room |
| `You are already in a match.` | Join/create/quick/practice while still in a room |
| `The server is at capacity. Try again soon.` | `MAX_ROOMS` reached |
| `Codes are 5 letters or numbers.` | `match:join` code does not match the alphabet/length |
| `Slow down a little.` | Lobby rate limit hit |
| `Something went wrong.` | Unexpected exception in a handler (logged as `socket.handler_failed`) |

Client-side only (from `main.js`): `Not connected to the server.`, `The server did not respond.` (6 s timeout), `Bad response.`

## 4. Server → client events

### 4.1 `lobby:update`
Sent to every socket in `lobby` when the public list changes, and forced every 3 s.

```json
{ "matches": [{ "code": "2n9ms", "mode": "dm", "map": "field", "players": 2, "bots": 2, "max": 10 }], "online": 7 }
```

### 4.2 `match:joined`
Same object as the `MatchInfo` ack. Sent right after a successful join.

### 4.3 `state` (snapshot)
Sent 15 times per second to each human in a room, as a `volatile` message (dropped rather than buffered if the connection is busy). Only `ack` differs between recipients.

```jsonc
{
  "t": 1763548800000,               // server time, ms
  "ack": 1234,                      // last input seq applied for THIS client
  "round": { "n": 1, "s": "playing", "tl": 287, "w": null },
  "ts": [4, 2],                     // team scores [red, blue]
  "pk": "11010111",                 // one char per pickup, map order: 1 = available
  "pl": [{
    "i": "socket-id", "n": "Najam", "c": "#f5c542", "h": 1, "t": 0, "b": 0,
    "x": 312.4, "y": 980.0, "a": 1.57, "hp": 82, "al": 1,
    "w": "ar", "sp": "ar", "am": 21, "k": 3, "d": 1,
    "lk": "killer-id", "rs": 0
  }],
  "pr": [{ "i": 77, "k": "b", "o": "owner-id", "x": 400, "y": 300, "vx": 1050, "vy": 0 }]
}
```

| Key | Meaning |
|---|---|
| `round.n` / `s` / `tl` / `w` | Round number; `playing` or `ended`; seconds left in the current state; winner label (`"Red team"`, `"Blue team"`, `"Draw"`, a player name, or null) |
| `pl[].i n c h` | Id, name, colour, hat |
| `pl[].t` | Team: 0 (deathmatch), 1 red, 2 blue |
| `pl[].b` | 1 if bot |
| `pl[].x y a` | Position (0.1 px), angle (0.01 rad) |
| `pl[].hp al` | Health (rounded up), alive flag |
| `pl[].w sp am` | Weapon in hand, special weapon held (or null), special ammo |
| `pl[].k d` | Kills, deaths this round |
| `pl[].lk rs` | Last killer id; ms until respawn (0 when alive) |
| `pr[].k` | Projectile kind: `b` bullet, `r` rocket, `g` grenade |
| `pr[].o` | Owner id |
| `pr[].vx vy` | Velocity px/s (rounded); grenades show 0 once landed |
| `pr[].f` | Grenade fuse seconds left (grenades only) |

### 4.4 `event`
Sent to everyone in `room:<code>`. Shape: `{ type, …fields }`.

| `type` | Fields | Client reaction |
|---|---|---|
| `join` | `id, name` | Kill feed "X joined" (humans only) |
| `leave` | `id, name` | Kill feed "X left" (humans only) |
| `hit` | `attackerId, targetId` | Target flashes; hit marker if you were the attacker |
| `kill` | `killerId, killerName, victimId, victimName, weapon, self` | Kill feed; toast "You eliminated X" |
| `explosion` | `x, y, r` | Particle burst and ring |
| `pickup` | `playerId, weapon, index` | Toast for the picker |
| `roundEnd` | `number, winner` | Feed; scoreboard forced open |
| `roundStart` | `number` | Feed "Round N · go!"; pending inputs cleared |

## 5. Typical message flow

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>S: connect
  C->>S: profile:set (ack)
  C->>S: lobby:list (ack)
  S-->>C: lobby:update (every 3 s while in lobby)
  C->>S: match:create {mode: "tdm", map: "streets", visibility: "private", bots: true} (ack)
  S-->>C: ack MatchInfo + match:joined
  par 30 Hz
    C->>S: input
  and 15 Hz
    S-->>C: state
  and as things happen
    S-->>C: event (join, hit, kill, pickup, explosion, roundEnd, roundStart)
  end
  C->>S: match:leave (ack)
  S-->>C: lobby:update
```

## 6. Writing a custom client

1. Connect with `io(SERVER_URL, { transports: ['websocket'] })`.
2. Send `profile:set`, then one of the `match:*` events, and wait for `ok: true`.
3. Send `input` about 30 times a second with an increasing `seq`. More than 40/s is dropped.
4. Draw from `state`; use `ack` to discard your own inputs the server has already applied.
