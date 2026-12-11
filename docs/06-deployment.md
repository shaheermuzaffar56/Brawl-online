# 06 · Deployment and Operations Guide

Maze Brawl is one Node.js process that can serve both the website and the WebSocket game server. In production the website is served from Netlify and the game server runs on Render.

## Live deployment (v1.1)

| | |
|---|---|
| URL | https://brawl-online-production.up.railway.app |
| Host | Railway, one service built from the repository `Dockerfile`; the Node.js server serves both the game page and Socket.IO |
| Plan | Free trial credit, no payment card attached |
| Branch | `main` |
| Deployed | 11 December 2026 |

To redeploy on Railway: New project → paste the repository URL → wait for the Docker build → Settings → Networking → Generate Domain. No environment variables are needed because the client and server share one origin.

## 1. Deployment architecture

```mermaid
flowchart LR
  subgraph Players
    PC["PC browser"]
    PH["Phone browser"]
  end

  subgraph Netlify["Netlify (CDN)"]
    D["dist/<br/>index.html with meta game-server<br/>js, css, shared, socket.io client<br/>_headers (CSP)"]
  end

  subgraph Render["Render · web service 'brawl-online-mb' (free)"]
    N["node server/index.js<br/>PORT from Render<br/>NODE_ENV=production"]
    HC["Health check<br/>GET /healthz"]
  end

  GH[("GitHub repo<br/>main branch")]

  PC & PH -- "HTTPS (page)" --> D
  PC & PH <-- "WSS (game)" --> N
  GH -- "push → npm run build:static" --> D
  GH -- "push → npm ci --omit=dev, npm start" --> N
  HC -.-> N
```

| Artifact | Built by | Runs on | Config file |
|---|---|---|---|
| Static client `dist/` | `npm run build:static` (`scripts/build-static.js`) | Netlify | `netlify.toml` |
| Game server | `npm ci --omit=dev` | Render (Node) | `render.yaml` |
| Container image | `docker build` | Any Docker host | `Dockerfile`, `.dockerignore` |

## 2. Prerequisites

- Node.js 20 or newer (`engines.node >=20`), npm
- For containers: Docker
- For hosting: GitHub, Render and/or Netlify accounts

## 3. Run locally

```bash
npm install
```

```bash
npm start
```

Open http://localhost:3000. For automatic restarts while editing:

```bash
npm run dev
```

To play from a phone on the same Wi-Fi, open `http://<your-computer-ip>:3000`.

## 4. Environment variables

### Game server

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port (Render sets this) |
| `HOST` | `0.0.0.0` | Bind address |
| `NODE_ENV` | `development` | `production` turns on 1 h static file caching |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error` |
| `MAX_ROOMS` | `200` | Room cap; new rooms are refused above it |
| `MAX_CONNECTIONS` | `1000` | Socket cap; new connections get "Server full" |
| `CORS_ORIGIN` | unset | Comma-separated origins allowed to open sockets from another domain (the Netlify URLs) |

Copy `.env.example` as a reference. The server reads only real environment variables; it does not load `.env` files by itself.

### Static build

| Variable | Required | Purpose |
|---|---|---|
| `GAME_SERVER_URL` | Yes | Full `http(s)://` URL of the game server, no trailing path. The build stops with an error if it is missing or malformed. |

## 5. Deploy the game server to Render

`render.yaml` (Blueprint) defines:

| Setting | Value |
|---|---|
| Service | `brawl-online-mb`, type `web`, runtime `node`, plan `free` |
| Build | `npm ci --omit=dev` |
| Start | `npm start` |
| Health check | `/healthz` |
| Env | `NODE_ENV=production`, `LOG_LEVEL=info`, `CORS_ORIGIN=https://stellular-kashata-29a5cb.netlify.app,https://brawl-online-mb.netlify.app` |

Steps:
1. Push the repository to GitHub.
2. On render.com: **New → Blueprint**, pick the repository. Render creates the service from `render.yaml`.
3. Wait for the first deploy (2–4 minutes). The URL is `https://brawl-online-mb.onrender.com`.
4. Every push to the default branch redeploys.
5. If your Netlify URL is different, update `CORS_ORIGIN` in `render.yaml` or in the Render dashboard.

> **Free tier:** the service sleeps after 15 minutes without traffic. The first visit after that takes 30–60 s while it wakes. Open the URL a minute before a demo.

