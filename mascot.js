/* Petja: the mascot of Camí a Lluc, a chubby walking boot with a big face, drawn as inline SVG.
 * Browser: <script src="mascot.js"></script> then Mascot.svg('cheer', { gear: ['laces', 'cap'] }).
 * Node:    const Mascot = require('./mascot.js')   (scripts/make-icons.mjs, scripts/og.mjs).
 * No external assets and no text. The boot faces right (the way it walks). The app animates the parts by class:
 *   .mascot-body (bob), .mascot-eyes (blink), .mascot-pupils (look), .mascot-mouth (talk),
 *   .mascot-cork (the boot's top: collar, tongue, cap and lamp; seasonal hats go in here),
 *   .mascot-bubbles (dust puffs: empty in the still poses), .mascot-arm (the lace arms: wave), .mascot-spark (twinkle),
 *   .mascot-gear and .mascot-gear-<id> on every gear piece; .mascot-cap and .mascot-lamp are hidden under a seasonal hat.
 * The pose's lean is on .mascot-pose, outside .mascot-body, so the CSS bob never fights it and costume anchors stay put.
 * The global is always `Mascot`, whatever the mascot is called, so the app code never changes with it. */
(function (root) {
  'use strict';

  const NAME = 'Petja';
  const C = {
    ink: '#14124a',
    boot: '#f0562b',
    bootShade: '#c43c1d',
    bootHi: '#ff9068',
    tongue: '#ffa04d',
    tongueShade: '#e9782e',
    inside: '#4a1712',
    sole: '#fff1d6',
    soleShade: '#ecd2a8',
    lug: '#7a4b35',
    lace: '#ffd75e',
    hand: '#fff6e2',
    spark: '#ffd75e',
    cheek: '#ff8fb0',
    mouth: '#5a1035',
    mouthTongue: '#ff7aa8',
    white: '#ffffff',
    // gear
    neon: '#ff4fa3', neon2: '#6fe3c1', neon3: '#ffe14d',
    sock: '#ffffff', sockStripe: '#3f7cff', sockStripe2: '#ff4f79',
    cap: '#6fe3c1', capShade: '#3fbf9c',
    lamp: '#2a2f5c', glow: '#fff3a8',
    pack: '#4f8dff', packShade: '#2f63d6', packFlap: '#ffd75e',
    scarf: '#a77bff', scarfStripe: '#ffffff',
    bottle: '#6fe3c1', bottleCap: '#3f7cff',
    flag: '#ffd75e', flag2: '#ff9a4d', pole: '#c9a27a',
    medal: '#ffcf3a', medalDark: '#e0a400', ribbon: '#ff4f79', ribbon2: '#3f7cff',
  };
  const POSES = ['idle', 'cheer', 'think', 'oops', 'sleepy', 'stretch', 'walk'];
  const GEAR = ['laces', 'socks', 'lamp', 'cap', 'pack', 'scarf', 'bottle', 'star', 'flag', 'medal'];
  const SW = 4; // outline width
  const COLLAR = 6; // the collar's tilt: higher at the heel, lower at the laces
  let uid = 0; // clip path ids must be unique when several boots share a page

  // ---------- the boot ----------
  // The upper: the back of the shaft on the left, the round toe on the right, the lacing on the front slope.
  const BODY = 'M49,55 C44,86 42,116 40,146 C39,162 36,172 40,180 L184,180 C202,180 204,136 178,130 C166,127 156,120 151,108 C146,94 140,80 136,65 Z';
  // The lacing: eyelets on the shaft side (P) and on the front edge (Q).
  const P = [[122, 68], [124, 84], [129, 100], [137, 114]];
  const Q = [[134, 64], [138, 80], [144, 96], [151, 109]];
  const SOLE = 'M34,175 H186 C204,175 206,204 186,204 H40 C26,204 24,175 34,175 Z';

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

  // A lace: an ink line under a coloured one. Neon laces are pink with mint and yellow dashes.
  function lace(d, neon, w = 4.5) {
    let s = `<path d="${d}" fill="none" ${stroke(w + 3.5)}/><path d="${d}" fill="none" stroke="${neon ? C.neon : C.lace}" stroke-width="${w}" stroke-linecap="round"/>`;
    if (neon) {
      s += `<path d="${d}" fill="none" stroke="${C.neon2}" stroke-width="${w}" stroke-dasharray="5 10" stroke-linecap="butt"/>`;
      s += `<path d="${d}" fill="none" stroke="${C.neon3}" stroke-width="${w}" stroke-dasharray="5 10" stroke-dashoffset="5" stroke-linecap="butt"/>`;
    }
    return s;
  }

  // ---------- the pose ----------
  // Shoulders: the left arm leaves the back of the shaft, the right one is the lace that comes out of the bow.
  const ARMS = {
    idle: { l: ['M46,122 Q20,126 18,150', [18, 152]], r: ['M136,68 Q176,72 168,110', [167, 112]] },
    cheer: { l: ['M44,116 Q16,100 18,70', [18, 68]], r: ['M136,66 Q164,52 168,28', [168, 26]] },
    think: { l: ['M44,124 Q14,126 30,150', [31, 152]], r: ['M136,70 Q170,112 116,148', [113, 149]] },
    oops: { l: ['M44,118 Q16,106 10,82', [10, 80]], r: ['M136,66 Q172,58 184,40', [185, 38]] },
    sleepy: { l: ['M44,126 Q30,150 32,174', [32, 176]], r: ['M136,72 Q160,100 160,124', [160, 127]] },
    stretch: { l: ['M44,114 Q32,62 74,20', [76, 18]], r: ['M136,64 Q132,34 100,16', [97, 15]] },
    walk: { l: ['M44,122 Q22,132 8,116', [7, 114]], r: ['M136,70 Q172,80 182,106', [183, 108]] },
  };
  // The lean of the whole boot, outside .mascot-body (the bob animates that one).
  const LEAN = {
    idle: '',
    cheer: 'translate(0,-10)',
    think: 'rotate(-3 100 204)',
    oops: 'rotate(-7 40 204)',
    sleepy: 'translate(100 204) scale(1.05 0.94) translate(-100 -204)',
    stretch: 'translate(100 204) scale(0.95 1.06) translate(-100 -204)',
    walk: 'rotate(9 184 204)',
  };
  const LOOK = { idle: [2, 1], think: [-4, -6], oops: [0, 0], sleepy: [1, 5], walk: [5, 0] };

  function arms(pose, g) {
    const a = ARMS[pose], neon = g.has('laces');
    const mitten = (h) => `<circle cx="${h[0]}" cy="${h[1]}" r="8.5" fill="${C.hand}" ${stroke(3.5)}/>`;
    // The bottle is held in the left hand, upright, behind the mitten.
    const [bx, by] = a.l[1][1] > 120 ? a.l[1] : [30, 172];
    const bottle = g.has('bottle') ? `<g class="mascot-gear mascot-gear-bottle">
        <rect x="${bx - 7}" y="${by - 26}" width="14" height="30" rx="5" fill="${C.bottle}" ${stroke(3)}/>
        <rect x="${bx - 4}" y="${by - 33}" width="8" height="8" rx="2" fill="${C.bottleCap}" ${stroke(3)}/>
        <path d="M${bx - 3},${by - 20} V${by - 8}" stroke="${C.white}" stroke-width="2.5" stroke-linecap="round"/></g>` : '';
    return `${bottle}<g class="mascot-arm mascot-arm-l">${lace(a.l[0], neon)}${mitten(a.l[1])}</g>
      <g class="mascot-arm mascot-arm-r">${lace(a.r[0], neon)}${mitten(a.r[1])}</g>`;
  }

  // ---------- the face ----------
  const EYE = { l: [70, 102], r: [106, 102], rx: 15, ry: 18 };
  function eyes(pose) {
    const [lx, ly] = EYE.l, [rx, ry] = EYE.r;
    const line = (d, w = 5) => `<path d="${d}" fill="none" ${stroke(w)}/>`;
    if (pose === 'cheer') return `<g class="mascot-eyes">${line(`M${lx - 12},${ly + 4} Q${lx},${ly - 16} ${lx + 12},${ly + 4} M${rx - 12},${ry + 4} Q${rx},${ry - 16} ${rx + 12},${ry + 4}`, 5.5)}</g>`;
    if (pose === 'stretch') {
      return `<g class="mascot-eyes">${line(`M${lx - 11},${ly - 8} L${lx + 7},${ly} L${lx - 11},${ly + 8} M${rx + 11},${ry - 8} L${rx - 7},${ry} L${rx + 11},${ry + 8}`, 5)}</g>
        ${line(`M${lx - 14},${ly - 20} Q${lx},${ly - 26} ${lx + 12},${ly - 18} M${rx - 12},${ry - 18} Q${rx},${ry - 26} ${rx + 14},${ry - 20}`, 3.5)}`;
    }
    const wide = pose === 'oops' ? 2 : 0;
    const [dx, dy] = LOOK[pose] || [0, 0];
    const pr = pose === 'oops' ? 5.5 : 8.5;
    let brows = '';
    if (pose === 'think') brows = line(`M${lx - 12},${ly - 24} L${lx + 10},${ly - 22} M${rx - 10},${ry - 26} Q${rx},${ry - 34} ${rx + 13},${ry - 26}`, 3.5);
    if (pose === 'oops') brows = line(`M${lx - 12},${ly - 26} Q${lx},${ly - 34} ${lx + 10},${ly - 28} M${rx - 10},${ry - 28} Q${rx},${ry - 34} ${rx + 12},${ry - 26}`, 3.5);
    if (pose === 'walk') brows = line(`M${lx - 12},${ly - 25} L${lx + 10},${ly - 20} M${rx - 10},${ry - 20} L${rx + 12},${ry - 25}`, 3.5);
    // Sleepy: heavy lids in the boot's colour over the top of each eye.
    const lid = (x, y) => `<path d="M${x - EYE.rx - 1},${y + 1} A${EYE.rx + 1},${EYE.ry + 1} 0 0 1 ${x + EYE.rx + 1},${y + 1} Z" fill="${C.boot}"/>
      <path d="M${x - EYE.rx},${y + 1} Q${x},${y + 6} ${x + EYE.rx},${y + 1}" fill="none" ${stroke(3.5)}/>`;
    const one = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${EYE.rx + wide}" ry="${EYE.ry + wide}" fill="${C.white}" ${stroke(SW)}/>`;
    const pupil = (x, y) => `<circle cx="${x + 1}" cy="${y + 2}" r="${pr}" fill="${C.ink}"/><circle cx="${x + 4}" cy="${y - 2}" r="${pose === 'oops' ? 2 : 3.2}" fill="${C.white}"/><circle cx="${x - 2}" cy="${y + 6}" r="1.4" fill="${C.white}"/>`;
    return `${brows}<g class="mascot-eyes">${one(lx, ly)}${one(rx, ry)}
      <g class="mascot-pupils"><g transform="translate(${dx},${dy})">${pupil(lx, ly)}${pupil(rx, ry)}</g></g>
      ${pose === 'sleepy' ? lid(lx, ly) + lid(rx, ry) : ''}</g>`;
  }

  function mouth(pose) {
    const m = (s) => `<g class="mascot-mouth">${s}</g>`;
    const cx = 88, y = 131;
    if (pose === 'cheer' || pose === 'stretch') {
      const w = pose === 'cheer' ? 18 : 10, h = pose === 'cheer' ? 24 : 20;
      return m(`<path d="M${cx - w},${y - 2} Q${cx},${y + h + 6} ${cx + w},${y - 2} Q${cx},${y + 2} ${cx - w},${y - 2} Z" fill="${C.mouth}" ${stroke(3.5)}/>
        <path d="M${cx - w * 0.5},${y + h * 0.62} Q${cx},${y + h * 0.3} ${cx + w * 0.5},${y + h * 0.62} Q${cx},${y + h * 0.95} ${cx - w * 0.5},${y + h * 0.62} Z" fill="${C.mouthTongue}"/>`);
    }
    if (pose === 'oops') {
      return m(`<path d="M${cx - 13},${y + 2} Q${cx},${y - 4} ${cx + 13},${y + 2} L${cx + 12},${y + 12} Q${cx},${y + 8} ${cx - 12},${y + 12} Z" fill="${C.mouth}" ${stroke(3.5)}/>
        <path d="M${cx - 11},${y + 6} Q${cx},${y + 2} ${cx + 11},${y + 6}" fill="none" stroke="${C.white}" stroke-width="3" stroke-linecap="round"/>`);
    }
    if (pose === 'sleepy') return m(`<ellipse cx="${cx}" cy="${y + 6}" rx="6" ry="7.5" fill="${C.mouth}" ${stroke(3.5)}/>`);
    if (pose === 'think') return m(`<path d="M${cx - 8},${y + 6} Q${cx - 2},${y + 2} ${cx + 4},${y + 6} T${cx + 16},${y + 4}" fill="none" ${stroke(3.5)}/>`);
    if (pose === 'walk') {
      // A big grin with the tongue out at the side: effort and fun.
      return m(`<path d="M${cx - 16},${y - 2} Q${cx},${y + 20} ${cx + 16},${y - 2} Q${cx},${y + 4} ${cx - 16},${y - 2} Z" fill="${C.mouth}" ${stroke(3.5)}/>
        <path d="M${cx + 2},${y + 8} Q${cx + 4},${y + 22} ${cx + 12},${y + 20} Q${cx + 16},${y + 14} ${cx + 12},${y + 4} Z" fill="${C.mouthTongue}" ${stroke(3)}/>`);
    }
    return m(`<path d="M${cx - 18},${y - 3} Q${cx},${y + 20} ${cx + 18},${y - 3} Q${cx},${y + 3} ${cx - 18},${y - 3} Z" fill="${C.mouth}" ${stroke(3.5)}/>
      <path d="M${cx - 6},${y + 8} Q${cx},${y + 4} ${cx + 6},${y + 8} Q${cx},${y + 13} ${cx - 6},${y + 8} Z" fill="${C.mouthTongue}"/>`);
  }

  // ---------- the parts ----------
  function sole() {
    let lugs = '';
    for (let x = 44; x < 184; x += 19) lugs += `<rect x="${x}" y="199" width="12" height="9" rx="3" fill="${C.lug}" ${stroke(2.5)}/>`;
    return `${lugs}<path d="${SOLE}" fill="${C.sole}" ${stroke(SW)}/>
      <path d="M38,197 H188" stroke="${C.soleShade}" stroke-width="6" stroke-linecap="round"/>
      <path d="M42,184 H184" fill="none" stroke="${C.lug}" stroke-width="2" stroke-dasharray="4 5" stroke-linecap="round" opacity="0.7"/>`;
  }

  function upper(id, g) {
    const neon = g.has('laces');
    // The throat under the laces is the tongue, coming down from the quiff.
    const throat = `M${P.map((p) => p.join(',')).join(' L')} L${[...Q].reverse().map((p) => p.join(',')).join(' L')} Z`;
    let crosses = '';
    for (let i = 0; i < 3; i++) {
      crosses += lace(`M${P[i][0]},${P[i][1]} L${Q[i + 1][0]},${Q[i + 1][1]}`, neon, 3.5);
      crosses += lace(`M${Q[i][0]},${Q[i][1]} L${P[i + 1][0]},${P[i + 1][1]}`, neon, 3.5);
    }
    const eyelets = [...P, ...Q].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${C.sole}" ${stroke(2)}/>`).join('');
    return `<clipPath id="${id}"><path d="${BODY}"/></clipPath>
      <path d="${BODY}" fill="${C.boot}"/>
      <g clip-path="url(#${id})">
        <path d="M30,40 C44,96 42,150 52,190 L20,190 Z" fill="${C.bootShade}" opacity="0.55"/>
        <path d="M30,146 C56,142 74,156 78,190 L20,190 Z" fill="${C.bootShade}"/>
        <path d="M144,190 C144,158 156,138 184,130 L210,130 L210,190 Z" fill="${C.bootShade}"/>
        <path d="M150,190 C150,164 160,146 186,138" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-dasharray="4 5" opacity="0.5"/>
        <path d="M74,190 C70,166 58,152 34,150" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-dasharray="4 5" opacity="0.5"/>
      </g>
      <path d="${throat}" fill="${C.tongue}" ${stroke(3)}/>
      <path d="${BODY}" fill="none" ${stroke(SW)}/>
      <path d="M52,84 C48,100 47,112 48,124" fill="none" stroke="${C.bootHi}" stroke-width="6" stroke-linecap="round"/>
      <path d="M178,140 Q190,144 193,156" fill="none" stroke="${C.white}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="194" cy="165" r="2.4" fill="${C.white}"/>
      ${eyelets}${crosses}
      <g class="mascot-bow">${lace('M129,64 C118,52 112,64 128,66 C140,50 146,62 130,67', neon, 3.5)}
        <circle cx="129" cy="66" r="3.4" fill="${neon ? C.neon : C.lace}" ${stroke(2.5)}/></g>`;
  }

  // The top of the boot: the collar, a sock, the tongue that sticks up like a quiff, the cap, the lamp.
  function top(pose, g) {
    const tip = pose === 'cheer' || pose === 'oops' ? -6 : pose === 'sleepy' ? 8 : 0;
    const tongue = `<g transform="rotate(${tip} 120 62)">
        <path d="M102,66 C96,42 106,18 132,15 C150,13 160,30 149,39 C142,44 136,37 132,43 C128,49 130,58 132,66 Z" fill="${C.tongue}" ${stroke(SW)}/>
        <path d="M110,60 C106,44 112,30 126,25" fill="none" stroke="${C.tongueShade}" stroke-width="3" stroke-dasharray="3 4" stroke-linecap="round"/>
      </g>`;
    const sock = g.has('socks') ? `<g class="mascot-gear mascot-gear-socks">
        <path d="M54,60 C54,50 58,44 66,44 H112 C118,44 120,50 120,60 Z" fill="${C.sock}" ${stroke(3.5)}/>
        <path d="M55,52 H120" stroke="${C.sockStripe}" stroke-width="4"/><path d="M56,58 H120" stroke="${C.sockStripe2}" stroke-width="3"/>
        <path d="M54,60 C54,50 58,44 66,44 H112 C118,44 120,50 120,60" fill="none" ${stroke(3.5)}/></g>` : '';
    const capY = g.has('socks') ? -10 : 0;
    const cap = g.has('cap') ? `<g class="mascot-gear mascot-gear-cap mascot-cap" transform="translate(0,${capY})">
        <path d="M58,58 C30,58 22,64 30,68 C40,70 52,66 62,62 Z" fill="${C.capShade}" ${stroke(3.5)}/>
        <path d="M56,60 C54,36 70,24 90,24 C110,24 124,36 122,60 Z" fill="${C.cap}" ${stroke(SW)}/>
        <path d="M89,25 C82,34 80,48 82,60" fill="none" stroke="${C.capShade}" stroke-width="3"/>
        <circle cx="90" cy="24" r="4" fill="${C.lace}" ${stroke(2.5)}/>
        <path d="M66,40 C68,34 72,30 78,28" fill="none" stroke="${C.white}" stroke-width="4" stroke-linecap="round" opacity="0.8"/></g>` : '';
    // The lamp: on the front of the cap, or on a strap round the collar.
    let lamp = '';
    if (g.has('lamp')) {
      const [lx, ly] = g.has('cap') ? [96, 48 + capY] : [84, 62];
      const strap = g.has('cap') ? '' : `<path d="M48,62 Q92,72 136,60" fill="none" ${stroke(7)}/><path d="M48,62 Q92,72 136,60" fill="none" stroke="${C.lamp}" stroke-width="3.5"/>`;
      const k = g.has('cap') ? 1 : 1.3;
      lamp = `<g class="mascot-gear mascot-gear-lamp mascot-lamp">${strap}<g transform="translate(${lx} ${ly}) scale(${k}) translate(${-lx} ${-ly})">
        <g class="mascot-glow"><path d="M${lx + 4},${ly - 3} L${lx + 30},${ly - 14} Q${lx + 36},${ly} ${lx + 30},${ly + 12} L${lx + 4},${ly + 3} Z" fill="${C.glow}" opacity="0.35"/>
        <path d="M${lx + 14},${ly - 10} L${lx + 22},${ly - 16} M${lx + 16},${ly} H${lx + 26} M${lx + 14},${ly + 10} L${lx + 22},${ly + 15}" stroke="${C.glow}" stroke-width="3" stroke-linecap="round"/></g>
        <rect x="${lx - 9}" y="${ly - 8}" width="18" height="15" rx="5" fill="${C.lamp}" ${stroke(3)}/>
        <circle cx="${lx + 1}" cy="${ly - 0.5}" r="5" fill="${C.glow}" ${stroke(2.5)}/>
        <circle cx="${lx - 0.5}" cy="${ly - 2}" r="1.6" fill="${C.white}"/></g></g>`;
    }
    return `<g class="mascot-cork"><g class="mascot-collar" transform="rotate(${COLLAR} 92 60)">
      <ellipse cx="92" cy="60" rx="44" ry="9" fill="${C.inside}" ${stroke(SW)}/>
      ${sock}
      <path d="M48,61 C60,72 124,72 136,61" fill="none" ${stroke(13)}/>
      <path d="M48,61 C60,72 124,72 136,61" fill="none" stroke="${C.tongue}" stroke-width="6.5" stroke-linecap="round"/>
      </g>${tongue}<g transform="rotate(${COLLAR} 92 60)">${cap}${lamp}</g></g>`;
  }

  // Gear that lives behind the boot: the backpack and the flag in it.
  function behind(g) {
    let s = '';
    if (g.has('flag')) {
      s += `<g class="mascot-gear mascot-gear-flag"><path d="M24,112 L20,22" ${stroke(7)}/><path d="M24,112 L20,22" stroke="${C.pole}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M20,24 C10,22 6,30 -2,30 C4,36 4,42 -2,48 C8,48 12,42 22,44 Z" fill="${C.flag2}" ${stroke(3)}/>
        <path d="M20,30 C14,30 10,34 6,36 C10,38 14,40 21,39 Z" fill="${C.flag}"/>
        <circle cx="20" cy="21" r="3.5" fill="${C.lace}" ${stroke(2.5)}/></g>`;
    }
    if (g.has('pack')) {
      s += `<g class="mascot-gear mascot-gear-pack">
        <path d="M46,86 C30,84 18,92 18,108 L20,138 C20,146 26,150 34,150 L48,150 Z" fill="${C.pack}" ${stroke(SW)}/>
        <path d="M44,90 C32,90 22,96 22,106 C30,110 40,110 46,106 Z" fill="${C.packFlap}" ${stroke(3)}/>
        <rect x="24" y="120" width="16" height="16" rx="4" fill="${C.packShade}" ${stroke(2.5)}/></g>`;
    }
    return s;
  }

  // Gear worn on the front: the star badge on the toe, the scarf under the mouth, the medal.
  function front(pose, g) {
    let s = '';
    if (g.has('star')) s += `<g class="mascot-gear mascot-gear-star">${star(182, 160, 10, 'mascot-badge', C.lace)}</g>`;
    if (g.has('pack')) s += `<path class="mascot-gear mascot-gear-pack" d="M46,90 C50,110 50,132 46,150" fill="none" stroke="${C.packShade}" stroke-width="5" stroke-linecap="round"/>`;
    if (g.has('scarf')) {
      const flap = pose === 'walk' || pose === 'oops' ? 'M46,160 C30,154 18,158 6,150 C10,160 12,164 8,172 C22,170 32,170 46,168 Z' : 'M50,160 C40,164 36,176 38,190 C44,186 50,188 56,190 C54,178 56,170 60,164 Z';
      s += `<g class="mascot-gear mascot-gear-scarf">
        <path d="${flap}" fill="${C.scarf}" ${stroke(3.5)}/>
        <path d="M40,154 C70,162 112,162 144,146 L150,160 C114,176 70,176 40,168 Z" fill="${C.scarf}" ${stroke(3.5)}/>
        <path d="M62,162 L60,172 M84,164 L84,174 M106,163 L108,172" stroke="${C.scarfStripe}" stroke-width="4" stroke-linecap="round"/>
        <path d="M136,158 C134,170 132,180 128,190 L142,192 C144,180 146,170 146,160 Z" fill="${C.scarf}" ${stroke(3)}/>
        <path d="M144,158 C150,168 156,176 164,184 L172,174 C164,168 156,162 150,154 Z" fill="${C.scarf}" ${stroke(3)}/>
        <path d="M131,184 L143,186 M160,180 L168,172" stroke="${C.scarfStripe}" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="143" cy="154" rx="9" ry="8" fill="${C.scarf}" ${stroke(3)}/></g>`;
    }
    if (g.has('medal')) {
      const my = g.has('scarf') ? 180 : 168, mx = 100;
      s += `<g class="mascot-gear mascot-gear-medal">
        <path d="M${mx - 15},${my - 26} L${mx - 5},${my - 4} L${mx + 3},${my - 8} L${mx - 5},${my - 28} Z" fill="${C.ribbon}" ${stroke(2.5)}/>
        <path d="M${mx + 5},${my - 28} L${mx - 3},${my - 6} L${mx + 5},${my - 2} L${mx + 13},${my - 24} Z" fill="${C.ribbon2}" ${stroke(2.5)}/>
        <circle cx="${mx}" cy="${my}" r="10" fill="${C.medal}" ${stroke(3)}/>
        ${star(mx, my, 5.5, 'mascot-medal-star', C.medalDark).replace(`stroke-width="2.5"`, 'stroke-width="1.5"')}</g>`;
    }
    return s;
  }

  function extras(pose) {
    const puff = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.sole}" ${stroke(2.5)}/>`;
    // Marks drawn in a light colour inside an ink line, so they show on the night blue and on the dawn background.
    const mark = (d, w = 3) => `<path d="${d}" fill="none" ${stroke(w + 3.5)}/><path d="${d}" fill="none" stroke="${C.sole}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    let s = '';
    if (pose === 'cheer') s = star(28, 40, 11) + star(186, 70, 9) + star(178, 196, 7);
    if (pose === 'think') s = `<g class="mascot-dots" fill="${C.sole}" ${stroke(2.5)}><circle cx="40" cy="44" r="3.5"/><circle cx="30" cy="30" r="5"/><circle cx="16" cy="13" r="7"/></g>`;
    if (pose === 'oops') {
      s = `<path class="mascot-drop" d="M42,22 Q52,36 47,43 Q40,47 37,39 Q36,32 42,22 Z" fill="#9fe6ff" ${stroke(2.5)}/>
        ${mark('M150,16 L156,4 M164,22 L176,14 M168,36 L182,36')}`;
    }
    if (pose === 'sleepy') {
      const z = (x, y, k) => mark(`M${x},${y} h${k} l-${k},${k} h${k}`, k / 4.5);
      s = `<g class="mascot-zzz">${z(164, 48, 11)}${z(176, 22, 15)}${z(156, 16, 8)}</g>`;
    }
    if (pose === 'stretch') s = mark('M30,34 L20,28 M26,52 L14,52 M150,24 L162,16 M156,42 L168,40') + star(176, 64, 7);
    if (pose === 'walk') s = mark('M18,150 H4 M24,166 H8 M30,182 H14');
    // Dust puffs under the heel while it moves (.mascot-bubbles); still poses keep the group empty.
    const dust = pose === 'walk' ? puff(40, 196, 6) + puff(26, 190, 4.5) + puff(52, 204, 3.5)
      : pose === 'cheer' ? puff(60, 212, 4.5) + puff(140, 212, 4) + puff(100, 214, 3)
        : pose === 'stretch' ? puff(36, 204, 3.5) + puff(170, 204, 3.5) : '';
    return `${s}<g class="mascot-bubbles">${dust}</g>`;
  }

  // The whole boot. withArms is off for the head (icons, toasts).
  function boot(pose, g, withArms) {
    const id = `mclip${uid++}`;
    const shadow = pose === 'cheer' ? 40 : 58;
    return `<ellipse class="mascot-shadow" cx="108" cy="208" rx="${shadow}" ry="6" fill="${C.ink}" opacity="0.18"/>
    <g class="mascot-pose" transform="${LEAN[pose]}">
    <g class="mascot-body">
      ${behind(g)}
      ${sole()}
      ${upper(id, g)}
      ${top(pose, g)}
      <ellipse cx="50" cy="128" rx="8" ry="5.5" fill="${C.cheek}" opacity="0.9"/>
      <ellipse cx="124" cy="126" rx="7" ry="5" fill="${C.cheek}" opacity="0.9"/>
      ${eyes(pose)}
      ${mouth(pose)}
      ${front(pose, g)}
      ${withArms ? arms(pose, g) : ''}
    </g>
    ${withArms ? extras(pose) : '<g class="mascot-bubbles"></g>'}
    </g>`;
  }

  const check = (pose) => (POSES.includes(pose) ? pose : 'idle');
  const gearOf = (opts) => new Set((Array.isArray(opts && opts.gear) ? opts.gear : []).filter((x) => GEAR.includes(x)));
  const size = (s, ratio) => (s ? ` width="${s}" height="${Math.round(s * ratio)}"` : '');

  const Mascot = {
    NAME,
    POSES,
    GEAR,
    COLORS: C,
    /** The whole mascot, 200 × 220. opts: { size, gear: [ids from GEAR] }. */
    svg(pose = 'idle', opts = {}) {
      pose = check(pose);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220"${size(opts.size, 1.1)} class="mascot-svg pose-${pose}" role="img" aria-label="${NAME}">${boot(pose, gearOf(opts), true)}</svg>`;
    },
    /** The boot without arms, on a square viewBox (favicon, app icons, toasts). Same opts. */
    head(pose = 'idle', opts = {}) {
      pose = check(pose);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="22 14 190 190"${size(opts.size, 1)} class="mascot-svg mascot-head pose-${pose}" role="img" aria-label="${NAME}">${boot(pose, gearOf(opts), false)}</svg>`;
    },
  };

  if (typeof module === 'object' && module.exports) module.exports = Mascot;
  else root.Mascot = Mascot;
})(typeof self !== 'undefined' ? self : this);
