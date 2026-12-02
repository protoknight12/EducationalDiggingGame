# UI

Back to [INDEX](INDEX.md). Files: `src/ui/hud.js`, `src/ui/menus.js`, `src/ui/encyclopedia.js`, `src/index.html`, `src/style.css`. Related: [rendering](rendering.md) (overlay canvas), [controls](controls.md), [data-model](data-model.md).

## HUD (hud.js)
DOM boxes updated via a change cache (`set`): hull bar, cargo, coins, depth (`row × metersPerTile`), current goal, beacon/dynamite buttons. Under the crosshair: `#hTarget` (block name + Mohs, red if too hard) and `#hPrompt` ("[E] Factory"). Right side: `#feed` pickup feed (icon, "+1 Galena", rarity "1/1,781"). Top: `toast()` (discoveries clickable → encyclopedia), bottom: `hint()`. `shake()`, `flash()` and `hudFx.fade` drive the overlay effects.

## Inventory screen (menus.js) — Minecraft style
One panel titled **Inventory**, opened with E / the Inventory button (and from buildings). Top row `#pSecs` = sections `SECTIONS = ['inv','factory','lab','market','book','quests','travel']` (Rocket only once the Launch Pad exists or off-Earth). Second row `#pTabs` = sub-tabs of the section (Base Storage/Robot Cargo, Machines/Build, Sell/Buy, encyclopedia categories). Internally `PS.name` = section, `PS.tab` = sub-tab, so each section's render function is unchanged from the 2D game. `openPanel('factory')` etc. still works (opens that section). `inInventory()` tells main.js the inventory is open (E closes it). The **Menu** panel (Esc) is separate: Game/Settings, How to play, Save data, About.

## Encyclopedia (encyclopedia.js)
Discovery-unlocked entries: formula, composition bar (from `elements.js`), structure diagram (`diagrams.js`), Mohs bar with your drill marked, uses, trivia, **where to find it** (vein names with partner minerals, depth range, host rocks, "about 1 in N blocks" for visited worlds), how it's made, what it's used for, Wikipedia link.


## Encyclopedia → Periodic Table
First book tab (`ptable`, default when opening the book). 18-column grid from `ELEMENTS[*].p/g`; cell states: **found** (element item discovered, filled with the Jmol colour), **avail** (item exists, not yet discovered), **later** (phase 2/3, `LATER_PHASE`). Tapping a cell (`ptel`) shows an info card (Z, mass, state) with a link to the item entry or the phase it arrives in. Counter `elementsFound()` also feeds quests via `questHelpers.elements()`.

- Lab tree height follows the deepest skill row (Hull branch now has 7 rows with the radiation shielding skills).
