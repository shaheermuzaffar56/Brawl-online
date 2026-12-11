# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com), versioning: [SemVer](https://semver.org).

## [1.1.0] - 2026-12-11

Game feel and onboarding. Team: M. Alrayyan Umar, M. Najam-ul-Hassan, Shaheer Muzaffar.

### Added
- Game research document (`docs/00-research.md`): genre history, rules, mechanics, game logic and animation research, with sources.
- Game-feel effects (`public/js/effects.js`): floating damage numbers (merged per target), trauma-based screen shake, damage vignette and low-health pulse, death burst in the victim's colour, respawn ring, bullet impact sparks, kill-streak banner. All respect `prefers-reduced-motion`.
- "How to play" dialog: opens on the first visit and from the lobby header; weapon stats come from `shared/constants.js`.
- `hit` events now include `dmg`, `x` and `y` so clients can show damage numbers.
- Tests T-43 to T-49 (49 in total).
- Figma UI/UX design file: tokens, components, user flow, wireframes and high-fidelity screens.
- Requirements FR-L9 and FR-G16; team roles in the project plan.

## [Unreleased before 1.1.0]

### Added
- New lobby design (from Figma): navigation rail, command card, fighter card with live preview, animated demo battle in the background.
- Static client build for Netlify (`npm run build:static`, `scripts/build-static.js`, `netlify.toml`) with the game server on Render.
- `CORS_ORIGIN` setting so a client on another domain can connect.
- `.gitignore`, `.env.example`, `.dockerignore`.
- Documentation: vision and scope, use case / class / sequence / state / activity / ER diagrams, data dictionary (`docs/09`), UI design with wireframes and generated map layouts (`docs/10`), traceability matrix (`docs/11`).

### Changed
- Render service renamed to `brawl-online-mb`; CORS allows the Netlify origins.
- Netlify build works without dashboard settings (`GAME_SERVER_URL` set in `netlify.toml`).
- Docs corrected: there is no CI workflow yet; Quick play only joins rooms of the selected mode.
- Lobby: public matches moved above "Create a match"; colour swatches and headgear each fit on one row; bigger fighter preview; Team deathmatch badge reads "TDM" instead of "2V2"; rail highlight follows scrolling; keyboard controls card hidden on touch devices.
- Lobby on landscape phones: compact header so Quick play, Practice and Join fit without scrolling.

### Removed
- "Settings" rail button (it only scrolled to the fighter card).

### Fixed (UI)
- Phone bottom navigation: the four tabs were squashed into one corner by the Settings button; they now share the bar equally.

### Fixed
- K1: a modified client sending inputs at the 40/s rate limit could move ~33% faster (293 instead of 220 px/s). Each player now has a movement budget that refills at one input per tick (burst 3), so extra inputs no longer add speed. Regression test T-42.

## [1.0.0] - 2026-11-19

### Added
- Authoritative Node.js game server (Express + Socket.IO) with a 30 Hz fixed-timestep simulation and 15 Hz snapshots.
- Room manager: public/private matches, 5-character codes, quick play, practice rooms, automatic cleanup.
- Deathmatch and Team deathmatch modes with timed rounds, score limits and automatic restart.
- Fields and Streets maps (mirrored, maze-like).
- Pistol (infinite) plus assault rifle, shotgun, RPG and grenades as map pickups with one magazine.
- Server-side bots with line-of-sight combat and BFS pathfinding.
- Browser client: lobby, fighter customisation, HUD, kill feed, scoreboard, hit markers.
- PC keyboard/mouse and touch twin-stick controls (crossplay).
- Client-side prediction with reconciliation; interpolation of other players.
- Input validation, rate limiting, payload size limit, connection cap, security headers.
- `/healthz` and `/api/matches` endpoints, structured JSON logs, graceful shutdown.
- 41 automated tests, Dockerfile, Render blueprint.
- SDLC documentation in `docs/`.

## [0.1.0] - 2026-11-19

### Added
- Single-file peer-to-peer prototype used to validate gameplay and controls.
