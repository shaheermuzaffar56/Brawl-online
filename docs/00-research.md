# 00 · Game Research

Before any requirements were written, the team studied the kind of game Maze Brawl belongs to: where it comes from, what its rules are, how its mechanics and logic work, and which animations make it feel good to play. This document records that research and how each finding shaped the game.

| | |
|---|---|
| Project | Maze Brawl (Brawl-online) |
| Course | Web Programming, BS Software Engineering, Riphah International University |
| Team | M. Alrayyan Umar · M. Najam-ul-Hassan · Shaheer Muzaffar |
| SDLC phase | Planning / research (feeds [01 Project plan](01-project-plan.md) and [02 Requirements](02-requirements.md)) |

## 1. The selected game

Maze Brawl is a **real-time, top-down arena shooter** played in the browser. Up to 10 fighters move around a maze-like map, pick up weapons and try to eliminate each other. It belongs to three overlapping traditions:

| Tradition | What it contributes to Maze Brawl |
|---|---|
| Twin-stick shooters | Move in one direction while aiming and firing in another |
| Arena deathmatch | Score by eliminating other players; respawn and keep fighting until a score or time limit |
| Mobile hero/arena shooters | Short rounds, virtual thumbsticks on touch screens, readable top-down art |

## 2. Background and history

### 2.1 Twin-stick shooters (1982 →)

*Robotron: 2084* was designed by Eugene Jarvis and Larry DeMar and released in arcades by Williams Electronics in 1982. It wasn't the first game with two joysticks, but it's the one credited with making the control scheme popular. Jarvis has explained that separating movement from firing let players run and shoot in different directions at once. The first prototype didn't even have a fire button. The design faded and then came back strongly in the 2000s.

**Finding → design:** independent movement and aiming is the core of the genre, so Maze Brawl keeps them separate on every platform: WASD plus mouse on PC, and two thumbsticks on touch screens (FR-G1, FR-P1, FR-P2).

### 2.2 Deathmatch (1993 →)

id Software's *Doom* (December 1993) shipped with a co-operative mode and a competitive mode called **deathmatch**. Designer John Romero is credited with coining the term, and has said the idea came from fighting games. The original game supported up to four players over a local network.

**Finding → design:** the deathmatch rules (score one point per elimination, respawn after dying, first to a limit wins) are simple and well understood, so they became Maze Brawl's main mode. A team variant was added for co-operative play (FR-G8, FR-G9).

### 2.3 Mobile top-down shooters (2017 →)

Supercell's *Brawl Stars* soft-launched in June 2017 and was released worldwide on 12 December 2018 on iOS and Android, after more than 500 days of testing. It uses a top-down camera with a movement joystick on the left of the screen and an attack joystick on the right that you drag to aim. It showed that a fast shooter can work well on a phone if the controls are designed for thumbs and matches are short.

**Finding → design:** Maze Brawl uses the same left/right thumbstick split, keeps rounds to 5 minutes, and lets phone and PC players share a match (FR-P2, FR-P3, FR-G10).

### 2.4 Comparison

| | Robotron: 2084 | Doom deathmatch | Brawl Stars | **Maze Brawl** |
|---|---|---|---|---|
| Year | 1982 | 1993 | 2018 | 2026 |
| Platform | Arcade cabinet | PC (LAN) | iOS, Android | **Any browser, PC and phone together** |
| Camera | Top-down | First person | Top-down | **Top-down** |
| Controls | Two joysticks | Keyboard (+ mouse later) | Two virtual sticks | **Mouse + keys, or two virtual sticks** |
| Players | 1 | Up to 4 | 3v3 (most modes) | **Up to 10, bots fill gaps** |
| Install | — | Yes | Yes (app store) | **No install, open a link** |
| Cheating risk | — | Peer-to-peer | Server-side | **Authoritative server** |

## 3. Rules

| Rule | Research basis | Maze Brawl value |
|---|---|---|
| Win condition | Deathmatch: first to a frag limit | Deathmatch: first to **15** eliminations · Team deathmatch: first team to **30** |
| Time limit | Short rounds keep matches fair for late joiners (mobile shooters) | **5 minutes**, then the leader wins; the scoreboard shows for 8 s and a new round starts |
| Health | Fixed health pool, no regeneration in classic arena shooters | **100 HP** |
| Respawn | Respawn quickly after death to keep the action going | **3 s**, at a spawn point away from enemies, with the pistol |
| Default weapon | Players must never be unarmed | **Pistol with infinite ammo** |
| Power weapons | Map pickups create points worth fighting over | **AR, shotgun, RPG, grenades**: one magazine each, respawn **15 s** after being taken |
| Friendly fire | Team modes usually turn it off | **Off** between team-mates; your own explosives still hurt you at **half damage** |
| Fairness | Symmetric maps (common in competitive design) | Both maps are **mirrored left/right** |

