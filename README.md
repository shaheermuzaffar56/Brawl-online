# Maze Brawl

A cross-platform, real-time multiplayer top-down shooter that runs in the browser, built by **M. Alrayyan Umar, M. Najam-ul-Hassan and Shaheer Muzaffar** for Web Programming (BS Software Engineering, Riphah International University). Phones and PCs play in the same match. The game runs on an **authoritative Node.js server**: clients send inputs, the server simulates the world and broadcasts the result, so no client can give itself extra health or speed.

![Node](https://img.shields.io/badge/node-%3E%3D20-339933) ![Tests](https://img.shields.io/badge/tests-49%20passing-c6f432) ![License](https://img.shields.io/badge/license-MIT-blue)

## Features

| Area | What it does |
|---|---|
| Lobby | Player name, colour and hat; public match list; Quick play; join by 5-character code; create public or private matches |
| Modes | Deathmatch (first to 15) and Team deathmatch (first team to 30), 5-minute rounds that restart automatically |
| Maps | **Fields** (hedge maze in open grass) and **Streets** (city blocks and parked cars), both mirrored for fairness |
| Weapons | Pistol with infinite ammo; assault rifle, shotgun, RPG and grenades spawn on the map with one magazine |
| Bots | Server-side AI fills empty slots and powers single-player practice |
| Game feel (v1.1) | Damage numbers, screen shake, damage vignette, low-health pulse, death bursts, respawn rings, impact sparks, kill-streak banners; respects reduced motion |
| Onboarding (v1.1) | "How to play" dialog with rules, controls and a weapon table generated from the game constants |
| Crossplay | Keyboard + mouse on PC, twin virtual thumbsticks on touch screens |
| Netcode | 30 Hz server simulation, 15 Hz snapshots, client-side prediction with reconciliation, interpolation of other players |
| Ops | `/healthz` endpoint, structured JSON logs, rate limiting, input validation, graceful shutdown, Docker image, Netlify + Render split hosting |

**Play it live:** https://brawl-online-production.up.railway.app · **Design:** [Figma file](https://www.figma.com/design/rNOGMwFdWB4gnKieJfXOdb) · **Report:** [Assignment 3 project report (PDF)](docs/Project-Report.pdf)

## Quick start

```bash
git clone https://github.com/<your-username>/maze-brawl.git
cd maze-brawl
npm install
npm start              # http://localhost:3000
npm test               # 49 automated tests
```

Open the URL in two browser windows (or a phone on the same Wi-Fi using your computer's IP address) to play against yourself.

## Project structure

```
maze-brawl/
├── server/
│   ├── index.js              # HTTP + Socket.IO bootstrap, fixed-timestep game loop
│   ├── config.js             # environment configuration
│   ├── logger.js             # structured JSON logger
│   ├── net/socketHandlers.js # socket events → room manager (validation, rate limits)
│   └── game/
│       ├── Room.js           # authoritative match simulation
│       ├── RoomManager.js    # create / join / quick play / cleanup
│       ├── BotBrain.js       # bot AI (line of sight + BFS pathfinding)
│       ├── validation.js     # sanitises every client payload
│       └── RateLimiter.js    # token bucket
├── shared/                   # code used by BOTH server and browser
│   ├── constants.js          # tunables, weapons, modes
│   ├── maps.js               # map layouts
│   └── physics.js            # collision, movement, pathfinding
├── public/                   # static client
│   ├── index.html
│   ├── css/style.css
│   └── js/ (main, input, renderer, ui)
├── scripts/build-static.js   # builds dist/ for Netlify
├── tests/                    # node:test suites
├── docs/                     # SDLC documentation and diagrams
├── Dockerfile · render.yaml · netlify.toml
```

## Documentation (SDLC)

| Phase | Document | Diagrams inside |
|---|---|---|
| Research | [00 Game research](docs/00-research.md) | Genre history, rules, mechanics, logic, animation inventory |
| Planning | [01 Vision, scope and project plan](docs/01-project-plan.md) | SDLC iterations, work breakdown |
| Requirements | [02 Software requirements specification](docs/02-requirements.md) | Product context, use case diagram |
| Design | [03 Software design document](docs/03-system-design.md) | C4 context and containers, components, class, 6 sequence, 3 state machine, server-tick activity, bot AI flowchart |
| Design | [04 API and protocol reference](docs/04-api-reference.md) | Message flow |
| Design | [09 Data dictionary](docs/09-data-dictionary.md) | Entity–relationship diagram |
| Design | [10 UI / UX design](docs/10-ui-design.md) · [Figma file](https://www.figma.com/design/rNOGMwFdWB4gnKieJfXOdb) | Screen navigation, wireframes, map layouts; Figma tokens, components, user flow, high-fidelity screens |
| Testing | [05 Test plan and report](docs/05-testing.md) | Test pyramid |
| Testing | [11 Traceability matrix](docs/11-traceability-matrix.md) | Requirement → design → code → test |
| Deployment | [06 Deployment and operations guide](docs/06-deployment.md) | Deployment diagram, static build flow |
| Operation | [07 User manual](docs/07-user-guide.md) | Play flow |
| Maintenance | [08 Maintenance, known issues and roadmap](docs/08-maintenance.md) · [CHANGELOG](CHANGELOG.md) | Scaling path |

Diagrams are written in [Mermaid](https://mermaid.js.org) and render directly on GitHub.

## Tech stack

Node.js 20+, Express 4, Socket.IO 4, HTML5 Canvas, vanilla ES modules (no build step), `node:test`.

## License

MIT, see [LICENSE](LICENSE).
