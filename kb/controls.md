# Controls

Back to [INDEX](INDEX.md). Files: `src/engine/input.js`, touch markup in `src/index.html` (`#touch`), styles at the end of `src/style.css`. Related: [gameplay](gameplay.md), [ui](ui.md).

`input` object: `fwd`, `strafe` (−1..1), `up`, `down`, `drill`, `lookDX/lookDY` (accumulated pixels, consumed by `updatePlayer`), `pressed{}` one-shots consumed with `consume(name)`.

## PC
Click the canvas → pointer lock. WASD/arrows move, mouse looks, **left mouse or F** drills, Space thrusters, Shift/C dive, **E** (or right-click) = use / open Inventory and close it again, B/I/J open Inventory sections, Q scan, T beacon, X dynamite, Esc/M menu. Losing pointer lock (Esc) opens the menu unless we unlocked it ourselves for a panel (`unlockingForPanel` in main.js). Without pointer lock (e.g. automated tests, `input.noLock`), mouse-drag looks and left button drills.

## Touch (`initTouch`)
Every touch gets a role on touchstart: a **button** (rect hit-test, hold buttons `drill/up/down` can be slid between), the **joystick** (any touch on the left 42% of the screen; floating stick shown where the thumb lands, radius 45 px), or **look** (right side, 1.6× drag). Buttons: DRILL (big, bottom-right), ▲ thrust, ▼ dive, USE/BAG (label switches when something is near), SCAN (after the skill). `applySettings` shows the layout when touch is detected or forced in Settings.

Look sensitivity: Menu → Settings (0.3–3×, stored in `st.settings.sens`).
