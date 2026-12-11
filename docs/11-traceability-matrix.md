# 11 · Requirements Traceability Matrix

Maps each requirement in [02 SRS](02-requirements.md) to its design element in [03 SDD](03-system-design.md), the code that implements it, and the tests in [05](05-testing.md) that verify it.

Status: ✔ verified · ◐ partly verified / open issue · ○ not yet verified

## 1. Functional requirements

| Req | Summary | Design | Code | Tests | Status |
|---|---|---|---|---|---|
| FR-L1 | Name, colour, hat; saved locally | §4.1 | `validation.sanitizeProfile`, `ui.js` (`store`, `initLobby`) | T-09, T-10 | ✔ |
| FR-L2 | Live public match list | §4.1, §4.5 | `RoomManager.listPublic`, `socketHandlers.broadcastLobby`, `index.js` lobby timer, `ui.renderMatchList` | T-37 | ✔ |
| FR-L3 | Quick play | §4.1 | `RoomManager.quickPlay`, `match:quick` | T-38, T-36 | ✔ |
| FR-L4 | Create match with options | §4.1 | `RoomManager.createAndJoin`, `validation.parseCreateOptions`, `match:create` | T-12, T-33, T-40 | ✔ |
| FR-L5 | Join by code | §4.1 | `RoomManager.join`, `validation.parseRoomCode`, `match:join` | T-11, T-33, T-35 | ✔ |
| FR-L6 | Practice vs bots | §4.1 | `match:practice`, `RoomManager.createRoom({practice})` | T-35, T-37, I-02 | ✔ |
| FR-L7 | Connection status | §5.3 | `main.js` connect/disconnect handlers, `ui.setNetStatus` | M-02 | ○ |
| FR-L8 | Mode description, fighter preview | UI §3.2 | `ui.initLobby` (`modeDescriptions`, `drawPreview`) | — (visual) | ○ |
| FR-L9 | How to play dialog | Research §3, UI §3.7 | `ui.initHowTo`, `#howto` in `index.html` | Browser check (05 §4, v1.1) | ◐ |
| FR-G1 | Movement, aim, no diagonal boost | §6, §8.2 | `physics.moveEntity`, `Room.applyInput`, `input.sample` | T-04 – T-06, T-17, T-42 | ✔ |
| FR-G2 | Infinite pistol | §4.3 | `WEAPONS.pistol`, `Room.tryFire` | T-19 | ✔ |
| FR-G3 | Weapon pickups, one mag, 15 s refill | §5.2 | `Room.checkPickups`, `maps.PICKUP_TILES` | T-23 | ✔ |
| FR-G4 | Back to pistol when empty | §5.2 | `Room.tryFire` | T-23 | ✔ |
| FR-G5 | Swap | §5.2 | `Room.swapWeapon`, `input.js` (Q / wheel), `#bSwap` | T-24 | ✔ |
| FR-G6 | Splash damage, half self-damage | §4.3 | `Room.explode` | T-25, T-26 | ✔ |
| FR-G7 | 100 HP, 3 s respawn far from enemies | §5.2, D13 | `Room.damage`, `Room.spawn` | T-16, T-20 | ✔ |
| FR-G8 | Deathmatch to 15 | §4.4, §5.1 | `MODES.dm`, `Room.leaderScore` | T-27 | ✔ |
| FR-G9 | Team deathmatch to 30, balanced, no friendly fire | §4.4 | `MODES.tdm`, `Room.canDamage`, `smallerTeam`, `rebalanceBotTeams` | T-21, T-22, T-41 | ✔ |
| FR-G10 | 5 min rounds, 8 s results, restart | §4.4, §5.1 | `Room.updateRound`, `endRound`, `startRound` | T-27, T-28 | ✔ |
| FR-G11 | Two mirrored, fully connected maps | §11, UI §4 | `maps.buildMap`, `HALF_MAPS` | T-01 – T-03 | ✔ |
| FR-G12 | Bots | §7, D8 | `BotBrain`, `Room.balanceBots`, `physics.findPath`, `hasLineOfSight` | T-07, T-29, T-31 | ✔ |
| FR-G13 | HUD | UI §3.4 – §3.6 | `ui.updateHud`, `addFeed`, `flashHitmarker` | I-01 | ◐ |
| FR-G16 | Game-feel effects | Research §6, UI §3.8 | `public/js/effects.js`, `main.js` (`handleEvent`, `deathBurst`, `impactSparks`, `countStreak`), `Room.damage` (hit payload) | T-43 – T-49 | ✔ |
| FR-G14 | Max 10 players | §3 | `MAX_PLAYERS`, `Room.isFull`, `addHuman` | T-30 | ✔ |
| FR-G15 | Grenade throw distance 60–330 px | §4.3 | `Room.tryFire` (grenade branch), `parseInput` (`aimDist`) | T-26 | ✔ |
| FR-P1 | PC controls | UI §3.4 | `input.js` | I-01 | ✔ |
| FR-P2 | Touch twin sticks | UI §3.5 | `input.js` touch handlers, `renderer.drawFrame` sticks | I-01, M-01 | ◐ (M-01 open) |
| FR-P3 | Crossplay | §1.2 | Single protocol for all clients | I-01 | ✔ |
| FR-P4 | Return to lobby on disconnect | §5.3 | `main.js` `disconnect` handler | M-02 | ○ |
| FR-O1 | `/healthz` | §1.2 | `index.js`, `RoomManager.stats` | I-03, I-04 | ✔ |
| FR-O2 | `/api/matches` | §1.2 | `index.js` | — | ○ |
| FR-O3 | Graceful shutdown | Deploy §9.3 | `index.js` `shutdown()` | — | ○ |
| FR-O4 | Static client build | §1.2, D12 | `scripts/build-static.js`, `netlify.toml` | I-05 | ✔ |

