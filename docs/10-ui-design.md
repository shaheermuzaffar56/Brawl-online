# 10 · UI / UX Design

Covers the visual system, screen wireframes, navigation and map layouts. Source: `public/index.html`, `public/css/style.css`, `public/js/ui.js`, `public/js/renderer.js`. The lobby layout comes from a Figma design (commit `d4859ab`).

**Figma file (v1.1):** [Maze Brawl · UI/UX design](https://www.figma.com/design/rNOGMwFdWB4gnKieJfXOdb). It contains design tokens bound to Figma variables (same names as the CSS custom properties), text styles, a component library (buttons, mode option, weapon tags, health bar, keys, toast, kill feed, streak banner, damage numbers), the user flow, low-fidelity wireframes, and editable high-fidelity screens: lobby on desktop and phone, the in-game HUD showing the v1.1 effects, and the How to play dialog.

## 1. Design principles

| Principle | How it shows up |
|---|---|
| One tap to play | **Quick play** is the largest button on the lobby |
| Same game on every device | One HTML page; layout adapts at 900 px and 620 px; controls switch to touch on the first touch |
| The game is the background | The lobby sits over a live, blurred demo battle drawn on the same canvas |
| Rules never live in the UI | `ui.js` and `renderer.js` only draw; every number comes from a server snapshot |
| Readable at a glance | Big HUD numbers, colour-coded health, team-coloured rings and names |

## 2. Visual system

### 2.1 Colour tokens (`:root` in `style.css`)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0b100d` | Page background, theme colour |
| `--panel` / `--panel-strong` | `rgba(17,25,20,.88)` / `rgba(11,16,13,.94)` | Cards and overlays |
| `--line` | `rgba(213,239,183,.16)` | Borders |
| `--ink` | `#f2f7ec` | Main text |
| `--mute` | `#9dac9d` | Secondary text, ping |
| `--lime` / `--lime-deep` | `#c6f432` / `#8db51b` | Brand accent, focus ring, healthy HP |
| `--orange` | `#ff7b3a` | Highlights |
| `--red` / `--blue` | `#ff5a4e` / `#4ea3ff` | Red and Blue teams, low HP |

The page is dark only (`color-scheme: dark`).

### 2.2 Typography

| Role | Font |
|---|---|
| Display (wordmark, headings) | **Russo One** (Google Fonts) |
| Body and UI | **Rubik** 400–700, fallback `system-ui` |

### 2.3 Components

| Component | Notes |
|---|---|
| Buttons | Min height 44 px, radius 10 px, bold; visible 3 px lime focus outline |
| Segmented control (`.seg`) | Mode, arena, access, hats; state in `aria-pressed` |
| Colour swatches | 8 buttons with `aria-label="Colour #hex"` |
| Toast (`#toast`, `role="status"`) | 1.8 s messages: errors, "You eliminated X", pickups |
| Error line (`#err`, `role="alert"`) | Lobby errors |
| Kill feed | Last 5 entries, each fades after 5 s |
| Hit marker | White X in the screen centre for 120 ms |

### 2.4 In-game drawing

| Element | Look |
|---|---|
| Fields | Checkered grass with flowers, hedge blocks, grey rocks |
| Streets | Dark asphalt, grey pavement tiles with yellow lane marks, coloured roofs, parked cars |
| Player | Circle in the suit colour, hat, weapon barrel, name above; team ring in TDM; white flash when hit |
| Pickup | Glowing circle with the weapon tag; dashed outline while refilling |
| Explosion | Particle burst plus an expanding ring |
| Touch sticks | Drawn where the thumb first lands; hint circles when no thumb is down |

## 3. Screens

### 3.1 Navigation

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Lobby
  state Lobby {
    direction LR
    Play: Play (command card)
    Fighter: Fighter card
    Matches: Public matches
    Create: Create panel
    Play --> Fighter: rail
    Play --> Matches: rail
    Play --> Create: rail
  }
  Lobby --> Game: Quick play / Join / Launch lobby / Practice
  state Game {
    HUD --> Scoreboard: Tab / Scores
    Scoreboard --> HUD: Tab / Scores
    HUD --> DeathOverlay: eliminated
    DeathOverlay --> HUD: respawn
    HUD --> RoundOver: round ends
    RoundOver --> HUD: next round
  }
  Game --> Lobby: Leave / connection lost
```

The left rail (bottom bar on phones) scrolls to the matching card; it does not change pages.

### 3.2 Lobby — desktop (> 900 px)

```
┌────┬─────────────────────────────────────────────────────────────────────────┐
│ MB │ ENTER THE ARENA                                        ● Online · 7 conn.│
│    │ Maze BRAWL                                                              │
│ HQ │ ┌──────────────────────────────────────────┐  ┌──────────────────────┐  │
│Play│ │ MATCHMAKING                              │  │ COMBATANT     [Ready]│  │
│    │ │ Choose your fight                        │  │ Your fighter         │  │
│ ID │ │ 01 Select mode                           │  │   ┌──────────────┐   │  │
│Fght│ │ [FFA Deathmatch ][TDM Team deathmatch]   │  │   │  (spinning   │   │  │
│    │ │ Every fighter for themselves. First…     │  │   │   preview)   │   │  │
│ VS │ │ ┌──────────────────────────────────────┐ │  │   └──────────────┘   │  │
│Mtch│ │ │ QUICK PLAY                           │ │  │ Callsign [Player123] │  │
│    │ │ │ Find the best available match        │ │  │ Suit colour          │  │
│ +  │ │ └──────────────────────────────────────┘ │  │ ● ● ● ● ● ● ● ●      │  │
│Crte│ │ [Practice vs bots]  [MATCH CODE][Join]   │  │ Headgear             │  │
│    │ │ (error line)                             │  │ [No][Cp][Bd][Hr][Cr] │  │
│    │ └──────────────────────────────────────────┘  │ ┌──────────────────┐ │  │
│    │ ┌──────────────────────────────────────────┐  │ │ WASD Move  Mouse │ │  │
│    │ │ LIVE NOW   Public matches  Auto refresh  │  │ │ Click Fire  Q Swp│ │  │
│    │ │ Deathmatch · Fields · bots   2/10 [Join] │  │ └──────────────────┘ │  │
│    │ │ Team DM · Streets            5/10 [Join] │  └──────────────────────┘  │
│    │ └──────────────────────────────────────────┘                            │
│    │ ┌──────────────────────────────────────────┐                            │
│    │ │ PRIVATE LOBBY              02            │                            │
│    │ │ Create a match                           │                            │
│    │ │ Arena [Fields][Streets] Access [Pub][Prv]│                            │
│    │ │ [x] Fill empty slots with bots [Launch]  │                            │
│    │ └──────────────────────────────────────────┘                            │
└────┴─────────────────────────────────────────────────────────────────────────┘
          (background: live demo battle on Streets, dimmed and blurred)
```

The rail highlights the section you are looking at, both when you click it and when you scroll.

### 3.3 Lobby — tablet (≤ 900 px), phone portrait (≤ 620 px) and phone landscape

```
 Tablet (≤ 900 px)                      Phone portrait (≤ 620 px)
┌──┬──────────────────────────┐        ┌──────────────────────┐
│MB│ Maze BRAWL      ● Online │        │ Maze BRAWL  ● Online │
│HQ│ ┌──────────────────────┐ │        │ ┌──────────────────┐ │
│ID│ │ Choose your fight    │ │        │ │ Choose your fight│ │
│VS│ │ [DM][TDM]            │ │        │ │ [ Deathmatch    ]│ │
│+ │ │ [ QUICK PLAY       ] │ │        │ │ [ Team DM       ]│ │
│  │ │ [Practice][Code][Go] │ │        │ │ [ QUICK PLAY    ]│ │
│  │ └──────────────────────┘ │        │ │ [Practice vs bots]│ │
│  │ [ Public matches      ]  │        │ │ [CODE     ][Join]│ │
│  │ [ Create a match      ]  │        │ └──────────────────┘ │
│  │ [ Your fighter        ]  │        │ [ Public matches   ] │
│  │   (stacked, 1 column)    │        │ [ Create a match   ] │
└──┴──────────────────────────┘        │ [ Your fighter     ] │
 72 px icon rail                       ├──────────────────────┤
                                       │ PLAY FIGHTER VS  +   │ ← fixed bottom bar,
                                       └──────────────────────┘   4 equal tabs

 Phone landscape (height ≤ 500 px)
┌──┬───────────────────────────────────────────────┐
│HQ│ MAZE BRAWL                           ● Online │
│ID│ ┌───────────────────────────────────────────┐ │
│VS│ │ CHOOSE YOUR FIGHT                         │ │
│+ │ │ [FFA Deathmatch]   [TDM Team deathmatch]  │ │
│  │ │ Red versus Blue. Coordinate…              │ │
│  │ │ [ QUICK PLAY                          > ] │ │
│  │ │ [Practice vs bots]  [MATCH CODE   ][Join] │ │
│  │ └───────────────────────────────────────────┘ │
└──┴───────────────────────────────────────────────┘
  kickers, intro copy and the MB badge are hidden so every play action fits without scrolling
```

Breakpoints:

| Width / height | Change |
|---|---|
| ≤ 900 px | Rail shrinks to 72 px; content becomes one column; fighter card no longer sticky |
| ≤ 620 px | Rail becomes a fixed bottom bar of 4 equal tabs (respects the safe area); mode buttons stack; lobby scrolls |
| Height ≤ 500 px, landscape | Compact header and command card; kickers, intro copy and MB badge hidden |
| Touch device (`body.touch`) | Keyboard "Field controls" card hidden |
| Height ≤ 700 px and width > 900 px | Tighter spacing; controls card hidden |

### 3.4 In-game HUD — PC

```
┌──────────────────────────────────────────────────────────────────────┐
│ [Leave]          Red 12 · Blue 9            3:41          [Scores]   │
│ Private · code 2n9ms · Team deathmatch                               │
│                                                  Nova ▸ Rook         │
│                                                  Juno (bot) joined   │
│                                                                      │
│              ◯Rook                ✕ (hit marker)                     │
│                     ◉ you  ─────                                     │
│                                       ◎ AR pickup                    │
│                                                   Assault rifle      │
│                                            21 left [Swap (Q)]  48 ms │
│ WASD move · mouse aim ·          ▓▓▓▓▓▓▓░░░ 72                       │
│ click shoot · Q swap · Tab scores                                    │
└──────────────────────────────────────────────────────────────────────┘
```

Positions: match line and kill feed under the top bar (left / right); health bar bottom centre; weapon panel bottom right; keyboard help bottom left.

The camera follows your player; the map is larger than the screen.

### 3.5 In-game HUD — touch

```
┌──────────────────────────────────────────────────────────────┐
│ [Leave]       You 3 · Top 7 / 15        4:12       [Scores]  │
│ Public · code 2n9ms                         Nova ▸ Rook      │
│                                             Pistol ∞ [Swap]  │
│                         ◉ you                                │
│                                                              │
│   ╭───╮                                         ╭───╮        │
│  (  ●  )  ← move stick                aim stick →(  ●  )     │
│   ╰───╯     (left half)          (right half,    ╰───╯       │
│                                   fires past 60%)            │
│                       ▓▓▓▓▓▓▓▓░░ 82                          │
└──────────────────────────────────────────────────────────────┘
```

On touch devices (`body.touch`) the keyboard help line is hidden and the weapon panel moves to the top right, so it is not under the aim thumb.

### 3.6 Overlays

```
 Death overlay                      Scoreboard (Tab, or forced at round end)
┌─────────────────────────┐        ┌────────────────────────────────────┐
│  Eliminated by Nova     │        │ Round over · Blue team wins        │
│  Respawning in 2…       │        │ Player              Kills  Deaths  │
└─────────────────────────┘        │ ● Nova (Blue)          9      2    │
                                   │ ● you  (Red)           7      3    │ ← highlighted
                                   │ ● Rook (bot) (Red)     4      6    │
                                   │ Next round in 6s.                  │
                                   └────────────────────────────────────┘
```

Rows are sorted by kills, then fewest deaths. The hint line says "Share code X so friends can join", "Practice match against bots." or the next-round countdown.

## 4. Map layouts

Generated from `shared/maps.js` (`buildMap`). Each map is 32 × 22 tiles; the dashed line is the mirror axis. Circles are weapon pickups.

### 4.1 Fields

![Fields map](assets/map-field.svg)

Hedge maze in open grass with scattered rocks. Pickups: 2 × AR, 2 × shotgun, 2 × RPG, 2 × grenades.

### 4.2 Streets

![Streets map](assets/map-streets.svg)

City blocks (solid buildings) with parked cars as cover; the outer border is buildings. Same pickup set.

### 3.7 How to play dialog (v1.1)

A native `<dialog>` opened by the "How to play" pill in the lobby header, and automatically once on the first visit (remembered in `localStorage` as `mb_seenHowTo`). Sections: Goal (both modes), Controls (PC and touch), Weapons (a table generated from `WEAPONS` in `shared/constants.js`), and Rules worth knowing. It closes with the × button, "Got it, let me play", Esc, or a click on the backdrop. It opens with a 220 ms scale (0.96 → 1) and fade using `--ease-out`; with reduced motion it only fades.

### 3.8 Game-feel layer (v1.1)

| Element | Where | Notes |
|---|---|---|
| Damage numbers | Above the enemy you hit | Yellow; 50+ damage is larger and orange; pellets merge |
| Damage vignette | Screen edge | Red, fades in about 0.45 s; pulses below 30 HP |
| Screen shake | Camera | Trauma model, max 14 px; off with reduced motion |
| Death burst / respawn ring | World | Victim's suit colour / respawning fighter's colour |
| Impact sparks | Where a bullet hits a wall | 5 sparks, 140 ms |
| Streak banner | Upper centre | "Double kill", "Triple kill", "Rampage" |

## 5. Accessibility

| Item | Status |
|---|---|
| Keyboard focus | Visible lime outline on all buttons and inputs |
| Labels | Rail buttons, swatches and the code input have `aria-label`s; segmented buttons use `aria-pressed` |
| Live regions | Toast is `role="status"`; lobby error is `role="alert"` |
| Touch targets | ≥ 44 px buttons; 50 px bottom-bar items on phones |
| Colour | Teams are also shown as text "(Red)" / "(Blue)" on the scoreboard |
| Gaps | The game canvas itself is not accessible to screen readers; no reduced-motion option for the lobby background |
