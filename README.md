# HYDRA SPECTROSCOPE

A 2D sci-fi action-puzzle optics game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **HTML5 Canvas** (zero external frameworks or game engines).

Redirect, reflect, and split high-energy spectral light beams across five containment chambers to energize every elemental lock.

## Features

- **8 Hand-Crafted Chambers** with distinct visual environments and progressive optical puzzles:
  1. **Prism Calibration** — Single-mirror reflection basics (`Sector I • Cryo Optics`)
  2. **Dual Refraction** — Beam splitting + secondary mirror + chromatic filters (`Sector II • Prism Foundry`)
  3. **Chromatic Cascade** — Three-mirror cascade + amplifier + oscillating shutter (`Sector III • Solar Conduit`)
  4. **Hydra Convergence** — Dual-path splitter + twin outer mirrors + amplifier + rhythmic shutter (`Sector IV • Bio-Optic Vault`)
  5. **Core Singularity** — Mirror → splitter → mirror + amplifier + relay + opposing shutters (`Sector V • Singularity Core`)
  6. **Spectral Labyrinth** — Four-node branching mirror & splitter labyrinth (`Sector VI • Mirror Labyrinth`)
  7. **Prism Nexus** — Twin-splitter Red, Green, and Blue chromatic routing into 3 locks (`Sector VII • Chromatic Nexus`)
  8. **Hydra Final Convergence** — Full mastery chamber combining mirrors, splitters, amplifier, relay, RGB filters, opposing shutters, and 3 elemental locks (`Sector VIII • Omega Convergence`)
- **2D Raycasted Optics Engine:** Fixed-timestep (`60Hz`) simulation with High-DPI (`devicePixelRatio` up to `2x`) crisp Canvas rendering, exact ray-segment, ray-circle, and ray-AABB collision, smooth wavefront propagation, energy attenuation, chromatic Red/Green/Blue spectral filters, optical relay/amplifier nodes, and directional chevrons.
- **Responsive Controls:** Mouse drag (with pointer capture), scroll wheel, and full keyboard support.
- **Procedural Web Audio:** Stereo-spatialized Web Audio synthesizer (`SoundEngine`) with dynamics limiting, ambient laboratory crossfades (`menu`, `playing`, `paused`, `complete`), filter/relay/amplifier/lock SFX, mute toggle (`M` / **SFX**), and master volume slider (`VOL`).
- **Chamber Telemetry & 3-Star Ratings:** Live move counter (`MOVES / PAR`) in the HUD and completion summary, awarding 1–3 spectral stars based on move efficiency.
- **Accessibility & Touch Polish:** Toggleable Reduced-Motion mode (`prefers-reduced-motion` aware) and Colorblind / High-Contrast Spectral mode (`COLOR: STD / HC` with distinct beam patterns and symbols), keyboard focus outlines, touch drag, and mobile `±15°` nudge controls.
- **Persistence & Progress Summary:** Level-select progress bar (`chambers`, `stars`, `completion %`), per-chamber status (`COMPLETED` / `UNLOCKED` / `LOCKED`) with best times/moves/stars, and a safe **RESET PROGRESS** confirmation dialog that erases chamber records while preserving audio and accessibility settings.
- **Custom Chamber Sandbox / Editor:** Build, move, rotate, delete, save, load, clear, and playtest custom optical puzzles (`SOURCE`, `MIRROR`, `SPLITTER`, `RED`/`GREEN`/`BLUE` filters, `RELAY`, `AMP`, `TARGET`, and `WALL`) in an isolated `localStorage` slot (`hydra_spectroscope_save_v1_custom`) without affecting campaign progress.
- **Automated Optics & Solvability Test Suite:** Built-in diagnostics dashboard (`TEST SUITE` on the main menu) validating optical mechanics, all 8 campaign chamber schemas, bounded solvability verification, isolated storage persistence, and sandbox validation.

## Controls

| Action | Input |
| :--- | :--- |
| Rotate selected mirror/splitter/relay | **Click & Drag** / **Touch Drag** / **Mouse Wheel** / `A` `D` / `←` `→` |
| Step rotate (`±15°`) | `Q` / `E` or **◀ -15° / +15° ▶** touch buttons |
| Fine precision aim | Hold `Shift` |
| Select optical node | **Click node** / `Tab` / `Shift+Tab` / `1`–`9` |
| Toggle chamber hint | `H` or **HINT** button |
| Undo last rotation | `Ctrl + Z` or **UNDO** button |
| Pause / Resume | `P` or **PAUSE** button |
| Reset chamber | `R` or **RESET** button |
| Toggle audio | `M` or **SFX** button |
| Return to main menu | `Esc` or **MENU** button |