## 2. Non-functional requirements

| Req | Summary | Design | Code | Tests | Status |
|---|---|---|---|---|---|
| NFR-1 | Authoritative server | D1, §10 | `Room` (all rules), `parseInput` | T-13, T-14, T-18, T-42, P-02 | ✔ |
| NFR-2 | Validation and sanitising | §10 | `validation.js` | T-09 – T-14 | ✔ |
| NFR-3 | Rate and size limits | §10 | `RateLimiter`, `socketHandlers`, `maxHttpBufferSize`, `MAX_CONNECTIONS` | T-15, M-03 | ◐ (K6) |
| NFR-4 | 30 Hz / 15 Hz; snapshot < 4 KB | §8.1, D10 | `index.js` loop, `Room.buildSnapshot` | T-32, P-01 (3085 B) | ✔ |
| NFR-5 | Prediction, interpolation | §8.2, §8.3 | `main.js` `reconcile`, `sendInputs`, `interpolatedPlayers` | Manual | ◐ |
| NFR-6 | Health, cleanup, room isolation | §4.5 | `RoomManager.leave`, `tickAll` try/catch | T-34, I-03 | ✔ |
| NFR-7 | Node 20+ / Docker | Deploy §7 | `Dockerfile`, `package.json` engines | Docker build | ✔ |
| NFR-8 | Usable at 360 px, 44 px targets | UI §3.3, §5 | `style.css` breakpoints | Manual | ◐ |
| NFR-9 | Shared rules; testable domain | D5, D9 | `shared/`, injected `rng`/`now` | 49 tests | ✔ |
| NFR-10 | Structured logs | Data dict. §7 | `logger.js` | I-03 | ✔ |
| NFR-11 | Security headers | §10 | `index.js` middleware, `_headers` | Code review | ◐ (K7) |
| NFR-12 | Capacity limits | §3 | `config.js`, `RoomManager.createRoom` | T-30, T-39 | ✔ |

## 3. Coverage summary

| | Total | ✔ | ◐ | ○ |
|---|---|---|---|---|
| Functional | 33 | 25 | 3 | 5 |
| Non-functional | 12 | 8 | 4 | 0 |

Every **Must** requirement has at least one test or integration run. The open items are covered by known issues K6, K7 and manual tests M-01, M-02 in [08](08-maintenance.md) and [05](05-testing.md).
