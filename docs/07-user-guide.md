# 07 · User Manual

Maze Brawl is a top-down arena shooter you play in your browser. No install, no account. Phones and computers play together.

## 1. Getting started

1. Open the game link in Chrome, Safari, Firefox or Edge.
2. Wait for the status in the top-right corner to say **Online**. If it says *Server offline*, the server is waking up; wait 30–60 seconds and refresh.
3. Set up your fighter on the right-hand **Your fighter** card:
   - **Callsign**: your name (up to 14 letters or numbers).
   - **Suit colour**: one of 8 colours.
   - **Headgear**: None, Cap, Band, Horns or Crown.

   These are saved in your browser for next time.
4. Pick how you want to play (see §2).

On a phone, turn the screen sideways for the best view.

## 2. Ways to play

```mermaid
flowchart TD
  L["Lobby"] --> Q["Quick play"]
  L --> J["Join with a code"]
  L --> PM["Public matches list → Join"]
  L --> CR["Create a match → Launch lobby"]
  L --> PR["Practice vs bots"]
  Q --> G["In a match"]
  J --> G
  PM --> G
  CR --> G
  PR --> G
  G -- "Leave" --> L
```

| Option | What happens |
|---|---|
| **Quick play** | Joins the busiest public match of the selected mode, or opens a new one with bots. |
| **Public matches** | Live list of open matches (mode, map, players). Tap **Join** on any of them. |
| **Join with a code** | Type the 5-character code a friend gave you, then **Join**. |
| **Create a match** | Choose the **Arena** (Fields or Streets), **Access** (Public or Private), the mode at the top, and whether bots fill empty slots. Tap **Launch lobby**. Your code is shown at the top of the screen; share it. |
| **Practice vs bots** | A private match against 5 bots. Nobody else can join. |

## 3. Controls

| Action | PC | Phone / tablet |
|---|---|---|
| Move | W A S D or arrow keys | Drag with your left thumb anywhere on the left half |
| Aim | Mouse | Drag with your right thumb on the right half |
| Shoot | Hold left mouse button | Push the right stick past about 60% |
| Grenade throw distance | How far the cursor is from you | How far you push the right stick |
| Swap weapon | Q or mouse wheel | **Swap** button |
| Scoreboard | Tab | **Scores** button |
| Leave the match | **Leave** button | **Leave** button |

## 4. The screen during a match

> **New in v1.1:** press **How to play** in the lobby header at any time for the rules, controls and weapon stats. During a match, yellow numbers show the damage you deal, the screen edge flashes red when you are hurt (and pulses when your health is low), and a banner appears when you get two or more eliminations within 4 seconds.


```
┌──────────────────────────────────────────────────────────────┐
│ [Leave]        You 3 · Top 7 / 15        4:12     [Scores]   │
│ Public · code 2n9ms · Deathmatch                             │
│                                              Nova ▸ Rook     │
│                                              Ash joined      │
│                         (you)                                │
│                           ◉──                                │
│                                               Assault rifle  │
│                                        21 left [Swap]  48 ms │
│ WASD move · mouse aim ·     ▓▓▓▓▓▓▓▓░░ 82                    │
│ click shoot · Q swap · Tab scores                            │
└──────────────────────────────────────────────────────────────┘
```

| Element | Meaning |
|---|---|
| Top centre | Deathmatch: your kills and the leader's kills / limit. Team deathmatch: Red vs Blue score. |
| Timer | Time left in the round (5:00 at the start) |
| Match line | Public/Private, the code to share, mode |
| Kill feed (top right) | Recent eliminations, joins and leaves |
| Health bar (bottom centre) | Green above 50, yellow above 25, red below |
| Weapon (bottom right; top right on touch screens) | Weapon in hand, ammo, Swap button, your ping in ms |
| Hit marker | A flash in the middle when your shot hits someone |
| Death screen | Who eliminated you and the respawn countdown |

## 5. Weapons

You always have a pistol. Other weapons lie on the map as glowing circles. Walk over one to pick it up. A dashed circle means it is coming back (15 seconds).

| Weapon | Ammo | Good for |
|---|---|---|
| Pistol | Infinite | Always with you; accurate |
| Assault rifle (AR) | 30 | Fast fire, medium range |
| Shotgun (SG) | 6 | 7 pellets; deadly up close |
| RPG | 2 | Explodes on impact with big splash damage |
| Grenades (NADE) | 3 | Thrown to where you aim; explode about 1 second after landing |

When the special weapon runs out you switch back to the pistol. If you die you lose it. Your own explosions hurt you too (half damage), so keep your distance.

## 6. Game modes

| Mode | Goal |
|---|---|
| **Deathmatch** | Everyone for themselves. First to 15 eliminations wins. |
| **Team deathmatch** | Red vs Blue. You cannot hurt teammates. First team to 30 wins. |

A round lasts up to 5 minutes. When it ends, the scoreboard shows for 8 seconds and a new round starts with scores reset. After you are eliminated you respawn after 3 seconds, as far from enemies as possible.

## 7. Maps

| Map | Look |
|---|---|
| **Fields** | A hedge maze with rocks on open grass |
| **Streets** | City blocks with buildings and parked cars |

Both maps are mirrored left to right so no side has an advantage. See [10 UI design §4](10-ui-design.md#4-map-layouts) for the full layouts.

## 8. Tips

- Pick up a special weapon early; bots will go for them too.
- Strafe while shooting; bots need about half a second to react.
- Use walls to break line of sight, then come out from a different side.
- In Team deathmatch, the scoreboard (Tab) shows who is on which team.

## 9. Troubleshooting

| Problem | What to do |
|---|---|
| Status says **Server offline** | The free server is waking up. Wait 30–60 s and refresh. |
| **No match found with that code** | Check the code. A match ends when everyone leaves. Practice matches cannot be joined. |
| **That match is full** | 10 players already. Try Quick play. |
| **Slow down a little.** | You clicked too fast. Wait a second. |
| Thrown back to the lobby with **Connection lost** | Your connection dropped. The game reconnects automatically; join again. |
| Movement feels jumpy | Check the ping next to your weapon. Wi-Fi is usually better than mobile data. |
| Touch controls do not appear | Tap the game area once; the game switches to touch mode on the first touch. |
