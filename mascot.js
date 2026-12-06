/* Llum: the mascot of Camí a Lluc, a round full moon in little coral walking boots, drawn as inline SVG. She keeps you company
 * through the night walk from Palma to Lluc, and hands over to the sun at dawn.
 * Browser: <script src="mascot.js"></script> then Mascot.svg('cheer') or Mascot.head('idle', { size: 64 }).
 * Node:    const Mascot = require('./mascot.js')   (scripts/make-icons.mjs, scripts/og.mjs).
 * No external assets and no text. She faces the viewer; when she walks, she walks to the right (the way the route goes).
 * The app animates the parts by class:
 *   .mascot-body (bob), .mascot-glow (her moonlight), .mascot-eyes (blink), .mascot-pupils (look), .mascot-mouth (talk),
 *   .mascot-crown (the top of the moon: seasonal hats go in here), .mascot-puffs (dust puffs: empty in the still poses),
 *   .mascot-arm (the arms: wave), .mascot-leg and .mascot-boot (the legs and the little boots), .mascot-spark (twinkle).
 * The pose's lean is on .mascot-pose, outside .mascot-body, so the CSS bob never fights it and costume anchors stay put.
 * The boots stand on y 206 of the 200 × 220 box (walk.js puts that point on the route's line).
 * The global is always `Mascot`, whatever the mascot is called, so the app code never changes with it. */