## 4. Gameplay mechanics

| Mechanic | How it works in Maze Brawl | Why |
|---|---|---|
| Movement | 220 px/s in 8 directions, slides along walls | Constant speed is predictable, which makes client-side prediction accurate |
| Aiming | 360° aim from the mouse or the right thumbstick | The twin-stick principle (2.1) |
| Projectiles | Bullets are fast moving objects, not instant "hitscan" rays | Walls block them naturally, players can see the shot travel, and the maze works as cover |
| Spread | Each weapon has a random spread angle (pistol 0.03 rad, shotgun 0.3 rad) | Keeps long-range fights from being decided by perfect aim alone |
| Pellets | The shotgun fires 7 pellets per shot | Strong up close, weak far away: a clear trade-off |
| Splash damage | Rockets and grenades deal full damage at the centre, falling to 40 % at the edge of the blast | Rewards accuracy without making near-misses useless |
| Grenade arc | Thrown grenades land at the aim distance (60–330 px) after a short flight, with a 1.15 s fuse | Lets players bounce damage around corners in the maze |
| Pickups | Walk over a glowing circle to take the weapon | No extra button, so it works the same on touch |
| Bots | Bots fill empty slots and follow the same rules as humans | A match is always available, even with one human online |

Weapon stats (from `shared/constants.js`):

| Weapon | Damage | Shots per second | Ammo | Role |
|---|---|---|---|---|
| Pistol | 18 | 3.6 | ∞ | Reliable fallback |
| Assault rifle | 12 | 10.5 | 30 | Sustained medium range |
| Shotgun | 11 × 7 pellets | 1.3 | 6 | Close range burst |
| RPG | 95 (blast radius 100) | 1 | 2 | Area denial |
| Grenades | 90 (blast radius 105) | 1.4 | 3 | Indirect fire around walls |

## 5. Game logic

**Authoritative server.** The research showed that peer-to-peer games like early Doom let any player alter the game. Maze Brawl's own v0.1 prototype had the same problem. So the server runs the whole simulation: clients send only inputs (move direction, aim angle, fire), and the server decides movement, hits, damage and scores.

**Fixed timestep.** The server simulates the world 30 times a second and sends snapshots 15 times a second. A fixed step makes results identical no matter how fast each computer is.

**Client-side prediction and reconciliation.** Waiting for the server before moving your own character feels sluggish, because every input has to travel to the server and back. Following Gabriel Gambetta's *Fast-Paced Multiplayer* series, the client moves your fighter immediately. It numbers every input, and when a snapshot arrives it resets to the server's position and replays any inputs the server hasn't processed yet. Other players are drawn about 110 ms in the past and interpolated between two snapshots, so they move smoothly.

**Bot AI.** Bots look for a target in line of sight. If they can't see one, they use breadth-first search (BFS) over the tile grid to find a path to the nearest enemy or weapon pickup.

**Security.** Every message from a client is validated and rate-limited, and movement is capped per tick, so a modified client can't move faster or fire more often than the rules allow (see [03 System design §10](03-system-design.md)).

## 6. Animations and game feel

### 6.1 What the research says

**"Juice".** In their 2012 talk *Juice it or lose it*, Martin Jonasson and Petri Purho took a plain block-breaking game and showed how layering small effects (particles, screen shake, sound, animation) made the same game far more satisfying, without adding any new mechanic. "Game feel" or "juice" is now a standard term for this tactile quality.

**Trauma-based screen shake.** In his GDC 2016 talk *Math for Game Programmers: Juicing Your Cameras With Math*, Squirrel Eiserloh described driving camera shake from a single **trauma** value between 0 and 1. Events add trauma, trauma decays over time, and the shake is proportional to **trauma²**, so small hits barely move the camera and big ones clearly do. Engines such as Bevy publish examples built on this model.

**Restraint.** Effects that fire constantly become noise, and moving the screen can make some players uncomfortable. So every effect needs a purpose, a short duration, and a reduced-motion fallback.

### 6.2 Animation inventory

