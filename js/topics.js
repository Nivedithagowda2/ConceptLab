/* Each topic: params (sliders), steps (narration), whatif (experiments),
   init(S,P,canvas) (set up state; canvas is optional, for topics that need pointer input),
   draw(ctx,W,H,T,P,step,S,dt) (animation), quiz, summary. */
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const circ = (c, x, y, r, f, s) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = 2; c.stroke(); } };
const txt = (c, s, x, y, col, size, al) => { c.fillStyle = col || '#16213E'; c.font = '600 ' + (size || 15) + 'px system-ui,sans-serif'; c.textAlign = al || 'left'; c.fillText(s, x, y); };
const arrow = (c, x1, y1, x2, y2, col) => {
  if (Math.hypot(x2 - x1, y2 - y1) < 4) return;
  const a = Math.atan2(y2 - y1, x2 - x1);
  c.strokeStyle = c.fillStyle = col; c.lineWidth = 4;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 12 * Math.cos(a - .4), y2 - 12 * Math.sin(a - .4)); c.lineTo(x2 - 12 * Math.cos(a + .4), y2 - 12 * Math.sin(a + .4)); c.fill();
};
const ELEMENTS = ['Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon', 'Nitrogen', 'Oxygen', 'Fluorine', 'Neon'];

/* ---- helpers for the rotating 3D cell ---- */
function wrapText(c, text, x, y, maxWidth, lh) {
  const words = text.split(' '); let line = '';
  for (let n = 0; n < words.length; n++) {
    const test = line + words[n] + ' ';
    if (c.measureText(test).width > maxWidth && n > 0) { c.fillText(line, x, y); line = words[n] + ' '; y += lh; }
    else line = test;
  }
  c.fillText(line, x, y); return y + lh;
}
function drawInfoSections(c, x, y, maxWidth, lh, sections) {
  sections.forEach(([label, text]) => {
    c.fillStyle = '#16213E'; c.font = '700 14px system-ui,sans-serif'; c.textAlign = 'left';
    c.fillText(label, x, y); y += lh;
    c.font = '14px system-ui,sans-serif';
    y = wrapText(c, text, x, y, maxWidth, lh);
    y += 8;
  });
  return y;
}
function CELL_FIXED() {
  return [
    { id: 'nucleus', name: 'Nucleus', x: 0, y: 0, z: 0, r: 56,
      sf: 'The control centre of the cell, wrapped in its own double membrane. It holds DNA packed as chromatin, plus a nucleolus inside.',
      hw: 'DNA carries coded instructions (genes). The nucleus reads these instructions and sends out messages that tell the rest of the cell what to make and when.',
      fact: 'If you stretched out the DNA from just one human cell, it would be about 2 metres long.' },
    { id: 'golgi1', name: 'Golgi apparatus', x: 70, y: -20, z: 95, r: 20,
      sf: 'A stack of flattened, curved sacs, like a stack of pancakes, usually found near the nucleus.',
      hw: 'It receives proteins made elsewhere in the cell, modifies and packages them into small sacs, then ships them to wherever they are needed, inside or outside the cell.',
      fact: 'It is named after Camillo Golgi, the scientist who first saw it under a microscope in 1898.' },
    { id: 'lyso1', name: 'Lysosome', x: -55, y: 95, z: 70, r: 11,
      sf: 'A small, round sac surrounded by a single membrane, filled with powerful digestive enzymes.',
      hw: 'It breaks down worn-out cell parts, waste material, and sometimes harmful invaders like bacteria, recycling the pieces for reuse.',
      fact: 'Lysosomes are sometimes called the cell\'s "suicide bags", because they can also break down a cell that is damaged beyond repair.' }
  ];
}
function CELL_MITO() {
  return [
    { id: 'mito1', name: 'Mitochondrion', x: -125, y: -45, z: 40, r: 20, rotz: .6 },
    { id: 'mito2', name: 'Mitochondrion', x: 115, y: -65, z: -30, r: 18, rotz: -.4 },
    { id: 'mito3', name: 'Mitochondrion', x: -95, y: 70, z: -55, r: 17, rotz: 1.1 },
    { id: 'mito4', name: 'Mitochondrion', x: 105, y: 85, z: 60, r: 19, rotz: -1.3 },
    { id: 'mito5', name: 'Mitochondrion', x: 10, y: -115, z: 5, r: 17, rotz: .2 }
  ].map(m => Object.assign(m, {
    sf: 'A rod-shaped organelle with a smooth outer membrane and a folded inner membrane, floating free in the cytoplasm.',
    hw: 'It breaks down glucose from food using oxygen (respiration), releasing the energy stored in food and packaging it into a usable form (ATP) for the cell.',
    fact: 'Cells that need a lot of energy, such as muscle and liver cells, can contain thousands of mitochondria each.'
  }));
}
function BODY_ORGANS() {
  return [
    { id: 'brain', name: 'Brain', color: '#E8A9C9', edge: '#A64A78', shapes: [{ x: 350, y: 68, r: 30 }],
      sf: 'A soft, wrinkled organ protected inside the skull, with different regions for thinking, movement, balance and basic life functions.',
      hw: 'Billions of nerve cells (neurons) pass electrical and chemical signals to each other and down the spinal cord to the rest of the body, controlling everything from a heartbeat to a thought.',
      fact: 'The brain itself cannot feel pain directly — it has no pain receptors, even though it is what lets you feel pain everywhere else.' },
    { id: 'lungs', name: 'Lungs', color: '#BBD8F2', edge: '#2F5DA8', shapes: [{ x: 322, y: 165, r: 26 }, { x: 378, y: 165, r: 26 }],
      sf: 'A pair of spongy organs in the chest, protected by the ribcage, made of millions of tiny air sacs called alveoli.',
      hw: 'When you breathe in, the lungs fill with air and oxygen passes into the blood through the alveoli; when you breathe out, carbon dioxide leaves the body.',
      fact: 'Laid flat, the inner surface of both lungs together would cover almost the area of a tennis court.' },
    { id: 'heart', name: 'Heart', color: '#F3A6A6', edge: '#C0392B', shapes: [{ x: 345, y: 185, r: 20 }],
      sf: 'A fist-sized, four-chambered muscular organ that sits slightly left of centre in the chest, between the lungs.',
      hw: 'It squeezes and relaxes rhythmically, pushing blood out through arteries to the whole body and receiving blood back through veins, through one-way valves.',
      fact: 'An adult heart beats around 100,000 times every single day, without ever stopping to rest.' },
    { id: 'stomach', name: 'Stomach', color: '#F2C9A0', edge: '#B5651D', shapes: [{ x: 320, y: 235, r: 22 }],
      sf: 'A J-shaped muscular bag in the upper abdomen that receives food from the food pipe (oesophagus).',
      hw: 'Its muscular walls churn food while acid and enzymes break it down into a thick liquid before it moves into the small intestine.',
      fact: 'The stomach lining replaces itself every few days — otherwise the strong acid inside would digest the stomach itself.' },
    { id: 'intestines', name: 'Intestines', color: '#D9C27B', edge: '#8A6D1D', shapes: [{ x: 350, y: 275, r: 28 }],
      sf: 'A long, coiled tube — the small intestine followed by the large intestine — that fills most of the lower abdomen.',
      hw: 'The small intestine absorbs digested nutrients into the blood; the large intestine absorbs water and forms waste for removal.',
      fact: 'The small intestine alone is about 6-7 metres long when fully stretched out — many times taller than you.' },
    { id: 'kidneys', name: 'Kidneys', color: '#D79FC4', edge: '#A64A78', shapes: [{ x: 310, y: 255, r: 16 }, { x: 390, y: 255, r: 16 }],
      sf: 'A pair of bean-shaped organs near the back of the abdomen, just below the ribcage, one on each side of the spine.',
      hw: 'They filter waste and extra water out of the blood continuously, producing urine that is stored in the bladder.',
      fact: 'Together, the kidneys filter all of the blood in the body roughly 40 times a day.' }
  ];
}
function drawBodyOutline(c) {
  c.save();
  c.strokeStyle = '#16213E'; c.lineWidth = 2; c.fillStyle = '#F5F1FA';
  c.beginPath(); c.ellipse(350, 68, 32, 36, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath();
  c.moveTo(280, 110); c.quadraticCurveTo(270, 200, 275, 300); c.lineTo(425, 300);
  c.quadraticCurveTo(430, 200, 420, 110); c.closePath(); c.fill(); c.stroke();
  c.lineCap = 'round'; c.lineWidth = 18; c.strokeStyle = '#F5F1FA';
  c.beginPath(); c.moveTo(275, 130); c.lineTo(230, 260); c.stroke();
  c.beginPath(); c.moveTo(425, 130); c.lineTo(470, 260); c.stroke();
  c.beginPath(); c.moveTo(320, 300); c.lineTo(310, 430); c.stroke();
  c.beginPath(); c.moveTo(380, 300); c.lineTo(390, 430); c.stroke();
  c.strokeStyle = '#16213E'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(275, 130); c.lineTo(230, 260); c.stroke();
  c.beginPath(); c.moveTo(425, 130); c.lineTo(470, 260); c.stroke();
  c.beginPath(); c.moveTo(320, 300); c.lineTo(310, 430); c.stroke();
  c.beginPath(); c.moveTo(380, 300); c.lineTo(390, 430); c.stroke();
  c.restore();
}
function drawOrganFocus(c, W, H, S) {
  const o = BODY_ORGANS().find(x => x.id === S.focus);
  if (!o) { S.focus = null; return; }
  txt(c, '← tap anywhere to go back to the body', 16, 24, '#16213E', 13);
  const cx = W / 2, cy = 130;
  circ(c, cx, cy, 80, o.color, o.edge);
  for (let i = 0; i < 6; i++) circ(c, cx + rnd(-55, 55), cy + rnd(-55, 55), 5, o.edge);
  c.fillStyle = '#16213E'; c.font = '700 18px Georgia,serif'; c.textAlign = 'left'; c.fillText(o.name, 16, 240);
  c.font = '14px system-ui,sans-serif';
  drawInfoSections(c, 16, 262, W - 32, 19, [
    ['What it is & what it does', o.sf],
    ['How it works', o.hw],
    ['Fun fact', o.fact]
  ]);
}
function drawCellFocus(c, W, H, S, p) {
  const all = CELL_FIXED().concat(CELL_MITO());
  const part = all.find(x => x.id === S.focus);
  if (!part) { S.focus = null; return; }
  const cx = W / 2, cy = 150;
  txt(c, '← tap anywhere to go back to the whole cell', 16, 24, '#16213E', 13);
  if (part.id === 'nucleus') {
    circ(c, cx, cy, 120, '#D9CDF0', '#6B4FA3');
    c.strokeStyle = '#6B4FA3'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      for (let a2 = 0; a2 <= TAU; a2 += .3) {
        const r = 45 + 10 * Math.sin(a2 * 3 + i);
        const xx = cx + r * Math.cos(a2 + i), yy = cy + r * Math.sin(a2 + i) * .6;
        a2 === 0 ? c.moveTo(xx, yy) : c.lineTo(xx, yy);
      }
      c.stroke();
    }
    circ(c, cx - 40, cy + 20, 26, '#B79AE0', '#6B4FA3');
    txt(c, 'Nuclear envelope', cx + 125, cy - 95);
    txt(c, 'Chromatin (DNA)', cx + 80, cy + 60);
    txt(c, 'Nucleolus', cx - 40, cy + 62, '#16213E', 14, 'center');
  } else if (part.id.startsWith('mito')) {
    c.save(); c.translate(cx, cy);
    c.beginPath(); c.ellipse(0, 0, 170, 95, 0, 0, TAU); c.fillStyle = '#F2B36B'; c.fill(); c.strokeStyle = '#B5651D'; c.lineWidth = 4; c.stroke();
    c.beginPath(); c.ellipse(0, 0, 145, 72, 0, 0, TAU); c.fillStyle = '#F7CC94'; c.fill(); c.strokeStyle = '#B5651D'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#B5651D'; c.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-130, i * 24); c.quadraticCurveTo(-60, i * 24 + 22, 10, i * 24); c.stroke(); }
    c.restore();
    txt(c, 'Outer membrane', cx + 175, cy - 70);
    txt(c, 'Inner membrane folds (cristae)', cx - 160, cy - 100);
    txt(c, 'Matrix', cx, cy + 5, '#16213E', 14, 'center');
  } else if (part.id === 'golgi1') {
    for (let g = 0; g < 5; g++) {
      c.beginPath(); c.ellipse(cx, cy - 80 + g * 34, 140 - g * 10, 26, .15, 0, TAU);
      c.fillStyle = '#9FD8D0'; c.fill(); c.strokeStyle = '#2E8577'; c.lineWidth = 2; c.stroke();
    }
    circ(c, cx + 150, cy + 60, 10, '#9FD8D0', '#2E8577');
    txt(c, 'Flattened sacs', cx + 170, cy - 60);
    txt(c, 'Vesicle budding off', cx + 170, cy + 65);
  } else if (part.id === 'lyso1') {
    circ(c, cx, cy, 90, '#E39BBF', '#A64A78');
    for (let i = 0; i < 14; i++) circ(c, cx + rnd(-55, 55), cy + rnd(-55, 55), 5, '#A64A78');
    txt(c, 'Digestive enzymes', cx + 110, cy);
  }
  c.fillStyle = '#16213E'; c.font = '700 17px Georgia,serif'; c.textAlign = 'left'; c.fillText(part.name, 16, 270);
  c.font = '14px system-ui,sans-serif';
  drawInfoSections(c, 16, 292, W - 32, 19, [
    ['What it is & what it does', part.sf],
    ['How it works', part.hw],
    ['Fun fact', part.fact]
  ]);
}

