// Encyclopedia: discovery-unlocked entries with formula, composition, structure diagram, properties, uses, trivia.
import { ITEMS, CATS, ENCYCLOPEDIA_IDS, ITEM_OF_ELEMENT } from '../data/items.js';
import { ELEMENTS } from '../data/elements.js';
import { LATER_PHASE, PHASE_NAME } from '../data/phase1.js';
import { RECIPES, MACHINES } from '../data/recipes.js';
import { SKILLS } from '../data/skills.js';
import { WORLDS, HOSTS } from '../data/worlds.js';
import { composition } from '../data/elements.js';
import { iconURL } from '../gfx/icons.js';
import { drawStructure } from '../gfx/diagrams.js';
import { formulaHTML, parseFormula, esc, fmtNum } from '../util.js';
import { encyProgress } from '../game/state.js';

const HOST_WHERE = {
  soil: 'Earth: the top ~25–45 m.', clay: 'Earth: pockets in the topsoil and just below (0–80 m).', sand: 'Earth: loose pockets in the top ~170 m.',
  limestone: 'Earth: the sedimentary layer, ~25–360 m.', sandstone: 'Earth: bands within the sedimentary layer, ~25–360 m.',
  granite: 'Earth: ~320–790 m. Needs a Mohs 7 (steel) drill.', basalt: 'Earth: ~740–1250 m; also the Moon\'s maria (~80–380 m).',
  kimberlite: 'Earth: narrow vertical pipes below ~960 m.', peridotite: 'Earth: the very bottom of the world (unbreakable).',
  magma: 'Earth: pockets below ~840 m. Avoid touching it!', regolith: 'Moon: the top ~80–110 m.', anorthite: 'Moon: the deep highland crust below ~330 m.',
  chondrite: 'The asteroid: everywhere.', wood: 'Chop oak trees at base (they regrow).', latex: 'Tap rubber trees at base (they refill).',
  water: 'Build a Water Pump in the Factory.', pad: ''
};

function hostNames(hosts) {
  return hosts.map(function (h) { return ITEMS[HOSTS[h].item] ? ITEMS[HOSTS[h].item].name.replace(/ \(.*\)/, '') : ''; }).filter(Boolean).join(', ');
}
function whereFound(G, id) {
  const out = [];
  if (HOST_WHERE[id]) out.push(HOST_WHERE[id]);
  for (const wid in WORLDS) {
    const w = WORLDS[wid], m = w.metersPerTile;
    const parts = [];
    w.veins.forEach(function (v) {
      const mine = v.min.filter(function (x) { return x[0] === id; })[0];
      if (!mine) return;
      const others = v.min.filter(function (x) { return x[0] !== id; }).map(function (x) { return ITEMS[x[0]].name.replace(/ \(.*\)/, ''); });
      parts.push(v.name + (others.length ? ' (with ' + others.join(' + ') + ')' : '') + ': ' + (v.y[0] * m) + '–' + (v.y[1] * m) + ' m in ' + hostNames(v.hosts));
    });
    (w.scatter || []).forEach(function (sc) {
      if (sc.o === id) parts.push('Single crystals scattered through ' + hostNames(sc.hosts) + ', ' + (sc.y[0] * m) + '–' + (sc.y[1] * m) + ' m');
    });
    if (!parts.length) continue;
    let rar = '';
    if (G.st.visited[wid]) { const n = G.rarity(wid, id); if (n) rar = ' — about 1 in ' + fmtNum(n) + ' blocks'; }
    out.push(w.name + rar + ': ' + parts.join('; '));
  }
  return out;
}

function madeBy(id) {
  return RECIPES.filter(function (r) { return r.out.some(function (o) { return o[0] === id; }); });
}
function usedIn(id) {
  const r = RECIPES.filter(function (r) { return r.in.some(function (i) { return i[0] === id || i[2] === id; }) || (id === 'coal' || id === 'charcoal') && r.in.some(function (i) { return i[0] === '#fuel'; }); });
  const m = MACHINES.filter(function (m) { return m.cost.some(function (c) { return c[0] === id; }); });
  const s = SKILLS.filter(function (s) { return s.cost.some(function (c) { return c[0] === id; }); });
  return { r: r, m: m, s: s };
}
function machName(mid) { const m = MACHINES.filter(function (x) { return x.id === mid; })[0]; return m ? m.name : mid; }