| Animation | Purpose | Timing / curve | Reduced motion | Version |
|---|---|---|---|---|
| Lobby demo battle | Shows what the game looks like before you play | Continuous, slow camera drift | Unchanged (background only) | 1.0 |
| Pickup bob and glow | Draws the eye to weapons on the map | Sine wave, 250 ms period | Unchanged | 1.0 |
| Muzzle flash | Confirms a shot left the gun | 60 ms | Unchanged | 1.0 |
| Hit flash | Shows which fighter was hit | 120 ms white overlay | Unchanged | 1.0 |
| Explosion burst and ring | Shows the blast radius | 300–500 ms, particles slow down | Unchanged | 1.0 |
| Grenade blink | Warns that a grenade is about to explode | Blinks in the last 0.4 s | Unchanged | 1.0 |
| **Floating damage numbers** | Feedback: how much damage you dealt. Shotgun pellets merge into one total | 700 ms, rise with `ease-out` (0.23, 1, 0.32, 1), fade in the last 40 % | Fade only, no rise | **1.1** |
| **Screen shake** | Feedback for explosions nearby and for taking damage | Trauma model, shake = trauma² × 14 px, decays 1.6/s | **Off** | **1.1** |
| **Damage vignette** | State: you just took damage | Red screen edge, fades over ~0.45 s | Unchanged (no movement) | **1.1** |
| **Low-health pulse** | State: health is 30 or below | Slow pulse (1.6 s cycle) | Static red edge | **1.1** |
| **Death burst** | Feedback and spatial: who was eliminated, and where | 18 pieces in the victim's suit colour, 550 ms | Unchanged | **1.1** |
| **Respawn ring** | Spatial: where a fighter re-enters | Ring grows 18→48 px with `ease-out`, 450 ms | Unchanged | **1.1** |
| **Bullet impact sparks** | Feedback: the shot hit a wall, not a player | 5 sparks, 140 ms | Unchanged | **1.1** |
| **Kill-streak banner** | Delight: Double kill, Triple kill, Rampage (2+ eliminations within 4 s) | 200 ms in with `ease-out`, held 1.4 s; a CSS transition so a quick second streak retargets smoothly | Fade only | **1.1** |
| **How-to-play dialog** | Explains the rules on the first visit | 220 ms scale 0.96→1 plus fade | Fade only | **1.1** |

The v1.1 effects live in `public/js/effects.js` and are covered by tests T-45 to T-49 ([05 Testing](05-testing.md)).

## 7. How the research became requirements

| Research finding | Requirement |
|---|---|
| Twin-stick control (Robotron) | FR-G1, FR-P1, FR-P2 |
| Deathmatch scoring and respawn (Doom) | FR-G7, FR-G8, FR-G9 |
| Short rounds, thumbsticks, crossplay (Brawl Stars) | FR-G10, FR-P2, FR-P3 |
| Map pickups as objectives | FR-G3, FR-G4, FR-G5 |
| Splash damage with falloff | FR-G6 |
| Authoritative server, prediction (Gambetta) | NFR-1, NFR-5 |
| Game-feel feedback (Jonasson & Purho, Eiserloh) | FR-G13, FR-G16 (v1.1 effects), FR-L9 (How to play) |

## Sources

- [Robotron: 2084](https://en.wikipedia.org/wiki/Robotron:_2084), Wikipedia
- [Eugene Jarvis delivers a postmortem of Robotron: 2084 (GDC 2014)](https://gamedeveloper.com/design/the-singularity-beckons-a-classic-i-robotron-2084-i-postmortem), Game Developer
- [John Romero](https://en.wikipedia.org/wiki/John_Romero), Wikipedia
- [Deathmatch](https://doomwiki.org/wiki/Deathmatch), DoomWiki
- [Brawl Stars goes global](https://supercell.com/en/news/brawl-stars-goes-global), Supercell, 12 Dec 2018
- [Brawl Stars review](https://www.androidauthority.com/brawl-stars-review-935330/), Android Authority
- [Fast-Paced Multiplayer (Part II): Client-Side Prediction and Server Reconciliation](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html), Gabriel Gambetta
- [Fast-Paced Multiplayer (Part III): Entity Interpolation](https://gabrielgambetta.com/entity-interpolation.html), Gabriel Gambetta
- [Juice It or Lose It](https://gdcvault.com/play/1016789/Juice-It-or-Lose), Martin Jonasson and Petri Purho, GDC Vault
- [Math for Game Programmers: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing), Squirrel Eiserloh, GDC 2016
- [2D screen shake example](https://bevy.org/examples/camera/2d-screen-shake/), Bevy engine
- [Game feel](https://en.wikipedia.org/wiki/Game_feel), Wikipedia