## 6. Deploy the client to Netlify

`netlify.toml` already contains everything Netlify needs:

```toml
[build]
  command = "npm run build:static"
  publish = "dist"
[build.environment]
  NODE_VERSION = "20"
  GAME_SERVER_URL = "https://brawl-online-mb.onrender.com"
```

Steps:
1. On Netlify: **Add new site → Import an existing project**, choose the repository. No dashboard settings are needed.
2. To point at a different server, set `GAME_SERVER_URL` in **Site configuration → Environment variables** and redeploy.
3. Add the Netlify URL to the server's `CORS_ORIGIN`.

From a terminal instead:

```bash
GAME_SERVER_URL=https://brawl-online-mb.onrender.com npm run build:static
```

```bash
npx netlify-cli deploy --prod --dir dist
```

What `build-static.js` does:

```mermaid
flowchart LR
  A["check GAME_SERVER_URL"] -->|invalid| X(["exit 1"])
  A -->|ok| B["delete dist/"]
  B --> C["copy public/ → dist/"]
  C --> D["copy shared/ → dist/shared/"]
  D --> E["copy socket.io.min.js → dist/socket.io/socket.io.js"]
  E --> F["write server URL into meta game-server"]
  F --> G["write _headers: security headers,<br/>CSP connect-src = server http + ws URLs"]
```

## 7. Deploy with Docker

```bash
docker build -t maze-brawl .
```

```bash
docker run -d -p 3000:3000 --name maze-brawl maze-brawl
```

```bash
curl http://localhost:3000/healthz
```

The image is `node:22-alpine`, installs production dependencies only, runs as the non-root `node` user, sets `NODE_ENV=production`, and has a `HEALTHCHECK` every 30 s against `/healthz`. Pass other variables with `-e`, for example `-e MAX_ROOMS=50`.

## 8. Other hosts

| Host | Notes |
|---|---|
| Railway | Deploy from GitHub; start command `npm start` |
| Fly.io | `fly launch` detects the Dockerfile |
| VPS (Ubuntu) | Node 20+, `npm ci --omit=dev`, run under `pm2` or systemd, put Nginx in front with WebSocket upgrade headers (`Upgrade`, `Connection`) |
| Static-only hosts (GitHub Pages, Vercel static, Netlify alone) | Cannot run the game server; use the split setup in §5–6 |

## 9. Operations

### 9.1 Health

```bash
curl -s https://brawl-online-mb.onrender.com/healthz
```

```json
{ "status": "ok", "uptimeSec": 3605, "rooms": 3, "players": 7, "bots": 5 }
```

Render restarts the instance if the health check fails.

### 9.2 Logs
One JSON line per event, e.g.

```json
{"time":"2026-12-10T18:00:00.000Z","level":"info","msg":"room.created","code":"2n9ms","mode":"dm","map":"field","visibility":"public","bots":true,"practice":false}
```

The full list of log events is in [09 Data dictionary §7](09-data-dictionary.md#7-log-events). Set `LOG_LEVEL=debug` to also log socket connects and disconnects.

### 9.3 Shutdown
On `SIGTERM` or `SIGINT` the server logs `server.stopping`, stops the game loop and lobby timer, closes all sockets and the HTTP server, and exits. It force-exits after 5 s. All running matches end (state is in memory).

### 9.4 Capacity tuning

| Symptom | Action |
|---|---|
| "The server is at capacity" | Raise `MAX_ROOMS` or move to a bigger instance |
| `connect_error: Server full` | Raise `MAX_CONNECTIONS` |
| High CPU | Each room costs roughly the same per tick; lower `MAX_ROOMS` to protect running matches |

## 10. Continuous integration

There is **no CI workflow in the repository yet** (earlier docs mentioned `.github/workflows/ci.yml`, but the file was never added). Render and Netlify build on every push, but nothing runs the tests automatically. Adding a workflow that runs `npm ci && npm test` on Node 20 and 22 is tracked as K3 in [08](08-maintenance.md).

## 11. Release checklist

- [ ] `npm test` green locally
- [ ] `CHANGELOG.md` updated; version bumped in `package.json`
- [ ] Tag the release (`git tag vX.Y.Z` and push tags)
- [ ] Render deploy finished; `/healthz` returns `ok`
- [ ] Netlify deploy finished; page shows "Online"
- [ ] Smoke test: open on a PC and a phone, create a private match, join with the code