(function (root) {
  'use strict';

  const NAME = 'Llum';
  const C = {
    ink: '#14124a',
    moon: '#ffe58f',
    moonHi: '#fffbe3',
    moonShade: '#f5c457',
    moonRim: '#eaa83f',
    crater: '#f4c860',
    craterDeep: '#dc9f3e',
    glow: '#ffe27a',
    boot: '#f0562b',
    bootShade: '#c43c1d',
    bootHi: '#ff9068',
    collar: '#ffd75e',
    sole: '#fff1d6',
    soleShade: '#ecd2a8',
    lug: '#7a4b35',
    hand: '#fff6e2',
    spark: '#ffd75e',
    cheek: '#ff8fb0',
    mouth: '#5a1035',
    mouthTongue: '#ff7aa8',
    white: '#ffffff',
  };
  const POSES = ['idle', 'cheer', 'think', 'oops', 'sleepy', 'stretch', 'walk'];
  const SW = 4; // outline width
  const CX = 100, CY = 96; // the middle of the moon
  const GROUND = 206; // where the boots stand
  let uid = 0; // clip path and gradient ids must be unique when several moons share a page

  const f1 = (n) => +n.toFixed(1);
  const stroke = (w = SW) => `stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

  function star(cx, cy, r, cls = 'mascot-spark', fill = C.spark) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
      p.push(`${f1(cx + rr * Math.cos(a))},${f1(cy + rr * Math.sin(a))}`);
    }
    return `<polygon class="${cls}" points="${p.join(' ')}" fill="${fill}" ${stroke(2.5)}/>`;
  }
  // A limb: an ink line under a coloured one, so it reads as a soft noodle with an outline (edge: how much wider the ink line is).
  const limb = (d, w = 4.5, color = C.moon, edge = 4) => `<path d="${d}" fill="none" ${stroke(w + edge)}/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // ---------- the poses ----------
  // body: the moon's radii (a little squash and stretch); arms: [path from the shoulder, the mitten]; boots: [x, y, facing, tilt];
  // look: where the pupils go; glow: how bright her light is.
  const P = {
    idle: {
      body: [64, 61], glow: 1, look: [2, 1],
      arms: { l: ['M42,110 Q22,124 26,148', [26, 150]], r: ['M158,106 Q182,100 184,76', [184, 73]] },
      boots: [[80, GROUND, -1, 0], [120, GROUND, 1, 0]],
    },
    cheer: {
      body: [61, 65], glow: 1.15, look: [0, 0],
      arms: { l: ['M44,100 Q18,90 14,60', [14, 57]], r: ['M156,100 Q182,90 186,60', [186, 57]] },
      boots: [[78, GROUND - 4, -1, 14], [122, GROUND - 4, 1, -14]],
    },
    think: {
      body: [64, 61], glow: 0.9, look: [-4, -6],
      arms: { l: ['M42,112 Q22,118 32,140', [34, 142]], r: ['M156,118 Q170,146 136,146', [132, 145]] },
      boots: [[82, GROUND, -1, 0], [120, GROUND, 1, -10]],
    },
    oops: {
      body: [65, 60], glow: 0.95, look: [0, 0],
      arms: { l: ['M44,104 Q18,94 14,70', [13, 67]], r: ['M156,104 Q184,96 188,72', [189, 69]] },
      boots: [[76, GROUND, -1, -6], [124, GROUND, 1, 6]],
    },
    sleepy: {
      body: [67, 57], glow: 0.45, look: [1, 5],
      arms: { l: ['M40,118 Q30,140 36,160', [37, 163]], r: ['M160,118 Q170,140 164,160', [163, 163]] },
      boots: [[82, GROUND, -1, 0], [118, GROUND, 1, 0]],
    },
    stretch: {
      body: [60, 65], glow: 1.05, look: [0, 0],
      arms: { l: ['M52,70 Q44,38 64,12', [66, 9]], r: ['M148,70 Q156,38 136,12', [134, 9]] },
      boots: [[84, GROUND - 4, -1, -16], [116, GROUND - 4, 1, 16]],
    },
    walk: {
      body: [64, 61], glow: 1, look: [5, 0],
      arms: { l: ['M42,112 Q22,128 10,118', [8, 116]], r: ['M158,108 Q182,112 188,134', [188, 137]] },
      boots: [[70, GROUND - 6, 1, 22], [134, GROUND, 1, -10]],
    },
  };
  // The lean of the whole moon, outside .mascot-body (the bob animates that one).
  const LEAN = {
    idle: '',
    cheer: 'translate(0,-10)',
    think: 'rotate(-3 100 206)',
    oops: 'rotate(-6 60 206)',
    sleepy: '',
    stretch: '',
    walk: 'rotate(5 134 206)',
  };

  // ---------- the boots ----------
  // One little walking boot, drawn facing right around the bottom of its sole (0, 0), then placed: [x, y, facing (1 or -1), tilt].
  const BOOT_K = 1.12;
  function boot([x, y, d, tilt]) {
    const upper = 'M-12,-9 L-12,-25 Q-12,-28 -8.5,-28 L1.5,-28 Q5,-28 5,-24.5 L5,-19 Q16,-18 20.5,-11 L21,-9 Z';
    const sole = 'M-14,-10 H20 Q25,-10 25,-5 Q25,0 20,0 H-12 Q-16,0 -16,-5 Q-16,-10 -14,-10 Z';
    return `<g class="mascot-boot" transform="translate(${x},${y}) rotate(${tilt}) scale(${d * BOOT_K},${BOOT_K})">
      <rect x="-12" y="-3" width="7" height="5" rx="2" fill="${C.lug}" ${stroke(2)}/><rect x="0" y="-3" width="7" height="5" rx="2" fill="${C.lug}" ${stroke(2)}/><rect x="12" y="-3" width="7" height="5" rx="2" fill="${C.lug}" ${stroke(2)}/>
      <path d="${sole}" fill="${C.sole}" ${stroke(3.2)}/>
      <path d="M-12,-3.2 H20" stroke="${C.soleShade}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="${upper}" fill="${C.boot}" ${stroke(3.2)}/>
      <path d="M8,-10 Q14,-11 19,-10 L19.5,-12 Q14,-17 7,-17.5 Z" fill="${C.bootShade}" opacity="0.6"/>
      <path d="M-9,-25 L-9,-13" stroke="${C.bootHi}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M9,-16 Q14,-15.5 17,-12.5" fill="none" stroke="${C.white}" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
      <path d="M0,-23 L4,-20 M4,-23 L0,-20" stroke="${C.collar}" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="-13.5" y="-31" width="20" height="6" rx="3" fill="${C.collar}" ${stroke(2.8)}/>
    </g>`;
  }
  // The top of a boot's shaft, where the leg goes in, in the mascot's own units.
  function collar([x, y, d, tilt]) {
    const lx = -3.5 * d * BOOT_K, ly = -29 * BOOT_K, a = (tilt * Math.PI) / 180;
    return [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a)];
  }
  // The legs: thin and bendy, from under the moon into the boots, with a little knee. Their ink edge (and the arms') is 6 wider
  // than the colour, not 4, so they still read on the light theme when Llum is small on the route.
  function legs(p) {
    const [rx, ry] = p.body;
    const hips = [[CX - rx * 0.3, CY + ry * 0.8], [CX + rx * 0.3, CY + ry * 0.8]];
    return p.boots.map((b, i) => {
      const [hx, hy] = hips[i], [fx, fy] = collar(b), side = i ? 1 : -1;
      const kx = (hx + fx) / 2 + side * 9, ky = (hy + fy) / 2 - 2;
      return `<g class="mascot-leg mascot-leg-${i ? 'r' : 'l'}">${limb(`M${f1(hx)},${f1(hy)} Q${f1(kx)},${f1(ky)} ${f1(fx)},${f1(fy)}`, 5.2, C.moon, 6)}</g>`;
    }).join('') + p.boots.map(boot).join('');
  }

  // ---------- the arms ----------
  function arms(p) {
    const mitten = (h) => `<ellipse cx="${h[0]}" cy="${h[1]}" rx="8.5" ry="8" fill="${C.hand}" ${stroke(3.5)}/><path d="M${h[0] - 3.5},${h[1] - 3} Q${h[0] - 1},${h[1] - 5.5} ${h[0] + 2},${h[1] - 4.5}" fill="none" stroke="${C.white}" stroke-width="2" stroke-linecap="round"/>`;
    return `<g class="mascot-arm mascot-arm-l">${limb(p.arms.l[0], 4.5, C.moon, 6)}${mitten(p.arms.l[1])}</g>
      <g class="mascot-arm mascot-arm-r">${limb(p.arms.r[0], 4.5, C.moon, 6)}${mitten(p.arms.r[1])}</g>`;
  }

  // ---------- the moon ----------
  const CRATERS = [[96, 50, 11, 8.5], [132, 56, 6, 5], [157, 88, 7, 8], [146, 146, 8, 6.5], [50, 136, 5.5, 5], [84, 156, 4.5, 3.2], [64, 66, 4, 3.4]];
  function moon(p, id) {
    const [rx, ry] = p.body;
    const sx = rx / 64, sy = ry / 61; // the craters move with the squash
    const craters = CRATERS.map(([x, y, a, b]) => {
      const cx = f1(CX + (x - CX) * sx), cy = f1(CY + (y - CY) * sy);
      return `<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${b}" fill="${C.crater}"/>
        <path d="M${f1(cx - a * 0.75)},${f1(cy - b * 0.15)} A${a * 0.8},${b * 0.8} 0 0 1 ${f1(cx + a * 0.6)},${f1(cy - b * 0.55)}" fill="none" stroke="${C.craterDeep}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M${f1(cx - a * 0.4)},${f1(cy + b * 0.85)} A${a * 0.9},${b * 0.9} 0 0 0 ${f1(cx + a * 0.9)},${f1(cy + b * 0.1)}" fill="none" stroke="${C.moonHi}" stroke-width="1.8" stroke-linecap="round"/>`;
    }).join('');
    return `<clipPath id="${id}"><ellipse cx="${CX}" cy="${CY}" rx="${rx}" ry="${ry}"/></clipPath>
      <ellipse cx="${CX}" cy="${CY}" rx="${rx}" ry="${ry}" fill="${C.moonShade}"/>
      <g clip-path="url(#${id})">
        <ellipse cx="${CX + 4}" cy="${CY + 5}" rx="${rx}" ry="${ry}" fill="${C.moonRim}" opacity="0.55" transform="translate(6 6)"/>
        <ellipse cx="${CX - 7}" cy="${CY - 8}" rx="${rx}" ry="${ry}" fill="${C.moonShade}"/>
        <ellipse cx="${CX - 9}" cy="${CY - 11}" rx="${rx - 3}" ry="${ry - 3}" fill="${C.moon}"/>
        ${craters}
      </g>
      <ellipse cx="${CX}" cy="${CY}" rx="${rx}" ry="${ry}" fill="none" ${stroke(SW)}/>`;
  }
  // The top of the moon: a shine along the upper left. Seasonal hats join this group.
  function crown(p) {
    const [rx, ry] = p.body;
    const pt = (deg, k = 0.82) => { const a = (deg * Math.PI) / 180; return `${f1(CX + rx * k * Math.cos(a))},${f1(CY + ry * k * Math.sin(a))}`; };
    return `<g class="mascot-crown"><path d="M${pt(196)} A${f1(rx * 0.82)},${f1(ry * 0.82)} 0 0 1 ${pt(242)}" fill="none" stroke="${C.moonHi}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="${pt(254).split(',')[0]}" cy="${pt(254).split(',')[1]}" r="3" fill="${C.moonHi}"/></g>`;
  }
  // Her own light: a soft glow round the moon, dimmer when she is sleepy. The app may tone it down on a light background.
  function glow(p, id, r) {
    return `<radialGradient id="${id}"><stop offset="0.5" stop-color="${C.glow}" stop-opacity="${f1(0.55 * p.glow)}"/><stop offset="0.75" stop-color="${C.glow}" stop-opacity="${f1(0.2 * p.glow)}"/><stop offset="1" stop-color="${C.glow}" stop-opacity="0"/></radialGradient>
      <circle class="mascot-glow" cx="${CX}" cy="${CY}" r="${r}" fill="url(#${id})"/>`;
  }

  // ---------- the face ----------
  const EYE = { l: [78, 96], r: [122, 96], rx: 15.5, ry: 19 };
  function eyes(pose, look) {
    const [lx, ly] = EYE.l, [rx, ry] = EYE.r;
    const line = (d, w = 5) => `<path d="${d}" fill="none" ${stroke(w)}/>`;
    if (pose === 'cheer') return `<g class="mascot-eyes">${line(`M${lx - 11},${ly + 4} Q${lx},${ly - 14} ${lx + 11},${ly + 4} M${rx - 11},${ry + 4} Q${rx},${ry - 14} ${rx + 11},${ry + 4}`, 5.5)}</g>`;
    if (pose === 'stretch') {
      return `<g class="mascot-eyes">${line(`M${lx - 10},${ly - 8} L${lx + 7},${ly} L${lx - 10},${ly + 8} M${rx + 10},${ry - 8} L${rx - 7},${ry} L${rx + 10},${ry + 8}`, 5)}</g>`;
    }
    const wide = pose === 'oops' ? 2 : 0;
    const [dx, dy] = look;
    const pr = pose === 'oops' ? 6 : 9.5;
    let brows = '';
    if (pose === 'think') brows = line(`M${lx - 11},${ly - 24} L${lx + 9},${ly - 22} M${rx - 9},${ry - 26} Q${rx},${ry - 33} ${rx + 12},${ry - 26}`, 3.5);
    if (pose === 'oops') brows = line(`M${lx - 11},${ly - 26} Q${lx},${ly - 33} ${lx + 9},${ly - 28} M${rx - 9},${ry - 28} Q${rx},${ry - 33} ${rx + 11},${ry - 26}`, 3.5);
    if (pose === 'walk') brows = line(`M${lx - 10},${ly - 25} Q${lx},${ly - 29} ${lx + 9},${ly - 24} M${rx - 9},${ry - 24} Q${rx},${ry - 29} ${rx + 10},${ry - 25}`, 3.5);
    // Sleepy: heavy lids in the moon's colour over the top of each eye.
    const lid = (x, y) => `<path d="M${x - EYE.rx - 1.5},${y + 2} A${EYE.rx + 1.5},${EYE.ry + 1.5} 0 0 1 ${x + EYE.rx + 1.5},${y + 2} Z" fill="${C.moon}"/>
      <path d="M${x - EYE.rx},${y + 2} Q${x},${y + 7} ${x + EYE.rx},${y + 2}" fill="none" ${stroke(3.5)}/>
      <path d="M${x - EYE.rx + 2},${y + 6} l-3,3 M${x - 4},${y + 8.5} l-1,3.5 M${x + 4},${y + 8.5} l1,3.5" fill="none" ${stroke(2.2)}/>`;
    const one = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${EYE.rx + wide}" ry="${EYE.ry + wide}" fill="${C.white}" ${stroke(SW)}/>`;
    const pupil = (x, y) => `<circle cx="${x + 1}" cy="${y + 2}" r="${pr}" fill="${C.ink}"/><circle cx="${x + 4}" cy="${y - 2}" r="${pose === 'oops' ? 2 : 3.4}" fill="${C.white}"/><circle cx="${x - 2}" cy="${y + 6}" r="1.5" fill="${C.white}"/>`;
    // Lashes: two little flicks at the outer corner of each eye.
    const lashes = pose === 'sleepy' ? '' : line(`M${lx - EYE.rx - wide + 1},${ly - 8} l-6,-4 M${lx - EYE.rx - wide + 3},${ly - 13} l-4,-5 M${rx + EYE.rx + wide - 1},${ry - 8} l6,-4 M${rx + EYE.rx + wide - 3},${ry - 13} l4,-5`, 3);
    return `${brows}<g class="mascot-eyes">${lashes}${one(lx, ly)}${one(rx, ry)}
      <g class="mascot-pupils"><g transform="translate(${dx},${dy})">${pupil(lx, ly)}${pupil(rx, ry)}</g></g>
      ${pose === 'sleepy' ? lid(lx, ly) + lid(rx, ry) : ''}</g>`;
  }

  function mouth(pose) {
    const m = (s) => `<g class="mascot-mouth">${s}</g>`;
    const cx = 100, y = 128;
    if (pose === 'cheer' || pose === 'stretch') {
      const w = pose === 'cheer' ? 17 : 10, h = pose === 'cheer' ? 22 : 18;
      return m(`<path d="M${cx - w},${y - 2} Q${cx},${y + h + 6} ${cx + w},${y - 2} Q${cx},${y + 2} ${cx - w},${y - 2} Z" fill="${C.mouth}" ${stroke(3.5)}/>
        <path d="M${cx - w * 0.5},${y + h * 0.62} Q${cx},${y + h * 0.3} ${cx + w * 0.5},${y + h * 0.62} Q${cx},${y + h * 0.95} ${cx - w * 0.5},${y + h * 0.62} Z" fill="${C.mouthTongue}"/>`);
    }
    if (pose === 'oops') {
      return m(`<path d="M${cx - 12},${y + 2} Q${cx},${y - 4} ${cx + 12},${y + 2} L${cx + 11},${y + 11} Q${cx},${y + 7} ${cx - 11},${y + 11} Z" fill="${C.mouth}" ${stroke(3.5)}/>
        <path d="M${cx - 10},${y + 5.5} Q${cx},${y + 1.5} ${cx + 10},${y + 5.5}" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round"/>`);
    }
    if (pose === 'sleepy') return m(`<ellipse cx="${cx}" cy="${y + 6}" rx="5.5" ry="7" fill="${C.mouth}" ${stroke(3.5)}/>`);
    if (pose === 'think') return m(`<path d="M${cx - 9},${y + 6} Q${cx - 3},${y + 2} ${cx + 3},${y + 6} T${cx + 14},${y + 3}" fill="none" ${stroke(3.5)}/>`);
    if (pose === 'walk') {
      // A big grin with the tongue out at the side: effort and fun.
      return m(`<path d="M${cx - 15},${y - 2} Q${cx},${y + 19} ${cx + 15},${y - 2} Q${cx},${y + 4} ${cx - 15},${y - 2} Z" fill="${C.mouth}" ${stroke(3.5)}/>
        <path d="M${cx + 2},${y + 7} Q${cx + 4},${y + 20} ${cx + 11},${y + 18} Q${cx + 15},${y + 13} ${cx + 11},${y + 4} Z" fill="${C.mouthTongue}" ${stroke(3)}/>`);
    }
    return m(`<path d="M${cx - 16},${y - 3} Q${cx},${y + 18} ${cx + 16},${y - 3} Q${cx},${y + 3} ${cx - 16},${y - 3} Z" fill="${C.mouth}" ${stroke(3.5)}/>
      <path d="M${cx - 6},${y + 7} Q${cx},${y + 3} ${cx + 6},${y + 7} Q${cx},${y + 12} ${cx - 6},${y + 7} Z" fill="${C.mouthTongue}"/>`);
  }

  function face(pose, p) {
    const cheek = pose === 'sleepy' ? 0.6 : 0.9;
    return `<ellipse cx="57" cy="121" rx="8.5" ry="5.5" fill="${C.cheek}" opacity="${cheek}"/>
      <ellipse cx="143" cy="121" rx="8.5" ry="5.5" fill="${C.cheek}" opacity="${cheek}"/>
      ${eyes(pose, p.look)}${mouth(pose)}`;
  }

  // ---------- the marks round her ----------
  function extras(pose) {
    const puff = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.sole}" ${stroke(2.5)}/>`;
    // Marks drawn in a light colour inside an ink line, so they show on the night blue and on the dawn background.
    const mark = (d, w = 3) => `<path d="${d}" fill="none" ${stroke(w + 3.5)}/><path d="${d}" fill="none" stroke="${C.moonHi}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    let s = '';
    if (pose === 'idle') s = star(172, 32, 6);
    if (pose === 'cheer') s = star(36, 22, 10) + star(168, 20, 8) + star(186, 108, 6) + star(14, 104, 5);
    if (pose === 'think') s = `<g class="mascot-dots" fill="${C.moonHi}" ${stroke(2.5)}><circle cx="44" cy="34" r="3.5"/><circle cx="32" cy="21" r="5"/><circle cx="16" cy="6" r="7"/></g>`;
    if (pose === 'oops') {
      s = `<path class="mascot-drop" d="M164,22 Q174,36 169,43 Q162,47 159,39 Q158,32 164,22 Z" fill="#9fe6ff" ${stroke(2.5)}/>
        ${mark('M30,30 L24,18 M44,22 L42,9 M18,44 L6,38')}`;
    }
    if (pose === 'sleepy') {
      const z = (x, y, k) => mark(`M${x},${y} h${k} l-${k},${k} h${k}`, k / 4.5);
      s = `<g class="mascot-zzz">${z(160, 30, 11)}${z(172, 6, 15)}${z(150, 4, 8)}</g>`;
    }
    if (pose === 'stretch') s = mark('M40,24 L30,18 M36,42 L24,42 M160,24 L170,18 M164,42 L176,42') + star(176, 70, 6);
    if (pose === 'walk') s = mark('M22,140 H6 M28,158 H10 M34,176 H16');
    // Dust puffs by the boots while she moves (.mascot-puffs); still poses keep the group empty.
    const dust = pose === 'walk' ? puff(50, 200, 5.5) + puff(38, 192, 4) + puff(58, 208, 3)
      : pose === 'cheer' ? puff(62, 212, 4.5) + puff(138, 212, 4) + puff(100, 214, 3)
        : pose === 'stretch' ? puff(60, 206, 3) + puff(140, 206, 3) : '';
    return `${s}<g class="mascot-puffs">${dust}</g>`;
  }

  // The whole moon. full is off for the head (icons, toasts): no limbs and no marks.
  function draw(pose, full) {
    const p = P[pose], id = `mclip${uid}`, gid = `mglow${uid++}`;
    const shadow = pose === 'cheer' ? 34 : pose === 'walk' ? 46 : 42;
    const back = full ? arms(p) : '';
    return `${full ? `<ellipse class="mascot-shadow" cx="100" cy="208" rx="${shadow}" ry="5.5" fill="${C.ink}" opacity="0.18"/>` : ''}
    <g class="mascot-pose"${LEAN[pose] ? ` transform="${LEAN[pose]}"` : ''}>
    <g class="mascot-body">
      ${glow(p, gid, full ? 92 : 74)}
      ${full ? legs(p) : ''}
      ${back}
      ${moon(p, id)}
      ${crown(p)}
      ${face(pose, p)}
    </g>
    ${full ? extras(pose) : '<g class="mascot-puffs"></g>'}
    </g>`;
  }

  const check = (pose) => (POSES.includes(pose) ? pose : 'idle');
  const size = (s, ratio) => (s ? ` width="${s}" height="${Math.round(s * ratio)}"` : '');

  const Mascot = {
    NAME,
    POSES,
    COLORS: C,
    /** The whole mascot, 200 × 220, standing on y 206. opts: { size }. */
    svg(pose = 'idle', opts = {}) {
      pose = check(pose);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220"${size(opts.size, 1.1)} class="mascot-svg pose-${pose}" role="img" aria-label="${NAME}">${draw(pose, true)}</svg>`;
    },
    /** The moon's face without limbs, on a square viewBox (favicon, app icons, toasts). Same opts. */
    head(pose = 'idle', opts = {}) {
      pose = check(pose);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CX - 74} ${CY - 74} 148 148"${size(opts.size, 1)} class="mascot-svg mascot-head pose-${pose}" role="img" aria-label="${NAME}">${draw(pose, false)}</svg>`;
    },
  };

  if (typeof module === 'object' && module.exports) module.exports = Mascot;
  else root.Mascot = Mascot;
})(typeof self !== 'undefined' ? self : this);