function fmtRange(v, unit) {
  if (v == null) return '—';
  if (Array.isArray(v)) return v[0] + '–' + v[1] + (unit || '');
  return v + (unit || '');
}

// number of elements the player has isolated (discovered the element item)
export function elementsFound(G) {
  let n = 0;
  for (const sym in ITEM_OF_ELEMENT) if (G.st.discovered[ITEM_OF_ELEMENT[sym]]) n++;
  return n;
}

export function bookTabs(G, PS) {
  return '<button class="tab' + (PS.tab === 'ptable' ? ' on' : '') + '" data-tab="ptable">Periodic Table <span class="muted">' + elementsFound(G) + '/118</span></button>' + CATS.map(function (c) {
    const ids = ENCYCLOPEDIA_IDS.filter(function (id) { return ITEMS[id].cat === c.id; });
    const done = ids.filter(function (id) { return G.st.discovered[id]; }).length;
    return '<button class="tab' + (c.id === PS.tab ? ' on' : '') + '" data-tab="' + c.id + '">' + c.name + ' <span class="muted">' + done + '/' + ids.length + '</span></button>';
  }).join('');
}

export function renderEncyclopedia(G, PS) {
  if (PS.lastTab !== PS.tab && PS.book) PS.book.entry = null; // switching tabs returns to the grid
  PS.lastTab = PS.tab;
  if (PS.book && PS.book.entry) return entryHTML(G, PS.book.entry);
  if (PS.tab === 'ptable') return periodicTableHTML(G, PS);
  const p = encyProgress(G.st);
  let h = '<div class="flex" style="margin-bottom:8px"><div class="grow">Discovered <b class="gold">' + p.done + '/' + p.total + '</b> — every new material you find or make unlocks an entry (+coins!).</div></div>';
  h += '<div class="prog" style="margin-bottom:10px"><i style="width:' + (p.done / p.total * 100) + '%"></i></div><div class="egrid">';
  ENCYCLOPEDIA_IDS.filter(function (id) { return ITEMS[id].cat === PS.tab; }).forEach(function (id) {
    const it = ITEMS[id], known = G.st.discovered[id];
    h += '<button class="ecell' + (known ? '' : ' unk') + '" data-act="eentry" data-a="' + id + '"><img src="' + iconURL(id) + '">' + (known ? esc(it.name) : '???') + '</button>';
  });
  return h + '</div>';
}

// 18-column periodic table. Lit = isolated by the player; dim = obtainable now; dark = a later phase.
function periodicTableHTML(G, PS) {
  const cells = {};
  for (const sym in ELEMENTS) { const e = ELEMENTS[sym]; cells[e.p + ',' + e.g] = e; }
  const sel = PS.book && PS.book.el ? ELEMENTS[PS.book.el] : null;
  let h = '<div class="muted" style="margin-bottom:6px">Isolate an element (make or find the pure element) to light it up. <b class="gold">' + elementsFound(G) + '/118</b> found. Tap an element for details.</div>';
  if (sel) {
    const id = ITEM_OF_ELEMENT[sel.sym], later = LATER_PHASE[sel.sym];
    h += '<div class="card ptinfo"><b style="color:' + sel.color + '">' + sel.sym + '</b> <b>' + esc(sel.name) + '</b> <span class="muted">· Z = ' + sel.n + ' · ' + (sel.syn ? '[' + sel.mass + ']' : sel.mass) + ' u · ' + ({ s: 'solid', l: 'liquid', g: 'gas' })[sel.st] + ' at 20 °C' + (sel.syn ? ' · radioactive only' : '') + '</span><div>' +
      (id ? (G.st.discovered[id] ? '<a href="#" data-act="eentry" data-a="' + id + '">Open the ' + esc(ITEMS[id].name) + ' entry ▶</a>' : 'Obtainable now — see the hint in its <a href="#" data-act="eentry" data-a="' + id + '">entry</a>.') : esc(PHASE_NAME[later] || 'Coming later.')) + '</div></div>';
  }
  h += '<div class="ptable">';
  for (let p = 1; p <= 10; p++) {
    if (p === 8) { h += '<div class="ptgap"></div>'; continue; }
    for (let g = 1; g <= 18; g++) {
      const e = cells[p + ',' + g];
      if (!e) {
        // La/Ac placeholders point to the f-block rows
        h += (p === 6 || p === 7) && g === 3 && !e ? '<div class="pt fmark">' + (p === 6 ? '57–71' : '89–103') + '</div>' : '<div class="pt empty"></div>';
        continue;
      }
      const id = ITEM_OF_ELEMENT[e.sym], found = id && G.st.discovered[id];
      const cls = found ? 'found' : id ? 'avail' : 'later';
      h += '<button class="pt ' + cls + (sel && sel.sym === e.sym ? ' sel' : '') + '" data-act="ptel" data-a="' + e.sym + '"' + (found ? ' style="background:' + e.color + '"' : '') + '><i>' + e.n + '</i>' + e.sym + '</button>';
    }
  }
  h += '</div><div class="ptlegend muted"><span class="pt found" style="background:#ffd84a"></span> isolated <span class="pt avail"></span> obtainable now' + (Object.keys(LATER_PHASE).length ? ' <span class="pt later"></span> later phase' : '') + '</div>';
  return h;
}

