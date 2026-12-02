// 16x16 item icons: hand-drawn templates recolored with each item's palette.
import { canvas, drawTemplate, palMap, rect, px, shade } from './pixel.js';
import { ITEMS } from '../data/items.js';

export const TPL = {
  chunk: [  // faceted rock (lit top face, shaded sides) — drawn in the pixel-art MCP editor
    '................', '................', '.......oooo.....', '.....oohhhho....',
    '....ohwhhhhhoo..', '...ohhhhhhhhlmo.', '..ohhhhhhhhllmo.', '..olhhhhhhllmmo.',
    '.ollllhhhllmmmdo', '.olllllhlmmmmddo', '.ollllllmmmmmddo', '..ollllmmmmmddo.',
    '..odlllmmmdddo..', '...oddlmmdddo...', '....oooooooo....', '................'],
  gem: [
    '................', '................', '................', '....oooooooo....',
    '...ohwhllllmo...', '..ohhhllllmmmo..', '.oooooooooooooo.', '.ohhllllllmmmdo.',
    '..ohlllllmmmdo..', '...ohllllmmdo...', '....ohlllmdo....', '.....ohlmdo.....',
    '......oldo......', '.......oo.......', '................', '................'],
  diamond: [
    '................', '................', '....oooooooo....', '...ohwhlhllmo...',
    '..ohhlhllmlmmo..', '.oooooooooooooo.', '.ohlhllllmlmmdo.', '..ohlhlllmlmdo..',
    '...ohlhllmlmo...', '....ohlllmmo....', '.....ohllmo.....', '......ohmo......',
    '.......oo.......', '................', '................', '................'],
  nugget: [
    '................', '................', '................', '................',
    '......ooo.......', '....oohhlo......', '...ohhwllmoo....', '..ohhllllmmmo...',
    '..ohllllmmmmdo..', '.ohllllmmmmmdo..', '.olllmmmmmmddo..', '..olmmmmmddddo..',
    '..oodddddddoo...', '....ooooooo.....', '................', '................'],
  ingot: [  // redrawn in the pixel-art MCP editor
    '................', '................', '................', '................',
    '......oooooooo..', '.....ohhhhhhhlo.', '....ohwhhhhhllo.', '...ohhhhhhhhllo.',
    '..ooooooooooolo.', '..olllllllllomdo', '..olmmmmmmmmlmdo', '..ommmmmmmmmmddo',
    '..odddddddddmdo.', '..oooooooooooo..', '................', '................'],
  dust: [  // redrawn in the pixel-art MCP editor
    '................', '................', '................', '................',
    '................', '................', '.......ooo......', '......ohhlo.....',
    '.....ohwhllo....', '....ohhlhlmmo...', '...ohlllllmmmo..', '..ohllmlllmmdmo.',
    '..olllllmmmdmdo.', '.ollmlmmmmmdddmo', '.ommmmmmdmdddddo', '..oooooooooooooo'],
  crystal: [
    '................', '.......oo.......', '......ohlo......', '......ohlo......',
    '..oo..ohlmo.....', '.ohlo.ohlmo..oo.', '.ohlo.ohlmo.ohlo', '.ohlmoohlmo.ohlo',
    '.ohlmoohlmo.ohmo', '.ohlmoohlmooohmo', '..ohmoohlmoohmo.', '..ohmmohlmmohmo.',
    '..oddmoddmmddo..', '...oooooooooo...', '................', '................'],
  log: [
    '................', '................', '................', '...oooooooooo...',
    '..ohhoddmdmdmo..', '.ohllhodmmdmmdo.', '.ohlmlhodmmdmdo.', '.ohlmlhodmdmmdo.',
    '.ohllhoddmmdmdo.', '..ohhodmdmmdmo..', '...oooooooooo...', '................',
    '................', '................', '................', '................'],
  flask: [  // redrawn in the pixel-art MCP editor
    '......oBBo......', '......ogGo......', '......owGo......', '......owGo......',
    '....ooggGGoo....', '...ogggggGGGo...', '..oggwgggGGGGo..', '..ogwggggGGGGo..',
    '..ogwggggGGGGo..', '.ohhhhhhhhhhhho.', '.ollllmmhmmdddo.', '..ollmhmmmdddo..',
    '..olmmmmmhdddo..', '...ommmmddddo...', '....ommddddo....', '.....oooooo.....'],
  gas: [  // redrawn in the pixel-art MCP editor
    '................', '......oooo......', '.....osSSco.....', '......oSSo......',
    '.....oooooo.....', '....ohhllmdo....', '...ohwhllmmdo...', '...ollllllmmo...',
    '...olwllllmdo...', '...olllllmmdo...', '...olwllllmdo...', '...olllllmmdo...',
    '...olllllmmdo...', '...olllllmmdo...', '....ommmmmdo....', '.....oooooo.....'],
  sheet: [  // redrawn in the pixel-art MCP editor
    '................', '................', '...ooooooooooo..', '..ohhhhhhhhhhlo.',
    '..ohwllllwlllmo.', '..olwwllllwllmo.', '..ollwwllllwlmo.', '..olllwwllllwmo.',
    '..ollllwwllllmo.', '..olllllwwlllmo.', '..ollllllwwllmo.', '..olllllllwllmo.',
    '..ommmmmmmmmmdo.', '..oooooooooooo..', '................', '................'],
  ball: [
    '................', '................', '................', '......oooo......',
    '....oohhllo.....', '...ohhwllmmo....', '..ohhwlllmmmo...', '..ohllllmmmmo...',
    '.ohlllmmmmmmdo..', '.ollmmmmmmmddo..', '.olmmmmmmmdddo..', '..ommmmmddddo...',
    '...oddddddo.....', '....oooooo......', '................', '................'],
  wire: [
    '................', '................', '................', '.....oooooo.....',
    '...oohlhlhmoo...', '..ohlhooooomdo..', '.ohlho....omdmo.', '.olho......omdo.',
    '.olmo......omdo.', '.ohlmo....omddo.', '..ohlmooooomdo..', '...oomlmlmdoo...',
    '.....oooooo.....', '................', '................', '................'],
  circuit: [
    '................', '................', '.oooooooooooooo.', '.ohhhhhhhhhhhmo.',
    '.ohtttlllttttmo.', '.ohlltcccctllmo.', '.ohlptcccctplmo.', '.ohllpccccpllmo.',
    '.ohlltcccctllmo.', '.ohtttlllttttmo.', '.ohlllllllpplmo.', '.ohllttttlpplmo.',
    '.ommmmmmmmmmmdo.', '.oooooooooooooo.', '................', '................'],
  motor: [  // redrawn in the pixel-art MCP editor
    '................', '................', '................', '....oooooooo....',
    '...osssssssSo...', '..osowowowoSco..', '..osCCCCCCCSco..', '..osCCtCtCCSoooo',
    '..osCtCtCtCSsSSo', '..osCCCCCCCSoooo', '..osowowowoSco..', '...oSSSSSSSco...',
    '....oooooooo....', '...oSo....oSo...', '...oco....oco...', '................'],
  cell: [  // redrawn in the pixel-art MCP editor
    '................', '......oooo......', '......oTSo......', '.....oooooo.....',
    '....osssssSo....', '....oSSSSSco....', '....ohhllmdo....', '....ohwllmdo....',
    '....oyyyyyyo....', '....ohl+lmdo....', '....ohl++mdo....', '....ohllmmdo....',
    '....ohllmmdo....', '....osssssSo....', '.....oooooo.....', '................'],
  laser: [
    '................', '................', '................', '................',
    '................', '.ooooo..........', '.oSsSoooooooo...', '.oSsSohhhhhhho..',
    '.oSsSollllllmow.', '.oSsSommmmmmdo..', '.oSsSoooooooo...', '.ooooo..........',
    '................', '................', '................', '................'],
  gauze: [  // redrawn in the pixel-art MCP editor
    '................', '................', '..oooooooooooo..', '..osssssssssSo..',
    '..oshlhlhlhlSo..', '..oslmlmlmlmSo..', '..oshlhlhlhlSo..', '..oslmlmlmlmSo..',
    '..oshlhwhlhlSo..', '..oslmlmlmlmSo..', '..oshlhlhlhlSo..', '..oslmlmlmldSo..',
    '..oSSSSSSSSSco..', '..oooooooooooo..', '................', '................'],
  dynamite: [
    '.........w......', '........wyw.....', '.........f......', '........f.......',
    '.......oo.......', '.....oooooo.....', '....ohhllmdo....', '....ohhllmdo....',
    '....oBBBBBBo....', '....ohhllmdo....', '....ohhllmdo....', '....ohhllmdo....',
    '....oBBBBBBo....', '....ohhllmdo....', '.....oooooo.....', '................'],
  beacon: [
    '................', '.......ww.......', '......whhw......', '.......oo.......',
    '.......oo.......', '.....oooooo.....', '....ohhhhlmo....', '....ohllllmo....',
    '....olwwwwmo....', '....ollllmmo....', '....ommmmmdo....', '...oooooooooo...',
    '...oddddddddo...', '...oooooooooo...', '................', '................'],
  fossil: [
    '................', '................', '.....oooooo.....', '...oohhhhhloo...',
    '..ohlllllllmmo..', '.ohllooooooomdo.', '.ohlohhhhhlomdo.', '.ohlohlooolomdo.',
    '.ohlohlohololdo.', '.ohlohlloolomdo.', '.ohlohmmmmmomdo.', '.ohmoooooooommo.',
    '..ommmmmmmmmdo..', '...ooddddddoo...', '.....oooooo.....', '................'],
  note: [
    '................', '................', '..oooooooooooo..', '..ohhhhhhhhhmo..',
    '..ohlllllllmmo..', '..ohlkkkkklmmo..', '..ohlllllllmmo..', '..ohlkkkklllmo..',
    '..ohlllllllmmo..', '..ohlkkkkkllmo..', '..ohlllllllmmo..', '..ommmmmmmmmdo..',
    '..oooooooooooo..', '................', '................', '................'],
  // ── GregTech-style material forms (pixel-art MCP, Dec 2026) for the periodic-table update ──
  smalldust: [
    '................', '................', '................', '................',
    '................', '................', '................', '................',
    '................', '................', '....oooooo......', '...ohhhlldo.....',
    '..ohhhlllmmo....', '.ohhhhllhmmmo...', '.ohhhldlmmmdo...', '..oooooooooo....'],
  plate: [
    '................', '..oooooooooooo..', '.ohhhhhhhhhhhdo.', '.ohwwhhhhhhhmdo.',
    '.ohwllllllllmdo.', '.ohlllllhlmlmdo.', '.ohlllmlllllmdo.', '.ohlllllllllmdo.',
    '.ohllhlllmllmdo.', '.ohlllllllllmdo.', '.ohllllmllllmdo.', '.ohlllllllllmdo.',
    '.ohmmmmmmmmmmdo.', '.oddddddddddddo.', '..oooooooooooo..', '................'],
  rod: [
    '..............o.', '............ooho', '...........ohlmo', '..........ohlmdo',
    '.........ohlmdo.', '........ohlmdo..', '.......ohlmdo...', '......ohlmdo....',
    '.....ohlmdo.....', '....ohlmdo......', '...ohlmdo.......', '..ohlmdo........',
    '..ohmdo.........', '..omdo..........', '...oo...........', '................'],
  gear: [
    '.......oo.......', '..ooo.ohho.ooo..', '.ohhhoohhoolllo.', '.ohhhhhhhllllmo.',
    '.ohhhhmmmmllmmo.', '..ohhwhlllmmmo..', '.oohwhloolmdmoo.', 'ohhhmlo..omddddo',
    'ohhhmlo..omddddo', '.oolmlloomdddoo.', '..ollmmmmddddo..', '.olllmddddddddo.',
    '.ollmmmdddddddo.', '.olmmooddoodddo.', '..ooo.oddo.ooo..', '.......oo.......'],
  foil: [
    '................', '................', '..oooooooooooo..', '.ohhhhhhhhhhhho.',
    '.ohlllhllllhllo.', '.ohllhllllhlllo.', '.ohlhllllhllllo.', '.ohhllllhllllho.',
    '.ohllllhlllloo..', '.ohlllhllllwdo..', '.ohllhllllhho...', '.ohlhllllohho...',
    '.ommmmmmmdoo....', '..oooooooo......', '................', '................'],
  lump: [
    '................', '................', '................', '.......o........',
    '.....oohooo.....', '...oohhhhllo....', '..ohhhhllwlloo..', '.ohhhwwlllllmmo.',
    '.ohllwllllmmmmo.', '.olllllllmmmmmdo', '.olllllmmmmmmddo', '.olllmmmmmmdddo.',
    '..ommmmmmddddo..', '...oommdddddo...', '.....ooooooo....', '................'],
  pellet: [
    '................', '................', '................', '.....ooooo......',
    '....owhhhmo.....', '....ollllmo.....', '....ollllmo.....', '....oddddmo.....',
    '..oooooooo......', '.owhhhmooooo....', '.ollllmwhhhmo...', '.ollllmllllmo...',
    '.oddddmllllmo...', '..oooooddddmo...', '.......ooooo....', '................'],
  sample: [
    '.......oo.......', '......owgo......', '......oggo......', '......oggo......',
    '.....oggGGo.....', '....ogwgGGGo....', '....ogwgGGGo....', '....ogggGGGo....',
    '....ogggGGGo....', '....oghhhhGo....', '....oglwmmGo....', '....ogllmmGo....',
    '....ogllmmGo....', '....ogggGGGo....', '.....oooooo.....', '................'],
  fcell: [
    '.....oooooo.....', '....owssssSo....', '....owssssSo....', '...oggggggggo...',
    '...ohhwwllmdo...', '...ohhwlllmdo...', '...ohhwlllmdo...', '...ohhwlllmdo...',
    '...ohhwlllmdo...', '...ohhwlllmdo...', '...ohhwlllmdo...', '...ohhwlllmdo...',
    '...ohhllllmdo...', '...owsssssSSo...', '...owsssssSSo...', '....oooooooo....']
};