## Project Structure

```text
├── index.html       # Game shell, HUD, loading, title, pause, and completion overlays
├── style.css        # Responsive 16:9 layout, sci-fi glassmorphic UI, and animations
├── js/
│   ├── config.js    # Game configuration, level blueprints, and state enum
│   ├── audio.js     # Procedural Web Audio synthesizer and ambient drone
│   ├── particles.js # Pooled particle and shockwave ring system
│   ├── optics.js    # 2D raycasting, mirror reflection, and prism splitting
│   ├── renderer.js  # Canvas rendering for environments, beams, nodes, and locks
│   ├── input.js     # Keyboard, mouse, pointer, and wheel input manager
│   ├── storage.js   # Safe localStorage persistence and schema validation
│   ├── sandbox.js   # Custom chamber sandbox editor, placement, and isolated save/load
│   ├── tests.js     # Automated optics, campaign, solvability, storage, and sandbox tests
│   └── game.js      # Main game controller, fixed-timestep loop, and orchestration
└── README.md        # Project documentation
```

## Running Locally

Open `index.html` directly in any modern web browser via `file://`, or serve the folder with any static HTTP server. No build step, bundler, or external runtime dependencies are required.

## Custom Chamber Sandbox

1. Click **SANDBOX EDITOR** on the main menu.
2. Choose a placement tool (`SOURCE`, `MIRROR`, `SPLITTER`, `RED`, `GREEN`, `BLUE`, `RELAY`, `AMP`, `TARGET`, `WALL`) and click on the canvas to place elements, or use **SELECT** to drag, rotate (`Q`/`E`, `R`, mouse wheel, or **ROTATE +15°**), and delete (`Del` / **DELETE**).
3. Use **SAVE** / **LOAD** to persist your custom chamber in an isolated `localStorage` key (`hydra_spectroscope_save_v1_custom`) without affecting campaign progress.
4. Click **PLAYTEST** to test your chamber (requires at least one `TARGET`), and **EXIT** to return to the main menu.

## Automated Test Suite

1. **Open the Test Dashboard:** From the main menu, click **TEST SUITE** (press `Esc` or **CLOSE** to return).
2. **Run Tests:** Click **RUN ALL TESTS** to execute all 43 checks across **Optics**, **Campaign**, **Solvability**, **Storage**, and **Sandbox** categories, or click **RERUN FAILED** to re-execute any failed or inconclusive tests.
3. **Understanding Results:**
   - **PASS** — Assertion or reachability check succeeded.
   - **FAIL** — Assertion failed or schema/collision check detected a defect.
   - **INCONCLUSIVE** — Verification could not complete within the configured search budget or environment capability (for example, `localStorage` disabled).
4. **Known Limitations:**
   - Solvability verification uses a bounded `2500`-trace priority-guided search in `15°` increments across sampled moving-shutter phases; chambers exceeding that budget are reported as `INCONCLUSIVE` rather than falsely marked solved.
   - Storage persistence tests use isolated temporary `localStorage` keys and require browser `localStorage` access.

## Browser Compatibility

- Designed for modern desktop and mobile browsers (Chrome, Edge, Firefox, Safari) with HTML5 Canvas, Pointer Events, Web Audio API, and `localStorage`.
- Gracefully degrades when Web Audio or `localStorage` is restricted or unavailable.

## Release Checklist

- [x] All 10 modular scripts load cleanly in dependency order via `<script defer>` (`file://` compatible)
- [x] Zero duplicate HTML element IDs and zero unresolved DOM queries in `js/game.js`
- [x] All 8 campaign chambers preserved with move telemetry, par targets, 3-star ratings, hints, and undo
- [x] Accessibility modes (Reduced-Motion + High-Contrast Spectral Mode) and touch controls integrated
- [x] Custom Chamber Sandbox and 43-test Automated Test Suite isolated from campaign save data
- [ ] Manual browser verification across desktop & mobile viewports (run `TEST SUITE -> RUN ALL TESTS` in target browser)
