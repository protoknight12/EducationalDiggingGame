# Controls

Back to [INDEX](INDEX.md). Files: `src/engine/input.js`, touch markup in `src/index.html` (`#touch`), styles at the end of `src/style.css`. Related: [gameplay](gameplay.md), [ui](ui.md).

`input` object: `fwd`, `strafe` (−1..1), `up`, `down`, `drill`, `lookDX/lookDY` (accumulated pixels, consumed by `updatePlayer`), `pressed{}` one-shots consumed with `consume(name)`.

## PC
WASD/arrows move, mouse looks, **left mouse or F** drills, Space thrusters, Shift/C dive, **E** (or right-click) = use / open Inventory and close it again, B/I/J open Inventory sections, Q scan, T beacon, X dynamite, Esc/M menu.

### Pointer lock (owner complaint, Dec 2026: players kept toggling fullscreen to get the mouse back)
- `lockPointer()` asks for raw mouse input (`{unadjustedMovement:true}`), falls back to a plain request on `NotSupportedError`, never throws, and sets `input.lockFailed` when the browser refuses (Chrome blocks re-locking for ~1 s after the user pressed Esc).
- The mouse is grabbed **automatically**: on Start/Continue, and whenever a panel closes if it was opened while locked or after Esc (`relockOnClose` in main.js). Panel closes come from a click or key press, so the browser allows it.
- A click on the canvas while unlocked **only grabs the mouse**; it doesn't also drill or use.
- `#clickPlay` ("Click to play" box in the centre, `needsClickToPlay()`) shows whenever the game runs on desktop, no panel is open and the mouse isn't captured. It only covers the centre so the HUD buttons keep working.
- Mouse deltas over 250 px per event are dropped (bogus spikes on Chrome/Windows), and so is the first event after locking.
- Losing pointer lock (Esc, alt-tab) opens the menu unless we unlocked it ourselves for a panel (`unlockingForPanel`).
- Without pointer lock (`input.noLock`, or no API) mouse-drag looks and left button drills; dragging stops if the mouse leaves the window.

## Touch (`initTouch`)
Every touch gets a role on touchstart: a **button** (rect hit-test, hold buttons `drill/up/down` can be slid between), the **joystick** (any touch on the left 42% of the screen; floating stick shown where the thumb lands, radius 45 px), or **look** (right side, 1.6× drag). Buttons: DRILL (big, bottom-right), ▲ thrust, ▼ dive, USE/BAG (label switches when something is near), SCAN (after the skill). `applySettings` shows the layout when touch is detected or forced in Settings.

Look sensitivity: Menu → Settings (0.3–3×, stored in `st.settings.sens`).