const FIXED = {
  w: '#ffffff', g: '#e8f4ff', G: '#a8c4dc', c: '#2a2a3a', p: '#ffd84a', t: '#f0b060',
  C: '#c8642e', s: '#d8dae0', S: '#8a90a0', T: '#d8dae0', '+': '#ffffff', B: '#3a2a1a',
  y: '#ffe066', f: '#c8b090', k: '#5a4a3a'
};

// templates where the fixed copper winding color should alternate with palette
const TEMPLATE_FOR = { brick: 'ingot', core: 'ball' };

const cache = {};
export function iconCanvas(id) {
  if (cache[id]) return cache[id];
  const it = ITEMS[id];
  const type = it ? it.icon : 'chunk';
  const tplName = TEMPLATE_FOR[type] || type;
  const tpl = TPL[tplName] || TPL.chunk;
  const pal = it ? it.pal : ['#fff', '#ccc', '#888', '#444'];
  const extra = Object.assign({}, FIXED);
  if (type === 'motor') { extra.c = '#f0965a'; }
  const c = canvas(16, 16), ctx = c.getContext('2d');
  drawTemplate(ctx, tpl, palMap(pal, extra), 0, 0, false);
  if (type === 'core') {
    // metal frame + glow
    const m = '#8a90a0', md = '#4a4e5a';
    rect(ctx, 2, 2, 3, 1, m); rect(ctx, 2, 2, 1, 3, m);
    rect(ctx, 11, 2, 3, 1, m); rect(ctx, 13, 2, 1, 3, m);
    rect(ctx, 2, 13, 3, 1, md); rect(ctx, 2, 11, 1, 3, md);
    rect(ctx, 11, 13, 3, 1, md); rect(ctx, 13, 11, 1, 3, md);
  }
  if (type === 'brick') {
    px(ctx, 5, 10, shade(pal[3], -0.3)); px(ctx, 9, 9, shade(pal[3], -0.3)); px(ctx, 11, 10, shade(pal[3], -0.3));
  }
  if (it && it.cat === 'crushed') {
    // little sparkle to tell crushed ore apart
    px(ctx, 12, 7, '#ffffff'); px(ctx, 11, 8, '#ffffff'); px(ctx, 13, 8, '#ffffff'); px(ctx, 12, 9, '#ffffff');
  }
  cache[id] = c;
  return c;
}

// Draw any template with any palette (used for material forms: same template, element colours).
const tcache = {};
export function templateIcon(tplName, pal) {
  const key = tplName + '|' + pal.join(',');
  if (tcache[key]) return tcache[key];
  const c = canvas(16, 16);
  drawTemplate(c.getContext('2d'), TPL[tplName] || TPL.chunk, palMap(pal, Object.assign({}, FIXED)), 0, 0, false);
  tcache[key] = c;
  return c;
}

const urlCache = {};
export function iconURL(id, scale) {
  scale = scale || 3;
  const key = id + '@' + scale;
  if (urlCache[key]) return urlCache[key];
  const src = iconCanvas(id);
  const c = canvas(16 * scale, 16 * scale), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, 16 * scale, 16 * scale);
  let url = '';
  try { url = c.toDataURL(); } catch (e) { url = ''; }
  urlCache[key] = url;
  return url;
}

export function iconImg(id, cls) {
  return '<img class="ico ' + (cls || '') + '" src="' + iconURL(id) + '" alt="">';
}
