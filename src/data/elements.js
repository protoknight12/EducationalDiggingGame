// Standard atomic weights (IUPAC, rounded) and CPK/Jmol-style display colors.
export const ELEMENTS = {
  H: { n: 1, name: 'Hydrogen', mass: 1.008, color: '#ffffff' },
  He: { n: 2, name: 'Helium', mass: 4.0026, color: '#d9ffff' },
  Li: { n: 3, name: 'Lithium', mass: 6.94, color: '#cc80ff' },
  Be: { n: 4, name: 'Beryllium', mass: 9.0122, color: '#c2ff00' },
  C: { n: 6, name: 'Carbon', mass: 12.011, color: '#7a7a7a' },
  O: { n: 8, name: 'Oxygen', mass: 15.999, color: '#ff3b3b' },
  F: { n: 9, name: 'Fluorine', mass: 18.998, color: '#90e050' },
  Na: { n: 11, name: 'Sodium', mass: 22.990, color: '#ab5cf2' },
  Mg: { n: 12, name: 'Magnesium', mass: 24.305, color: '#8aff00' },
  Al: { n: 13, name: 'Aluminium', mass: 26.982, color: '#bfa6a6' },
  Si: { n: 14, name: 'Silicon', mass: 28.085, color: '#f0c8a0' },
  S: { n: 16, name: 'Sulfur', mass: 32.06, color: '#ffff30' },
  Cl: { n: 17, name: 'Chlorine', mass: 35.45, color: '#1ff01f' },
  Ca: { n: 20, name: 'Calcium', mass: 40.078, color: '#3dff00' },
  Ti: { n: 22, name: 'Titanium', mass: 47.867, color: '#bfc2c7' },
  Cr: { n: 24, name: 'Chromium', mass: 51.996, color: '#8a99c7' },
  Mn: { n: 25, name: 'Manganese', mass: 54.938, color: '#9c7ac7' },
  Fe: { n: 26, name: 'Iron', mass: 55.845, color: '#e06633' },
  Ni: { n: 28, name: 'Nickel', mass: 58.693, color: '#50d050' },
  Cu: { n: 29, name: 'Copper', mass: 63.546, color: '#c88033' },
  Zn: { n: 30, name: 'Zinc', mass: 65.38, color: '#7d80b0' },
  As: { n: 33, name: 'Arsenic', mass: 74.922, color: '#bd80e3' },
  Sn: { n: 50, name: 'Tin', mass: 118.71, color: '#668080' },
  Sb: { n: 51, name: 'Antimony', mass: 121.76, color: '#9e63b5' },
  W: { n: 74, name: 'Tungsten', mass: 183.84, color: '#2194d6' },
  Pt: { n: 78, name: 'Platinum', mass: 195.08, color: '#d0d0e0' },
  Au: { n: 79, name: 'Gold', mass: 196.97, color: '#ffd123' },
  Hg: { n: 80, name: 'Mercury', mass: 200.59, color: '#b8b8d0' },
  Pb: { n: 82, name: 'Lead', mass: 207.2, color: '#575961' }
};

export function composition(counts) {
  let total = 0;
  const parts = [];
  for (const sym in counts) {
    const e = ELEMENTS[sym];
    if (!e) continue;
    const m = e.mass * counts[sym];
    total += m;
    parts.push({ sym: sym, name: e.name, count: counts[sym], mass: m, color: e.color });
  }
  parts.forEach(function (p) { p.pct = total ? p.mass / total * 100 : 0; });
  parts.sort(function (a, b) { return b.pct - a.pct; });
  return { parts: parts, molarMass: total };
}