const TOPICS = [
/* ---------------- BIOLOGY ---------------- */
{
  id: 'cell', subject: 'Biology', title: 'The Cell', blurb: 'A rotating 3D cell — drag it and tap a part to open it up.',
  params: {
    mito: { label: 'Mitochondria', min: 0, max: 5, step: 1, value: 3 },
    membrane: { label: 'Membrane health (%)', min: 0, max: 100, step: 5, value: 100 }
  },
  steps: [
    'Drag the cell to rotate it in 3D. Tap any part to open it up and read about it.',
    'The purple nucleus is the control room. It holds DNA, the instructions for the cell.',
    'The orange rods are mitochondria. They release energy from food — tap one open.',
    'The teal stack is the Golgi apparatus, and the pink sac is a lysosome. Explore both.'
  ],
  whatif: [
    { label: 'Remove all mitochondria', set: { mito: 0 }, result: 'With no mitochondria there is no energy release. The cell cannot do any work and soon dies.' },
    { label: 'Damage the membrane', set: { membrane: 20 }, result: 'A damaged membrane cannot control what goes in and out, so useful substances leak out of the cell.' },
    { label: 'Add more mitochondria', set: { mito: 5 }, result: 'More mitochondria release more energy. Muscle cells really do have many of them.' }
  ],
  init(S, p, canvas) {
    S.rotY = .6; S.rotX = -.25; S.autoSpin = true; S.focus = null; S.proj = {};
    S.sp = []; S.lk = []; S.acc = 0; S.lacc = 0; S.e = 0;
    if (canvas && !canvas._cellBound) {
      canvas._cellBound = true;
      canvas.style.touchAction = 'none'; canvas.style.cursor = 'grab';
      let drag = null;
      const getXY = (ev) => { const r = canvas.getBoundingClientRect(); return [(ev.clientX - r.left) * (canvas.width / r.width), (ev.clientY - r.top) * (canvas.height / r.height)]; };
      canvas.addEventListener('pointerdown', (ev) => {
        canvas.setPointerCapture(ev.pointerId);
        const [x, y] = getXY(ev); drag = { x, y, moved: false }; S.autoSpin = false; canvas.style.cursor = 'grabbing';
      });
      canvas.addEventListener('pointermove', (ev) => {
        if (!drag) return;
        const [x, y] = getXY(ev); const dx = x - drag.x, dy = y - drag.y;
        if (Math.hypot(dx, dy) > 3) drag.moved = true;
        S.rotY += dx * .008; S.rotX = Math.max(-1.1, Math.min(1.1, S.rotX + dy * .008));
        drag.x = x; drag.y = y;
      });
      canvas.addEventListener('pointerup', (ev) => {
        canvas.style.cursor = 'grab';
        if (drag && !drag.moved) {
          const [x, y] = getXY(ev);
          if (x > canvas.width - 56 && y < 46) { S.autoSpin = !S.autoSpin; }
          else if (S.focus) { S.focus = null; }
          else {
            let best = null, bd = 1e9;
            Object.keys(S.proj).forEach(id => { const q = S.proj[id]; const d = Math.hypot(x - q.sx, y - q.sy); if (d < q.r2d + 8 && d < bd) { bd = d; best = id; } });
            if (best) S.focus = best;
          }
        }
        drag = null;
      });
    }
  },
  draw(c, W, H, T, p, st, S, dt) {
    if (S.focus) return drawCellFocus(c, W, H, S, p);
    const cx = W / 2, cy = H / 2 + 16, R = 148;
    if (S.autoSpin) S.rotY += dt * .3;
    const rotY = S.rotY, rotX = S.rotX, f = 460;
    const proj = (pt) => {
      let x = pt.x * Math.cos(rotY) - pt.z * Math.sin(rotY);
      let z = pt.x * Math.sin(rotY) + pt.z * Math.cos(rotY);
      let y = pt.y * Math.cos(rotX) - z * Math.sin(rotX);
      z = pt.y * Math.sin(rotX) + z * Math.cos(rotX);
      const k = f / (f + z);
      return { sx: cx + x * k, sy: cy + y * k, z, k };
    };
    const h = p.membrane / 100;
    const mitoAll = CELL_MITO().slice(0, p.mito);
    const parts = CELL_FIXED().concat(mitoAll);
    const items = parts.map(pt => Object.assign({}, pt, proj(pt)));
    items.sort((a, b) => b.z - a.z);
    S.proj = {};
    const grad = c.createRadialGradient(cx - 50, cy - 60, 20, cx, cy, R);
    grad.addColorStop(0, '#F5FBF2'); grad.addColorStop(1, st === 3 ? '#C5E4CA' : '#E3F2E5');
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fillStyle = grad; c.fill();
    c.lineWidth = 2 + 6 * h; c.strokeStyle = h > .5 ? '#2E7D32' : '#C0392B'; c.setLineDash(h > .6 ? [] : [10, 8]); c.stroke(); c.setLineDash([]);
    if (st === 0) { c.lineWidth = 4; c.strokeStyle = 'rgba(240,165,0,' + (.5 + .5 * Math.sin(T * 4)) + ')'; c.beginPath(); c.arc(cx, cy, R + 7, 0, TAU); c.stroke(); }
    S.acc += dt * p.mito;
    while (S.acc > .5 && mitoAll.length) { S.acc -= .5; S.e++; const m = items.find(it => it.id.startsWith('mito')) || items[0]; S.sp.push({ x: m.sx, y: m.sy, vx: rnd(-40, 40), vy: rnd(-40, 40), l: 1.1 }); }
    S.lacc += dt * (1 - h) * 8;
    while (S.lacc > 1) { S.lacc -= 1; const a = rnd(0, TAU); S.lk.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) * .64, vx: Math.cos(a) * 55, vy: Math.sin(a) * 55, l: 1.4 }); }
    [S.sp, S.lk].forEach(L => L.forEach(o => { o.x += o.vx * dt; o.y += o.vy * dt; o.l -= dt; }));
    S.sp = S.sp.filter(o => o.l > 0); S.lk = S.lk.filter(o => o.l > 0);
    items.forEach(it => {
      const r2 = it.r * it.k, al = Math.max(.35, Math.min(1, it.k));
      c.globalAlpha = al;
      if (it.id === 'nucleus') {
        circ(c, it.sx, it.sy, r2, st === 1 ? '#F7D98B' : '#D9CDF0', '#6B4FA3');
        circ(c, it.sx + r2 * .2, it.sy - r2 * .1, r2 * .3, '#6B4FA3');
      } else if (it.id.startsWith('mito')) {
        c.save(); c.translate(it.sx, it.sy); c.rotate(it.rotz || 0);
        c.beginPath(); c.ellipse(0, 0, r2 * 1.5, r2 * .75, 0, 0, TAU);
        c.fillStyle = st === 2 ? '#F0A500' : '#F2B36B'; c.fill(); c.strokeStyle = '#B5651D'; c.lineWidth = 2; c.stroke();
        c.restore();
      } else if (it.id === 'golgi1') {
        for (let g = 0; g < 4; g++) { c.beginPath(); c.ellipse(it.sx, it.sy - g * r2 * .3, r2 * (1 - g * .12), r2 * .22, .3, 0, TAU); c.fillStyle = '#9FD8D0'; c.fill(); c.strokeStyle = '#2E8577'; c.lineWidth = 1.5; c.stroke(); }
      } else if (it.id === 'lyso1') {
        circ(c, it.sx, it.sy, r2, '#E39BBF', '#A64A78');
      }
      c.globalAlpha = 1;
      S.proj[it.id] = { sx: it.sx, sy: it.sy, r2d: Math.max(14, r2) };
      if (it.k > .6) {
        const lx = cx + (it.sx - cx) * 1.5, ly = cy + (it.sy - cy) * 1.5;
        c.strokeStyle = 'rgba(22,33,62,' + (al * .6) + ')'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(it.sx, it.sy); c.lineTo(lx, ly); c.stroke();
        txt(c, it.name, lx + (lx > cx ? 4 : -4), ly, 'rgba(22,33,62,' + al + ')', 13, lx > cx ? 'left' : 'right');
      }
    });
    S.sp.forEach(o => circ(c, o.x, o.y, 4, 'rgba(240,165,0,' + Math.min(1, o.l) + ')'));
    S.lk.forEach(o => circ(c, o.x, o.y, 4, 'rgba(47,93,168,' + Math.min(1, o.l) + ')'));
    txt(c, 'Energy released: ' + S.e, 14, 24);
    if (p.mito === 0) txt(c, 'No energy: the cell cannot work!', 14, 46, '#C0392B');
    else if (h < .5) txt(c, 'Blue dots are useful substances leaking out', 14, 46, '#C0392B');
    txt(c, 'Drag to rotate · tap a part to open it', 14, H - 12, '#5A6478', 12);
    c.strokeStyle = '#16213E'; c.lineWidth = 1.5; c.beginPath(); c.arc(W - 30, 24, 16, 0, TAU); c.stroke();
    txt(c, S.autoSpin ? '⏸' : '⟳', W - 30, 29, '#16213E', 14, 'center');
  },
  quiz: [
    { q: 'Which part of the cell releases energy from food?', o: ['Nucleus', 'Mitochondria', 'Cell membrane', 'Cytoplasm'], a: 1, w: 'Mitochondria are the powerhouses of the cell.' },
    { q: 'What does the cell membrane do?', o: ['Makes proteins', 'Controls what enters and leaves', 'Stores DNA', 'Makes food'], a: 1, w: 'It is a selective boundary around the cell.' },
    { q: 'What does the Golgi apparatus do?', o: ['Packages and ships proteins', 'Stores DNA', 'Releases energy', 'Digests waste'], a: 0, w: 'The Golgi apparatus packages proteins and sends them where needed, like a post office.' }
  ],
  summary: ['The cell is the basic structural and functional unit of life.', 'The membrane controls entry and exit of substances.', 'The nucleus holds DNA and controls the cell.', 'Mitochondria release energy; the Golgi apparatus packages and ships proteins; lysosomes digest waste.']
},
{
  id: 'humanbody', subject: 'Biology', title: 'Human Body: Major Organs', blurb: 'Tap an organ on the body to open it up and learn how it works.',
  params: {},
  steps: [
    'This is a simple diagram of the human body with its major organs placed where they really sit.',
    'Tap the brain, heart, lungs, stomach, intestines or kidneys to open it up and read about it.',
    'Each organ has its own job, but they all depend on each other to keep the body alive.',
    'Together these organs form systems: nervous, circulatory, respiratory, digestive and urinary.'
  ],
  whatif: [],
  init(S, p, canvas) {
    S.focus = null; S.proj = {};
    if (canvas && !canvas._bodyBound) {
      canvas._bodyBound = true;
      canvas.style.cursor = 'pointer'; canvas.style.touchAction = 'manipulation';
      let down = null;
      const getXY = (ev) => { const r = canvas.getBoundingClientRect(); return [(ev.clientX - r.left) * (canvas.width / r.width), (ev.clientY - r.top) * (canvas.height / r.height)]; };
      canvas.addEventListener('pointerdown', (ev) => { canvas.setPointerCapture(ev.pointerId); down = getXY(ev); });
      canvas.addEventListener('pointerup', (ev) => {
        if (!down) return;
        const [x, y] = getXY(ev);
        if (Math.hypot(x - down[0], y - down[1]) < 6) {
          if (S.focus) { S.focus = null; }
          else {
            let best = null, bd = 1e9;
            Object.keys(S.proj).forEach(id => { const q = S.proj[id]; const d = Math.hypot(x - q.x, y - q.y); if (d < q.r + 10 && d < bd) { bd = d; best = id; } });
            if (best) S.focus = best;
          }
        }
        down = null;
      });
    }
  },
  draw(c, W, H, T, p, st, S) {
    if (S.focus) return drawOrganFocus(c, W, H, S);
    drawBodyOutline(c);
    const organs = BODY_ORGANS();
    S.proj = {};
    organs.forEach(o => {
      o.shapes.forEach(sh => {
        circ(c, sh.x, sh.y, sh.r, o.color, o.edge);
        if (!S.proj[o.id] || sh.r > S.proj[o.id].r) S.proj[o.id] = { x: sh.x, y: sh.y, r: sh.r };
      });
    });
    const beat = 1 + .08 * Math.sin(T * 6);
    const heart = organs.find(o => o.id === 'heart').shapes[0];
    circ(c, heart.x, heart.y, heart.r * beat, '#F3A6A6', '#C0392B');
    const used = new Set();
    organs.forEach(o => {
      if (used.has(o.id)) return; used.add(o.id);
      const sh = o.shapes[0], side = sh.x < 350 ? -1 : 1;
      const lx = side < 0 ? sh.x - 110 : sh.x + 110, ly = sh.y;
      c.strokeStyle = '#16213E'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(lx, ly); c.stroke();
      txt(c, o.name, lx + (side < 0 ? -4 : 4), ly + 4, '#16213E', 13, side < 0 ? 'right' : 'left');
    });
    txt(c, 'Tap an organ to open it', 14, 24, '#5A6478', 13);
  },
  quiz: [
    { q: 'Which organ pumps blood around the body?', o: ['Lungs', 'Heart', 'Stomach', 'Kidneys'], a: 1, w: 'The heart is the muscular pump of the circulatory system.' },
    { q: 'Which organ removes waste and extra water from the blood?', o: ['Brain', 'Lungs', 'Kidneys', 'Stomach'], a: 2, w: 'The kidneys filter the blood continuously and produce urine.' },
    { q: 'Where does most absorption of digested nutrients happen?', o: ['Stomach', 'Lungs', 'Small intestine', 'Brain'], a: 2, w: 'The small intestine absorbs most digested nutrients into the blood.' }
  ],
  summary: ['The brain controls thought, movement and the senses through billions of nerve cells.', 'The heart pumps blood; the lungs exchange oxygen and carbon dioxide with the blood.', 'The stomach and intestines digest food and absorb nutrients.', 'The kidneys filter the blood continuously and remove waste as urine.']
},
{
  id: 'resources', subject: 'Biology', title: 'Natural Resources', blurb: 'Grow the forest and control pollution; watch the water cycle respond.',
  params: {
    forest: { label: 'Forest cover (%)', min: 0, max: 100, step: 10, value: 70 },
    factories: { label: 'Factory pollution (%)', min: 0, max: 100, step: 10, value: 20 }
  },
  steps: [
    'The sun heats water in rivers, lakes and seas. It evaporates and rises as vapour.',
    'Trees also release water vapour through their leaves. This is called transpiration.',
    'Vapour cools in the sky and forms clouds, which bring rain back to the earth.',
    'Factories and waste can pollute the water and air that this cycle depends on.'
  ],
  whatif: [
    { label: 'Cut down the forest', set: { forest: 10 }, result: 'With fewer trees there is much less transpiration, so fewer clouds form and rainfall drops.' },
    { label: 'Heavy industrial pollution', set: { factories: 90 }, result: 'Polluted water and air harm the plants, animals and people who depend on this cycle.' },
    { label: 'Healthy forest, clean industry', set: { forest: 90, factories: 10 }, result: 'More trees mean more water vapour and reliable rain, and clean water keeps rivers healthy.' }
  ],
  init(S) { S.drops = []; S.vap = []; S.acc = 0; },
  draw(c, W, H, T, p, st, S, dt) {
    const sky = c.createLinearGradient(0, 0, 0, 230); sky.addColorStop(0, '#BEE3F8'); sky.addColorStop(1, '#E9F6FF');
    c.fillStyle = sky; c.fillRect(0, 0, W, 230);
    circ(c, 620, 50, 28, '#F0A500');
    c.fillStyle = '#C9B38F'; c.fillRect(0, 230, W, H - 230);
    const pollution = p.factories / 100;
    c.fillStyle = pollution > .5 ? '#8A7B5A' : '#3B7DDD'; c.fillRect(0, 290, W, 40);
    const nTrees = Math.round(p.forest / 10);
    for (let i = 0; i < nTrees; i++) {
      const x = 40 + i * 58;
      c.fillStyle = '#6B4226'; c.fillRect(x - 4, 240, 8, 26);
      c.beginPath(); c.moveTo(x, 200); c.lineTo(x - 22, 246); c.lineTo(x + 22, 246); c.closePath(); c.fillStyle = '#2E7D32'; c.fill();
    }
    const nFac = Math.round(p.factories / 20);
    for (let i = 0; i < nFac; i++) {
      const x = 520 + i * 34;
      c.fillStyle = '#6B6B6B'; c.fillRect(x, 255, 20, 35);
      circ(c, x + 10, 245 - (T * 20) % 40, 6, 'rgba(120,120,120,.5)');
    }
    S.acc += dt * (1 + (1 - pollution));
    while (S.acc > .4) { S.acc -= .4; S.vap.push({ x: rnd(50, W - 50), y: 300, l: 2.5 }); }
    S.vap.forEach(v => { v.y -= dt * 22; v.l -= dt; });
    S.vap = S.vap.filter(v => v.l > 0 && v.y > 60);
    S.vap.forEach(v => circ(c, v.x, v.y, 5, 'rgba(255,255,255,' + Math.min(.8, v.l / 2) + ')'));
    const cloudiness = .3 + .7 * (p.forest / 100);
    for (let i = 0; i < 3; i++) { const cx2 = 150 + i * 200, cy2 = 70; c.beginPath(); c.ellipse(cx2, cy2, 40 * cloudiness, 22 * cloudiness, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill(); }
    if (Math.random() < dt * 8 * cloudiness) S.drops.push({ x: rnd(60, W - 60), y: 100 });
    S.drops.forEach(d => { d.y += dt * 220; });
    S.drops = S.drops.filter(d => d.y < 300);
    c.strokeStyle = '#3B7DDD'; c.lineWidth = 2;
    S.drops.forEach(d => { c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x - 3, d.y + 10); c.stroke(); });
    txt(c, 'Forest cover: ' + p.forest + '%', 14, 24);
    txt(c, 'Pollution: ' + p.factories + '%', 14, 46, pollution > .5 ? '#C0392B' : '#16213E');
    if (p.forest < 30) txt(c, 'Too few trees: rainfall is dropping', 14, H - 16, '#C0392B');
    if (p.factories > 60) txt(c, 'Heavy pollution: the river is no longer safe', 300, H - 16, '#C0392B');
  },
  quiz: [
    { q: 'What is it called when trees release water vapour through their leaves?', o: ['Evaporation', 'Transpiration', 'Condensation', 'Precipitation'], a: 1, w: 'Transpiration is the release of water vapour from plant leaves.' },
    { q: 'Cutting down forests mainly leads to', o: ['More rainfall', 'Less rainfall', 'No change in rainfall', 'More clean water'], a: 1, w: 'Fewer trees mean less transpiration, so fewer clouds form and rainfall can drop.' },
    { q: 'Which of these helps protect natural resources?', o: ['Dumping factory waste in rivers', 'Planting more trees', 'Cutting all forests', 'Ignoring water pollution'], a: 1, w: 'Planting trees helps maintain the water cycle and protects soil and air quality.' }
  ],
  summary: ['Natural resources include air, water, soil and forests.', 'The water cycle moves water between the earth and sky through evaporation, transpiration, condensation and precipitation.', 'Forests support rainfall through transpiration and prevent soil erosion.', 'Pollution from factories and waste can damage water, air and soil, so these resources must be conserved.']
},
{
  id: 'tissues', subject: 'Biology', title: 'Tissues and Plant Growth', blurb: 'See why plants grow only at the tip.',
  params: { rate: { label: 'Meristem activity (cell division)', min: 0, max: 10, step: 1, value: 6 } },
  steps: [
    'Plants grow only at certain places. Their cells divide in a special tissue called meristem.',
    'At the root tip, small cells keep dividing. New cells push the root down.',
    'Older cells stop dividing and take a shape and a job. This is permanent tissue.',
    'Animals have tissues too: muscle, nerve, blood and epithelial. Each is a group of similar cells with one job.'
  ],
  whatif: [
    { label: 'Switch off the meristem', set: { rate: 0 }, result: 'With no dividing cells the root stops growing, because permanent tissue cannot divide.' },
    { label: 'Make the meristem very active', set: { rate: 10 }, result: 'More cell division means faster growth, as in a fast-growing seedling.' }
  ],
  init(S) { S.len = 3; },
  draw(c, W, H, T, p, st, S, dt) {
    S.len = Math.min(13, S.len + dt * p.rate * .12);
    const n = Math.floor(S.len), ch = 26, x0 = 130, top = 40;
    c.fillStyle = '#E6D5BD'; c.fillRect(0, 0, W, top); txt(c, 'Soil', 12, 26, '#7A5A2E');
    for (let i = 0; i < n; i++) {
      const tip = i >= n - 3, y = top + i * ch;
      for (let j = 0; j < 3; j++) {
        const x = x0 + j * 80;
        c.fillStyle = tip ? '#FFE08A' : '#BFE0C3'; c.fillRect(x, y, 78, ch - 2); c.strokeStyle = '#2E7D32'; c.lineWidth = 1; c.strokeRect(x, y, 78, ch - 2);
        if (tip) { circ(c, x + 39, y + ch / 2 - 1, 5, '#8A6D1D'); if (p.rate > 0 && Math.sin(T * 5 + j + i) > .6) { c.strokeStyle = '#8A6D1D'; c.beginPath(); c.moveTo(x + 39, y + 2); c.lineTo(x + 39, y + ch - 4); c.stroke(); } }
      }
    }
    const ty = top + (n - 1) * ch;
    txt(c, 'Meristematic tissue:', 400, ty + 8, st === 1 ? '#B26A00' : '#16213E');
    txt(c, 'small cells that keep dividing', 400, ty + 28, st === 1 ? '#B26A00' : '#16213E', 13);
    if (n > 5) { txt(c, 'Permanent tissue:', 400, top + 40, st === 2 ? '#2E7D32' : '#16213E'); txt(c, 'cells stopped dividing, now have a job', 400, top + 60, st === 2 ? '#2E7D32' : '#16213E', 13); }
    if (p.rate === 0) txt(c, 'No cell division, so no growth', 16, H - 20, '#C0392B');
  },
  quiz: [
    { q: 'In plants, growth happens mainly in which tissue?', o: ['Permanent tissue', 'Meristematic tissue', 'Muscle tissue', 'Nervous tissue'], a: 1, w: 'Meristematic cells keep dividing, which makes the plant grow.' },
    { q: 'What is a tissue?', o: ['A single cell', 'A group of similar cells doing one job', 'An organ system', 'Part of a nucleus'], a: 1, w: 'Similar cells working together form a tissue.' },
    { q: 'Which of these is an animal tissue?', o: ['Xylem', 'Phloem', 'Muscle', 'Meristem'], a: 2, w: 'Xylem, phloem and meristem are plant tissues.' }
  ],
  summary: ['A tissue is a group of similar cells that do one job.', 'Plant growth happens in meristematic tissue.', 'Permanent tissue has stopped dividing and has a fixed role.', 'Animal tissues: muscle, nerve, blood, epithelial.']
},
{
  id: 'illness', subject: 'Biology', title: 'Why We Fall Ill', blurb: 'Watch germs spread, then stop them.',
  params: {
    vacc: { label: 'Vaccinated (%)', min: 0, max: 90, step: 10, value: 0, reset: true },
    hyg: { label: 'Hygiene, like handwashing (%)', min: 0, max: 90, step: 10, value: 0 }
  },
  steps: [
    'Many diseases are caused by germs such as bacteria and viruses.',
    'Germs pass from a sick person (red) to healthy people (blue) nearby.',
    'Immune people (green) do not catch the disease, so they block its spread.',
    'Vaccines and clean habits protect you and the people around you.'
  ],
  whatif: [
    { label: 'No vaccine, no hygiene', set: { vacc: 0, hyg: 0 }, result: 'The disease spreads fast through the crowd.' },
    { label: 'Everyone washes hands', set: { vacc: 0, hyg: 80 }, result: 'Clean hands break the chain of infection, so far fewer people fall ill.' },
    { label: 'Vaccinate 80% of people', set: { vacc: 80, hyg: 0 }, result: 'Immune people protect even the unvaccinated, because germs rarely find a new host.' }
  ],
  init(S, p) {
    const N = 40, im = Math.round(N * p.vacc / 100); S.pp = [];
    for (let i = 0; i < N; i++) S.pp.push({ x: rnd(60, 660), y: rnd(70, 310), a: rnd(0, TAU), s: i === 0 ? 1 : i <= im ? 2 : 0, t: 0 });
  },
  draw(c, W, H, T, p, st, S, dt) {
    c.strokeStyle = '#16213E'; c.lineWidth = 2; c.strokeRect(40, 55, 640, 300);
    const col = ['#3A7BD5', '#C0392B', '#2E7D32'];
    S.pp.forEach(q => {
      q.a += rnd(-1, 1) * dt * 4; q.x += Math.cos(q.a) * 45 * dt; q.y += Math.sin(q.a) * 45 * dt;
      if (q.x < 50 || q.x > 670) { q.a = Math.PI - q.a; q.x = Math.min(670, Math.max(50, q.x)); }
      if (q.y < 65 || q.y > 345) { q.a = -q.a; q.y = Math.min(345, Math.max(65, q.y)); }
      if (q.s === 1) { q.t += dt; if (q.t > 9) q.s = 2; }
    });
    S.pp.filter(q => q.s === 1).forEach(a => S.pp.forEach(b => {
      if (b.s === 0 && Math.hypot(a.x - b.x, a.y - b.y) < 24 && Math.random() < dt * (1 - p.hyg / 100) * 4) b.s = 1;
    }));
    S.pp.forEach(q => { if (q.s === 1) circ(c, q.x, q.y, 12, 'rgba(192,57,43,.2)'); circ(c, q.x, q.y, 7, col[q.s]); });
    const n = s => S.pp.filter(q => q.s === s).length;
    txt(c, 'Healthy ' + n(0) + '    Sick ' + n(1) + '    Immune ' + n(2), 40, 35);
    if (n(1) === 0) txt(c, 'Outbreak over. Press Restart to run again.', 400, 35, '#2E7D32');
  },
  quiz: [
    { q: 'What does a vaccine do?', o: ['Kills all germs in the air', 'Helps the body build immunity before infection', 'Cures every disease', 'Makes you grow faster'], a: 1, w: 'A vaccine trains the immune system in advance.' },
    { q: 'Which habit slows the spread of infectious disease?', o: ['Sharing towels', 'Washing hands', 'Skipping meals', 'Staying in crowds'], a: 1, w: 'Clean hands remove germs before they spread.' },
    { q: 'Which of these is an infectious disease?', o: ['Common cold', 'Broken bone', 'Sunburn', 'Hair loss'], a: 0, w: 'The common cold is caused by a virus that passes between people.' }
  ],
  summary: ['Infectious diseases are caused by germs and can spread.', 'Immunity protects a person from a disease.', 'Vaccines build immunity before infection.', 'Hygiene and vaccination protect the whole community.']
},
/* ---------------- PHYSICS ---------------- */
{
  id: 'motion', subject: 'Physics', title: 'Motion', blurb: 'Speed, acceleration and the velocity-time graph.',
  params: {
    u: { label: 'Starting speed (m/s)', min: 0, max: 20, step: 1, value: 0 },
    a: { label: 'Acceleration (m/s²)', min: -5, max: 5, step: .5, value: 2 }
  },
  steps: [
    'Motion means changing position with time. Speed tells how fast.',
    'Velocity is speed with direction. Acceleration is how fast the velocity changes.',
    'The distance grows faster when the car accelerates. Watch the readouts.',
    'The velocity-time graph draws itself. Its slope is the acceleration.'
  ],
  whatif: [
    { label: 'No acceleration', set: { u: 10, a: 0 }, result: 'Speed stays constant, so the graph is a flat line and the distance grows steadily.' },
    { label: 'Brake hard', set: { u: 20, a: -4 }, result: 'Negative acceleration lowers the speed to zero. The graph slopes downward.' },
    { label: 'Start from rest and speed up', set: { u: 0, a: 2 }, result: 'Speed rises by 2 m/s every second, so the graph is a straight sloping line.' }
  ],
  init(S) { S.t = 0; S.g = []; S.h = 0; },
  draw(c, W, H, T, p, st, S, dt) {
    S.t += dt;
    let v = p.u + p.a * S.t, x;
    if (p.a < 0 && v < 0) { v = 0; x = p.u * p.u / (-2 * p.a); } else x = p.u * S.t + .5 * p.a * S.t * S.t;
    if (v === 0) S.h += dt;
    if (x >= 100 || S.h > 1.5) { S.t = 0; S.h = 0; S.g = []; x = 0; v = p.u; }
    if (dt > 0) S.g.push([S.t, v]);
    const px = 40 + x * 6.2;
    c.strokeStyle = '#16213E'; c.lineWidth = 3; c.beginPath(); c.moveTo(40, 130); c.lineTo(660, 130); c.stroke();
    for (let m = 0; m <= 100; m += 20) { c.lineWidth = 1; c.beginPath(); c.moveTo(40 + m * 6.2, 130); c.lineTo(40 + m * 6.2, 138); c.stroke(); txt(c, m + ' m', 40 + m * 6.2, 154, '#16213E', 12, 'center'); }
    c.fillStyle = '#2F5DA8'; c.fillRect(px - 20, 98, 56, 22); c.fillRect(px - 4, 86, 28, 14);
    circ(c, px - 6, 124, 7, '#16213E'); circ(c, px + 22, 124, 7, '#16213E');
    txt(c, 'Time ' + S.t.toFixed(1) + ' s', 40, 185); txt(c, 'Speed ' + v.toFixed(1) + ' m/s', 220, 185); txt(c, 'Distance ' + x.toFixed(1) + ' m', 420, 185);
    txt(c, 'Velocity-time graph', 60, 225, '#16213E', 14);
    c.strokeStyle = '#16213E'; c.lineWidth = 2; c.beginPath(); c.moveTo(60, 235); c.lineTo(60, 380); c.lineTo(660, 380); c.stroke();
    txt(c, 'time (s)', 660, 396, '#16213E', 12, 'right'); txt(c, 'v', 48, 245, '#16213E', 12);
    c.strokeStyle = '#C0392B'; c.lineWidth = 3; c.beginPath();
    S.g.forEach((q, i) => { const gx = 60 + q[0] / 20 * 600, gy = 380 - q[1] / 40 * 140; i ? c.lineTo(gx, gy) : c.moveTo(gx, gy); }); c.stroke();
    if (st === 3) txt(c, 'Slope = acceleration', 400, 260, '#B26A00');
  },
  quiz: [
    { q: 'A car goes from rest to 20 m/s in 4 s. Its acceleration is', o: ['5 m/s²', '80 m/s²', '0.2 m/s²', '16 m/s²'], a: 0, w: 'a = (v - u) / t = 20 / 4 = 5 m/s².' },
    { q: 'A horizontal line on a velocity-time graph means', o: ['Speeding up', 'Slowing down', 'Constant velocity', 'The object vanished'], a: 2, w: 'Flat means the velocity is not changing.' },
    { q: 'How far does a car at 10 m/s travel in 6 s?', o: ['16 m', '60 m', '1.7 m', '600 m'], a: 1, w: 'Distance = speed x time = 10 x 6 = 60 m.' }
  ],
  summary: ['Speed = distance / time.', 'Acceleration = (v - u) / t.', 'v = u + at and s = ut + 1/2 at².', 'The slope of a v-t graph is the acceleration.']
},
{
  id: 'force', subject: 'Physics', title: 'Force and Newton\'s Laws', blurb: 'Push a block and feel friction and mass.',
  params: {
    F: { label: 'Push force (N)', min: 0, max: 100, step: 5, value: 40 },
    m: { label: 'Mass (kg)', min: 1, max: 20, step: 1, value: 5 },
    mu: { label: 'Friction coefficient', min: 0, max: .8, step: .1, value: .3 }
  },
  steps: [
    'A force is a push or a pull. It can start, stop or change the motion of an object.',
    'Newton\'s first law: an object keeps its state of rest or motion unless a net force acts. This is inertia.',
    'Newton\'s second law: F = m x a. A heavier block needs more force for the same acceleration.',
    'Friction opposes motion. The block moves only when the push is bigger than friction.'
  ],
  whatif: [
    { label: 'Remove friction', set: { mu: 0 }, result: 'With no friction the whole push accelerates the block, so a = F / m.' },
    { label: 'Double the mass', set: { m: 10 }, result: 'The same push now gives half the acceleration, because a = F / m.' },
    { label: 'Push too weakly', set: { F: 10 }, result: 'Friction is bigger than the push, so the block stays at rest.' }
  ],
  init(S) { S.x = 60; S.v = 0; },
  draw(c, W, H, T, p, st, S, dt) {
    const fr = p.mu * p.m * 9.8, net = p.F - fr, a = net > 0 ? net / p.m : 0;
    S.v = net > 0 ? S.v + a * dt : 0; S.x += S.v * dt * 10;
    if (S.x > W - 160) { S.x = 60; S.v = 0; }
    const s = 30 + p.m * 2.5, y = 320 - s;
    c.fillStyle = '#C9B38F'; c.fillRect(0, 320, W, H - 320);
    c.fillStyle = '#2F5DA8'; c.fillRect(S.x, y, s, s); txt(c, p.m + ' kg', S.x + s / 2, y + s / 2 + 5, '#fff', 14, 'center');
    arrow(c, S.x - Math.min(p.F * .8, 150), y + s / 2, S.x - 2, y + s / 2, '#2E7D32');
    arrow(c, S.x + s + Math.min(fr * .8, 120), y + s - 8, S.x + s + 2, y + s - 8, '#C0392B');
    txt(c, 'Push ' + p.F + ' N (green)', 20, 30, '#2E7D32'); txt(c, 'Friction ' + fr.toFixed(0) + ' N (red)', 20, 55, '#C0392B');
    txt(c, 'Net force ' + Math.max(net, 0).toFixed(0) + ' N', 300, 30); txt(c, 'a = F / m = ' + a.toFixed(1) + ' m/s²', 300, 55);
    if (p.F > 0 && net <= 0) txt(c, 'Friction wins: the block does not move.', 20, 90, '#C0392B');
  },
  quiz: [
    { q: 'Newton\'s second law says F equals', o: ['m / a', 'm x a', 'a / m', 'm + a'], a: 1, w: 'Force = mass x acceleration.' },
    { q: 'The same push on a heavier block gives', o: ['More acceleration', 'Less acceleration', 'The same acceleration', 'Zero always'], a: 1, w: 'a = F / m, so a larger m gives a smaller a.' },
    { q: 'Friction acts', o: ['In the direction of motion', 'Opposite to the motion', 'Only upwards', 'Never on moving objects'], a: 1, w: 'Friction opposes the relative motion of surfaces.' }
  ],
  summary: ['A force changes the state of rest or motion.', 'First law: inertia keeps motion unchanged without a net force.', 'Second law: F = ma.', 'Third law: every action has an equal and opposite reaction.']
},
{
  id: 'sound', subject: 'Physics', title: 'Sound', blurb: 'See sound waves travel through air.',
  params: {
    freq: { label: 'Pitch (frequency)', min: 1, max: 8, step: 1, value: 3 },
    amp: { label: 'Loudness (amplitude)', min: 1, max: 10, step: 1, value: 5 },
    air: { label: 'Air present (1 = yes, 0 = vacuum)', min: 0, max: 1, step: 1, value: 1 }
  },
  steps: [
    'Sound is a vibration that travels through a medium such as air.',
    'The speaker pushes air particles together (compressions) and apart (rarefactions).',
    'More cycles per second means higher frequency and a higher pitch.',
    'A bigger vibration means larger amplitude and a louder sound. No air, no sound.'
  ],
  whatif: [
    { label: 'Remove the air', set: { air: 0 }, result: 'In a vacuum there are no particles to carry the vibration, so sound cannot travel.' },
    { label: 'Raise the pitch', set: { freq: 8 }, result: 'Waves are packed closer together: higher frequency, shorter wavelength.' },
    { label: 'Make it louder', set: { amp: 10 }, result: 'Particles vibrate more strongly: larger amplitude, louder sound.' }
  ],
  init() { },
  draw(c, W, H, T, p) {
    const k = p.freq * .02, w = p.freq * 1.5, A = p.amp * .8, off = A * Math.sin(-w * T);
    c.fillStyle = '#16213E'; c.fillRect(30, 100, 30, 120); c.beginPath(); c.moveTo(60 + off, 130); c.lineTo(96 + off, 100); c.lineTo(96 + off, 220); c.lineTo(60 + off, 190); c.fill();
    if (p.air) { for (let i = 0; i < 64; i++) { const x0 = 110 + i * 8.5, x = x0 + A * Math.sin(k * (x0 - 110) - w * T); for (let r = 0; r < 6; r++) circ(c, x, 115 + r * 20, 2.6, '#2F5DA8'); } }
    else txt(c, 'Vacuum: no particles to carry the vibration', 130, 170, '#C0392B', 16);
    circ(c, 675, 165, 24, '#F2C9A0', '#16213E'); txt(c, 'Ear', 675, 215, '#16213E', 13, 'center');
    txt(c, p.air ? 'Hears sound' : 'Silence', 675, 250, p.air ? '#2E7D32' : '#C0392B', 14, 'center');
    c.strokeStyle = '#C0392B'; c.lineWidth = 3; c.beginPath();
    for (let x = 110; x <= 650; x += 3) { const y = 330 + (p.air ? 3 * A * Math.cos(k * (x - 110) - w * T) : 0); x === 110 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    txt(c, 'Air pressure: peaks are compressions, dips are rarefactions', 110, 385, '#16213E', 13);
  },
  quiz: [
    { q: 'Sound cannot travel through', o: ['Air', 'Water', 'Steel', 'A vacuum'], a: 3, w: 'Sound needs a medium made of particles.' },
    { q: 'A higher frequency gives a sound of', o: ['Higher pitch', 'Lower pitch', 'Greater loudness', 'Slower speed'], a: 0, w: 'Pitch depends on frequency.' },
    { q: 'Loudness depends on the wave\'s', o: ['Amplitude', 'Frequency', 'Wavelength', 'Colour'], a: 0, w: 'Larger amplitude means louder sound.' }
  ],
  summary: ['Sound is a longitudinal wave that needs a medium.', 'Compressions and rarefactions make the wave.', 'Frequency decides pitch; amplitude decides loudness.', 'Speed = frequency x wavelength.']
},
/* ---------------- CHEMISTRY ---------------- */
{
  id: 'matter', subject: 'Chemistry', title: 'Matter and Its States', blurb: 'Heat water and watch particles change.',
  params: { temp: { label: 'Temperature (°C)', min: -20, max: 140, step: 5, value: 25 } },
  steps: [
    'All matter is made of tiny particles that are always moving.',
    'In a solid, particles sit in fixed places and only vibrate.',
    'In a liquid, particles slide past each other. In a gas, they fly far apart.',
    'Heating makes particles move faster, so matter can change state.'
  ],
  whatif: [
    { label: 'Freeze it (-10 °C)', set: { temp: -10 }, result: 'Particles lock into fixed positions and vibrate: ice, a solid.' },
    { label: 'Boil it (110 °C)', set: { temp: 110 }, result: 'Particles gain enough energy to break free and fill the container: steam, a gas.' },
    { label: 'Room temperature', set: { temp: 25 }, result: 'Particles slide past one another and stay close together: liquid water.' }
  ],
  init(S) { S.pp = []; for (let i = 0; i < 48; i++) { const hx = 230 + (i % 8) * 36, hy = 210 + Math.floor(i / 8) * 24; S.pp.push({ hx, hy, x: hx, y: hy, a: rnd(0, TAU) }); } },
  draw(c, W, H, T, p, st, S, dt) {
    const t = p.temp, ph = t < 0 ? 0 : t < 100 ? 1 : 2, spd = 25 + Math.max(t + 20, 0) * 1.2;
    const B = ph === 1 ? [210, 190, 510, 330] : [210, 80, 510, 330];
    c.strokeStyle = '#16213E'; c.lineWidth = 4; c.beginPath(); c.moveTo(200, 70); c.lineTo(200, 340); c.lineTo(520, 340); c.lineTo(520, 70); c.stroke();
    S.pp.forEach((q, i) => {
      if (ph === 0) { const j = 1 + (t + 20) * .04; q.x = q.hx + Math.sin(T * 9 + i) * j; q.y = q.hy + Math.cos(T * 8 + i * 2) * j; }
      else {
        q.a += rnd(-3, 3) * dt; q.x += Math.cos(q.a) * spd * dt; q.y += Math.sin(q.a) * spd * dt;
        if (q.x < B[0] || q.x > B[2]) { q.a = Math.PI - q.a; q.x = Math.min(B[2], Math.max(B[0], q.x)); }
        if (q.y < B[1] || q.y > B[3]) { q.a = -q.a; q.y = Math.min(B[3], Math.max(B[1], q.y)); }
      }
      circ(c, q.x, q.y, 8, ph === 0 ? '#9AD0F5' : ph === 1 ? '#3B7DDD' : '#C6C6E6', '#16213E');
    });
    txt(c, ['Solid (ice)', 'Liquid (water)', 'Gas (steam)'][ph] + ' at ' + t + ' °C', 20, 30);
    txt(c, ['Particles vibrate in fixed places', 'Particles slide past each other', 'Particles fly far apart and fill the container'][ph], 20, 55, '#16213E', 14);
  },
  quiz: [
    { q: 'Particles move fastest in a', o: ['Solid', 'Liquid', 'Gas', 'All equal'], a: 2, w: 'Gas particles have the most energy and are far apart.' },
    { q: 'Water boils at', o: ['0 °C', '50 °C', '100 °C', '150 °C'], a: 2, w: 'At normal pressure water boils at 100 °C.' },
    { q: 'Heating a solid makes its particles', o: ['Stop moving', 'Vibrate more', 'Shrink', 'Disappear'], a: 1, w: 'More heat means more energy, so stronger vibration.' }
  ],
  summary: ['Matter is made of tiny moving particles.', 'Solids have fixed shape; liquids flow; gases fill the container.', 'Heat increases particle motion.', 'Melting 0 °C and boiling 100 °C are for water.']
},
{
  id: 'molecules', subject: 'Chemistry', title: 'Atoms and Molecules', blurb: 'Build water and see fixed proportions.',
  params: {
    H: { label: 'Hydrogen atoms', min: 0, max: 12, step: 1, value: 6 },
    O: { label: 'Oxygen atoms', min: 0, max: 6, step: 1, value: 3 }
  },
  steps: [
    'Atoms are the building blocks of matter. A molecule is atoms bonded together.',
    'Two hydrogen atoms and one oxygen atom make one water molecule, H₂O.',
    'Atoms combine in fixed numbers, so extra atoms are left over.',
    'In water the mass of hydrogen to oxygen is always 1 : 8. This is the law of constant proportions.'
  ],
  whatif: [
    { label: '2 H and 1 O', set: { H: 2, O: 1 }, result: 'Exactly one water molecule forms with nothing left over.' },
    { label: 'Too much hydrogen', set: { H: 8, O: 2 }, result: 'Only 2 water molecules can form. The extra hydrogen atoms stay unused.' },
    { label: 'Too much oxygen', set: { H: 2, O: 4 }, result: 'Only 1 water molecule forms, because each needs two hydrogen atoms.' }
  ],
  init() { },
  draw(c, W, H, T, p) {
    const w = Math.min(Math.floor(p.H / 2), p.O), lh = p.H - 2 * w, lo = p.O - w;
    txt(c, 'Atoms before', 40, 35); txt(c, 'After they combine', 400, 35);
    for (let i = 0; i < p.H; i++) { const x = 60 + (i % 6) * 40, y = 80 + Math.floor(i / 6) * 40 + Math.sin(T * 2 + i) * 2; circ(c, x, y, 11, '#9EC5F0', '#2F5DA8'); txt(c, 'H', x, y + 5, '#16213E', 12, 'center'); }
    for (let i = 0; i < p.O; i++) { const x = 60 + i * 40, y = 190 + Math.sin(T * 2 + i) * 2; circ(c, x, y, 16, '#E8847C', '#C0392B'); txt(c, 'O', x, y + 5, '#16213E', 13, 'center'); }
    arrow(c, 300, 150, 370, 150, '#16213E');
    for (let i = 0; i < w; i++) {
      const gx = 440 + (i % 3) * 95, gy = 95 + Math.floor(i / 3) * 100 + Math.sin(T * 2 + i) * 3;
      c.strokeStyle = '#16213E'; c.lineWidth = 3; c.beginPath(); c.moveTo(gx - 20, gy + 16); c.lineTo(gx, gy); c.lineTo(gx + 20, gy + 16); c.stroke();
      circ(c, gx, gy, 16, '#E8847C', '#C0392B'); circ(c, gx - 20, gy + 16, 10, '#9EC5F0', '#2F5DA8'); circ(c, gx + 20, gy + 16, 10, '#9EC5F0', '#2F5DA8');
      txt(c, 'H₂O', gx, gy + 48, '#16213E', 13, 'center');
    }
    txt(c, 'Left over: ' + lh + ' H and ' + lo + ' O', 400, 300, lh + lo ? '#C0392B' : '#2E7D32', 14);
    txt(c, p.H + ' H + ' + p.O + ' O  gives  ' + w + ' H₂O', 40, 345);
    if (w) txt(c, 'Mass used: H = ' + 2 * w + ' u, O = ' + 16 * w + ' u, so H : O = 1 : 8', 40, 375, '#16213E', 14);
  },
  quiz: [
    { q: 'How many hydrogen atoms are in one water molecule?', o: ['1', '2', '3', '4'], a: 1, w: 'The formula H₂O shows two hydrogen atoms.' },
    { q: 'In water, the mass ratio of hydrogen to oxygen is', o: ['1 : 8', '2 : 1', '1 : 1', '8 : 1'], a: 0, w: '2 u of hydrogen combines with 16 u of oxygen, which is 1 : 8.' },
    { q: 'A molecule is', o: ['A single atom', 'Two or more atoms bonded together', 'Part of a nucleus', 'Always a metal'], a: 1, w: 'Atoms bond to form molecules.' }
  ],
  summary: ['Atoms are the smallest particles of an element that take part in reactions.', 'A molecule is a group of bonded atoms.', 'Water is H₂O.', 'Law of constant proportions: a compound always has the same elements in the same mass ratio.']
},
{
  id: 'atom', subject: 'Chemistry', title: 'Structure of the Atom', blurb: 'Build atoms from protons, neutrons and electrons.',
  params: {
    p: { label: 'Protons', min: 1, max: 10, step: 1, value: 6 },
    n: { label: 'Neutrons', min: 0, max: 12, step: 1, value: 6 },
    e: { label: 'Electrons', min: 0, max: 10, step: 1, value: 6 }
  },
  steps: [
    'The nucleus at the centre holds protons (red) and neutrons (grey).',
    'Electrons (blue) move in shells around the nucleus. The first shell holds 2, the second 8.',
    'Atomic number = number of protons. Mass number = protons + neutrons.',
    'Equal protons and electrons make a neutral atom. Unequal numbers make an ion.'
  ],
  whatif: [
    { label: 'Remove one electron', set: { p: 6, n: 6, e: 5 }, result: 'Losing an electron leaves more protons than electrons, so the atom becomes a positive ion.' },
    { label: 'Add a neutron', set: { p: 6, n: 7, e: 6 }, result: 'Still carbon, because the proton count is unchanged. It is a different isotope with a larger mass number.' },
    { label: 'Add a proton', set: { p: 7, n: 6, e: 6 }, result: 'Changing the number of protons changes the element: carbon becomes nitrogen.' }
  ],
  init() { },
  draw(c, W, H, T, p) {
    const cx = 270, cy = 200, tot = p.p + p.n, R = [90, 150];
    R.forEach(r => { c.strokeStyle = '#C9D3E0'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); });
    for (let i = 0; i < tot; i++) { const r = 6.5 * Math.sqrt(i + .5), a = i * 2.4, pr = Math.floor((i + 1) * p.p / tot) > Math.floor(i * p.p / tot); circ(c, cx + r * Math.cos(a), cy + r * Math.sin(a), 6, pr ? '#C0392B' : '#8A93A6', '#16213E'); }
    for (let k = 0; k < p.e; k++) {
      const sh = k < 2 ? 0 : 1, idx = sh ? k - 2 : k, cnt = sh ? p.e - 2 : Math.min(2, p.e), a = idx * TAU / cnt + T * (sh ? -.8 : 1.4);
      circ(c, cx + R[sh] * Math.cos(a), cy + R[sh] * Math.sin(a), 7, '#2F5DA8', '#16213E');
    }
    const q = p.p - p.e;
    txt(c, ELEMENTS[p.p - 1] + ', Z = ' + p.p, 490, 120, '#16213E', 17);
    txt(c, 'Mass number A = ' + (p.p + p.n), 490, 150, '#16213E', 15);
    txt(c, 'Protons ' + p.p + ', neutrons ' + p.n, 490, 180, '#16213E', 14);
    txt(c, 'Electrons ' + p.e, 490, 202, '#16213E', 14);
    txt(c, q === 0 ? 'Neutral atom' : q > 0 ? 'Positive ion (+' + q + ')' : 'Negative ion (' + q + ')', 490, 235, q === 0 ? '#2E7D32' : '#C0392B', 15);
  },
  quiz: [
    { q: 'The atomic number equals the number of', o: ['Neutrons', 'Protons', 'Shells', 'Electrons plus neutrons'], a: 1, w: 'Atomic number Z is the count of protons.' },
    { q: 'Mass number equals', o: ['Protons + neutrons', 'Protons + electrons', 'Neutrons alone', 'Electrons alone'], a: 0, w: 'Electrons are so light that their mass is ignored.' },
    { q: 'An atom that loses an electron becomes', o: ['A negative ion', 'A positive ion', 'A new element', 'A neutron'], a: 1, w: 'More protons than electrons gives a positive charge.' }
  ],
  summary: ['Atoms have a nucleus (protons and neutrons) and electrons in shells.', 'Atomic number Z = protons; mass number A = protons + neutrons.', 'Shell capacities: 2, 8, 8, 18.', 'Isotopes have the same Z but different A.']
},
{
  id: 'geometry', subject: 'Mathematics', title: '3D Geometry: Solids and Volume', blurb: 'Rotate 3D solids and explore faces, edges, vertices and volume.',
  params: { size: { label: 'Model size', min: 1, max: 5, step: 1, value: 3 } },
  steps: [
    'A solid shape occupies space and has three dimensions: length, width and height.',
    'A cube has six square faces, twelve edges and eight vertices.',
    'A sphere has one curved surface. A cylinder has two circular faces and one curved surface.',
    'Volume measures the space inside a solid. For a cuboid, volume = length × width × height.'
  ],
  whatif: [
    { label: 'Make the model larger', set: { size: 5 }, result: 'Increasing every linear dimension makes the model larger. If all dimensions double, volume becomes eight times as large.' },
    { label: 'Make the model smaller', set: { size: 1 }, result: 'Smaller dimensions mean less volume. Volume depends on all three dimensions.' }
  ],
  init() {},
  draw(c, W, H, T, p) {
    const s = 35 + p.size * 12;
    txt(c, '3D SOLIDS', 35, 35, '#16213E', 18);
    c.save(); c.translate(130, 175); c.fillStyle = '#8CB9E8'; c.strokeStyle = '#2F5DA8'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-s,-s); c.lineTo(s*.45,-s); c.lineTo(s,s*.45); c.lineTo(-s*.45,s*.45); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-s,-s); c.lineTo(-s*.45,-s*1.55); c.lineTo(s,-s*1.55); c.lineTo(s*.45,-s); c.stroke();
    c.beginPath(); c.moveTo(s*.45,-s); c.lineTo(s,-s*1.55); c.lineTo(s,s*.45); c.stroke(); c.restore();
    circ(c, 350, 180, s*.78, '#E8B36B', '#A86A2A');
    c.fillStyle = '#6BC5A6'; c.strokeStyle = '#27876D'; c.lineWidth = 3; c.beginPath(); c.ellipse(545, 180, s*.65, s*.8, 0, 0, TAU); c.fill(); c.stroke();
    txt(c, 'Cube', 130, 300, '#16213E', 15, 'center'); txt(c, 'Sphere', 350, 300, '#16213E', 15, 'center'); txt(c, 'Cylinder', 545, 300, '#16213E', 15, 'center');
    txt(c, 'Volume of a cuboid = length × width × height', 35, 365, '#16213E', 16);
  },
  quiz: [
    { q: 'How many faces does a cube have?', o: ['4', '6', '8', '12'], a: 1, w: 'A cube has six equal square faces.' },
    { q: 'Which solid has no edges or vertices?', o: ['Cube', 'Cylinder', 'Sphere', 'Cuboid'], a: 2, w: 'A sphere has one continuous curved surface.' },
    { q: 'The volume of a cuboid is', o: ['l + w + h', '2(l + w)', 'l × w × h', 'l × h'], a: 2, w: 'Multiply length, width and height to find the volume.' }
  ],
  summary: ['A solid is a three-dimensional shape.', 'A cube has 6 faces, 12 edges and 8 vertices.', 'A sphere has no edges or vertices.', 'Volume measures the space occupied by a solid; cuboid volume = length × width × height.']
},
{
  id: 'coordinates', subject: 'Mathematics', title: 'Coordinate Geometry', blurb: 'Move a point on the x-y plane and read its coordinates.',
  params: {
    x: { label: 'x-coordinate', min: -3, max: 3, step: 1, value: 2 },
    y: { label: 'y-coordinate', min: -3, max: 3, step: 1, value: 2 }
  },
  steps: [
    'A coordinate plane has a horizontal x-axis and a vertical y-axis.',
    'The axes meet at the origin, written as (0, 0).',
    'A point is written as an ordered pair (x, y): move along x first, then y.',
    'Positive and negative values show direction from the origin.'
  ],
  whatif: [
    { label: 'Move to quadrant I', set: { x: 3, y: 2 }, result: 'Both coordinates are positive, so the point is in quadrant I.' },
    { label: 'Move to quadrant III', set: { x: -2, y: -2 }, result: 'Both coordinates are negative, so the point is in quadrant III.' },
    { label: 'Move to origin', set: { x: 0, y: 0 }, result: 'The origin is where the x-axis and y-axis meet.' }
  ],
  init() {},
  draw(c, W, H, T, p) {
    const ox = W/2, oy = H/2, unit = 42;
    c.strokeStyle = '#c8d4e2'; c.lineWidth = 1;
    for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(ox+i*unit,35);c.lineTo(ox+i*unit,H-35);c.stroke();c.beginPath();c.moveTo(35,oy+i*unit);c.lineTo(W-35,oy+i*unit);c.stroke();}
    c.strokeStyle='#16213E';c.lineWidth=3;c.beginPath();c.moveTo(35,oy);c.lineTo(W-30,oy);c.moveTo(ox,H-30);c.lineTo(ox,30);c.stroke();
    const px=ox+p.x*unit,py=oy-p.y*unit;arrow(c,ox,oy,px,py,'#2F5DA8');circ(c,px,py,9,'#F0A500','#16213E');
    txt(c,'x-axis',W-95,oy-12,'#16213E',13);txt(c,'y-axis',ox+12,40,'#16213E',13);
    txt(c,'Point = ('+p.x+', '+p.y+')',35,30,'#16213E',17);
  },
  quiz: [
    { q: 'The origin is', o: ['(1, 1)', '(0, 0)', '(0, 1)', '(-1, 0)'], a: 1, w: 'The origin is the intersection of the two axes: (0, 0).' },
    { q: 'A point with x = -3 and y = 2 lies in', o: ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV'], a: 1, w: 'Negative x and positive y place a point in quadrant II.' },
    { q: 'In the ordered pair (4, -2), the first value gives', o: ['Vertical position', 'Horizontal position', 'Distance from origin only', 'Angle'], a: 1, w: 'The x-coordinate is written first and gives horizontal position.' }
  ],
  summary: ['The x-axis is horizontal and the y-axis is vertical.', 'The origin is (0, 0).', 'Coordinates are written (x, y), with x first and y second.', 'The signs of x and y determine the quadrant.']
},
{
  id: 'triangles', subject: 'Mathematics', title: 'Triangles and Angles', blurb: 'Explore triangle vertices, sides, height and angle properties.',
  params: {},
  steps: [
    'A triangle is a closed polygon with three sides and three vertices.',
    'The interior angles of every triangle add up to 180 degrees.',
    'An altitude is a perpendicular line from a vertex to the opposite side.',
    'The area of a triangle is one-half multiplied by its base and perpendicular height.'
  ],
  whatif: [],
  init() {},
  draw(c, W, H) {
    c.strokeStyle='#2F5DA8';c.lineWidth=5;c.beginPath();c.moveTo(150,300);c.lineTo(540,300);c.lineTo(350,65);c.closePath();c.stroke();
    c.strokeStyle='#E0A34B';c.setLineDash([7,5]);c.beginPath();c.moveTo(350,65);c.lineTo(350,300);c.stroke();c.setLineDash([]);
    circ(c,150,300,7,'#F0A500');circ(c,540,300,7,'#F0A500');circ(c,350,65,7,'#F0A500');
    txt(c,'A',130,325,'#16213E',15);txt(c,'B',545,325,'#16213E',15);txt(c,'C',350,45,'#16213E',15,'center');
    txt(c,'Base',330,330,'#16213E',14,'center');txt(c,'Height',365,190,'#A86A2A',14);
    txt(c,'A + B + C = 180°',35,375,'#16213E',18);
  },
  quiz: [
    { q: 'The sum of the interior angles of a triangle is', o: ['90°', '180°', '270°', '360°'], a: 1, w: 'The three interior angles of every triangle add to 180°.' },
    { q: 'An altitude is', o: ['A curved side', 'A perpendicular height', 'The longest side', 'A vertex'], a: 1, w: 'An altitude is drawn at 90° to the opposite side or its extension.' },
    { q: 'The area of a triangle is', o: ['base × height', '2 × base × height', '½ × base × height', 'base + height'], a: 2, w: 'Area = one-half × base × perpendicular height.' }
  ],
  summary: ['A triangle has three sides, three vertices and three interior angles.', 'The interior angles add up to 180°.', 'An altitude is perpendicular to the opposite side.', 'Triangle area = ½ × base × perpendicular height.']
}
];