function chipLink(G, id, n) {
  const it = ITEMS[id];
  const label = id === '#fuel' ? 'Fuel' : it.name.replace(/ \(.*\)/, '');
  const ic = id === '#fuel' ? 'coal' : id;
  return '<span class="chip"><img class="ico" src="' + iconURL(ic, 2) + '">' + (n ? n + '× ' : '') + esc(label) + '</span>';
}

function entryHTML(G, id) {
  const it = ITEMS[id];
  const known = G.st.discovered[id];
  let h = '<button class="btn small grey" data-act="eback">◀ Back</button>';
  if (!known) {
    const hint = it.cat === 'ore' || it.cat === 'gem' || it.cat === 'rock' ? 'Dig it up to unlock this entry.' : it.cat === 'note' ? 'Unlocks when you discover something related while exploring.' : 'Make it in the Factory (or buy it) to unlock this entry.';
    return h + '<div class="card" style="margin-top:8px;text-align:center"><img class="ico xl" style="filter:brightness(0);opacity:.6" src="' + iconURL(id) + '"><h3>???</h3><p class="muted">' + hint + '</p></div>';
  }
  h += '<div class="ehead" style="margin-top:6px"><img class="ico xl mr" src="' + iconURL(id) + '"><div class="grow"><h2>' + esc(it.name) + '</h2>' +
    (it.formula ? '<div class="formula">' + formulaHTML(it.formula) + '</div>' : '') +
    '<div class="muted">' + esc((CATS.filter(function (c) { return c.id === it.cat; })[0] || {}).name || '') + (it.crystal ? ' · ' + esc(it.crystal) : '') + '</div></div></div>';
  h += '<div class="ecols"><div>';
  let comp = null;
  if (it.formula || it.calc) {
    comp = composition(parseFormula(it.calc || it.formula));
    if (!comp.parts.length) comp = null;
  }
  if (it.struct && it.struct !== 'none') h += '<canvas class="diag" id="diagCv" width="300" height="190"></canvas>';
  if (comp) {
    h += '<div class="comp"><div class="muted">Composition by mass' + (comp.molarMass ? ' · molar mass ' + comp.molarMass.toFixed(2) + ' g/mol' : '') + '</div><div class="cbar">';
    comp.parts.forEach(function (p) { h += '<i style="width:' + p.pct + '%;background:' + p.color + '"></i>'; });
    h += '</div>';
    comp.parts.forEach(function (p) { h += '<div class="crow"><b style="background:' + p.color + '"></b>' + p.sym + ' · ' + p.name + ' — ' + p.pct.toFixed(1) + '%</div>'; });
    h += '</div>';
  }
  if (it.mix) h += '<div class="muted">Makeup: ' + esc(it.mix) + '</div>';
  h += '</div><div class="ebody">';
  if (it.cat !== 'component' && it.cat !== 'note') {
    h += '<table class="ptable">';
    if (it.mohs != null || it.cat !== 'chem') {
      const mo = it.mohs;
      h += '<tr><td>Mohs hardness</td><td>' + fmtRange(mo);
      if (mo != null) {
        const lo = Array.isArray(mo) ? mo[0] : mo, hi = Array.isArray(mo) ? mo[1] : mo;
        h += '<div class="mohsbar"><i style="left:' + (lo * 10) + '%"></i>' + (hi !== lo ? '<i style="left:' + (hi * 10) + '%"></i>' : '') + '<u style="left:' + Math.min(100, G.st.stat.drillPower * 10) + '%"></u></div><div class="muted">dashed = your drill (Mohs ' + G.st.stat.drillPower + ')</div>';
      }
      h += '</td></tr>';
    }
    h += '<tr><td>Density</td><td>' + (it.density == null ? (it.crystal === 'Gas' ? 'gas at room temperature' : '—') : fmtRange(it.density, ' g/cm³')) + '</td></tr>';
    if (it.crystal) h += '<tr><td>Structure</td><td>' + esc(it.crystal) + '</td></tr>';
    if (it.value) h += '<tr><td>Market value</td><td class="gold">' + it.value + ' ¢</td></tr>';
    h += '</table>';
  }
  h += '<p>' + esc(it.about) + '</p>';
  if (it.uses && it.uses.length) h += '<h4>' + (it.cat === 'note' ? 'Details' : 'Real-world uses') + '</h4><ul>' + it.uses.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>';
  if (it.trivia && it.trivia.length) h += '<h4>Did you know?</h4><ul>' + it.trivia.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>';
  const where = whereFound(G, id);
  if (where.length) h += '<h4>Where to find it</h4><ul>' + where.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>';
  const mb = madeBy(id);
  if (mb.length) {
    h += '<h4>How it\'s made</h4>';
    mb.forEach(function (r) { h += '<div class="recipe"><div class="muted">' + machName(r.m) + '</div><div class="flex wrap">' + r.in.map(function (i) { return chipLink(G, i[0], i[1]); }).join('') + '<span class="arrow">➜</span>' + r.out.map(function (o) { return chipLink(G, o[0], o[1]); }).join('') + '</div><div class="eq">' + formulaHTML(r.eq) + '</div></div>'; });
  }
  const ui = usedIn(id);
  if (ui.r.length || ui.m.length || ui.s.length) {
    h += '<h4>Used for</h4><div class="flex wrap">';
    ui.r.forEach(function (r) { h += '<span class="chip">' + machName(r.m) + ': ' + esc(r.out.map(function (o) { return ITEMS[o[0]].name.replace(/ \(.*\)/, ''); }).join(' + ')) + '</span>'; });
    ui.m.forEach(function (m) { h += '<span class="chip">Build ' + esc(m.name) + '</span>'; });
    ui.s.forEach(function (s) { h += '<span class="chip">Research ' + esc(s.name) + '</span>'; });
    h += '</div>';
  }
  if (it.wikiUrl) h += '<p class="muted" style="margin-top:10px">Source: <a href="' + it.wikiUrl + '" target="_blank" rel="noopener">Wikipedia — ' + esc(it.wiki.replace(/_/g, ' ')) + '</a></p>';
  h += '</div></div>';
  return h;
}

export function afterBook(G, PS) {
  const cv = document.getElementById('diagCv');
  if (!cv || !PS.book || !PS.book.entry) return;
  const it = ITEMS[PS.book.entry];
  const k = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
  cv.width = 300 * k; cv.height = 190 * k; cv._k = k;
  let colors = null;
  if (it.formula || it.calc) {
    const comp = composition(parseFormula(it.calc || it.formula));
    colors = comp.parts.map(function (p) { return p.color; });
  }
  drawStructure(cv, it, colors);
}

export function bookAct(G, a, x, y, PS) {
  if (a === 'ptel') { PS.book = PS.book || {}; PS.book.el = PS.book.el === x ? null : x; return true; }
  if (a === 'eentry') { PS.book = PS.book || {}; PS.book.entry = x; document.getElementById('pBody').scrollTop = 0; return true; }
  if (a === 'eback') { PS.book.entry = null; return true; }
  return false;
}
