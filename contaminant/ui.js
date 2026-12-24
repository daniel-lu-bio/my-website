/* Contaminant: drawing and input. The rules are in engine.js. */
{
  const G = window.Contaminant, $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const board = $('board'), grid = $('grid'), view = $('view'), ctx = view.getContext('2d');
  const film = document.createElement('canvas'), fctx = film.getContext('2d');
  const KEY = 'contaminant';
  let s, shown, tool = 'grow', past = [], best = {}, notes = [], anim = null, cards = true, C = {}, cell = 40, focus = 0, fc = [], seenHints = {};

  // --- saving ---------------------------------------------------------------
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ s, best, seenHints })); } catch (e) { /* private window */ } };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  try { localStorage.setItem('contaminant-found', '1'); } catch (e) { /* the tab just stays hidden */ }

  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // --- text -----------------------------------------------------------------
  const NOTEBOOK = [
    'Lab notebook: all clear.',
    'Lab notebook: media slightly hazy. Probably the light.',
    'Lab notebook: something is off. Checking more often.',
    'Lab notebook: contamination suspected. Who left this open?',
    'Lab notebook: calling a deep clean.',
  ];
  const GOT = {
    coffee: "You're in Gary's coffee. Oat milk and three sugars: 3 more energy.",
    lunch: "You've moved into Gary's lunch. 1 more energy every turn, until someone bins it.",
    phone: "You're on Gary's phone. Everyone gathers round to watch a video, and suspicion drops.",
    cake: 'You got into the birthday cake. Someone goes home sick for 3 turns.',
  };
  const LEFT = {
    coffee: 'Gary put his coffee down on the bench.', lunch: 'Gary left half a tuna sandwich out.',
    phone: 'Gary put his phone down. It goes to the bathroom with him.', cake: "It's somebody's birthday. Gary cut the cake on the bench.",
  };
  const pickNews = () => { const n = s.news || []; delete s.news; return n.map(e => GOT[e.it]); };
  function hint() {
    if (s.status !== 'play') return '';
    const f = G.forecast(s), dying = s.tiles.filter((t, i) => t.d && !f[i].d).length;
    const hits = s.staff.some(p => p.act !== 'look');
    const once = (id, text) => seenHints[id] && seenHints[id] !== s.days + 1 ? '' : (seenHints[id] = s.days + 1, text);
    if (!s.days && s.tiles.filter(t => t.d).length < 2) return "You're the violet speck in the cap seal. You can't move. Tap a tile that touches you to divide into it.";
    if (s.clean <= 1) return dying ? `Deep clean after this turn. ${plural(dying, 'colony').replace('colonys', 'colonies')} won't make it. Hide, thicken up, or go dormant.` : 'Deep clean after this turn. Everything you have will live.';
    if (G.canRise(s)) {
      const c = G.clone(s); G.rise(c);
      if (c.status !== 'play') return 'Enough of your dead are waiting. Rise now and this room is yours.';
    }
    return (!s.days && "Dashed lines show where each scientist goes next. End your turn when you're out of energy.")
      || (s.staff.some(p => p.gary && p.carry) && once('legs', "You're on Gary's bare leg. He'll shed you at his next few stops."))
      || (hits && once('dose', 'That patch is getting a dose. Crosses die. Shields live and build resistance.'))
      || (G.dead(s) && once('dead', 'Your dead left DNA behind, in pink. Rise brings all of it back in one turn.'))
      || (s.staff.some(p => p.carry && !p.gary) && once('carry', "You're on a glove. You'll land wherever that scientist stops next."))
      || (s.alarm > 25 && once('alarm', "They're getting suspicious. Thick colonies near a scientist get noticed. Thin film doesn't."))
      || (s.clean <= 4 && once('deep', 'A deep clean is coming. It reaches everything, so get some cells into hiding or make them dormant.'))
      || (tool === 'sleep' ? 'Tap a colony to make it dormant.' : s.e ? 'Tap an empty tile to divide, or your own to thicken it.' : 'Out of energy. End your turn.');
  }
  function story(ev) {
    const out = [], n = k => ev.filter(e => e.k === k);
    if (n('deep').length) out.push('They scrubbed the whole room with bleach.');
    n('learn').forEach(e => out.push(e.up ? `${G.NAMES[e.kind]} resistance is now ${e.up}.` : `${plural(e.n, 'colony').replace('colonys', 'colonies')} survived ${G.NAMES[e.kind].toLowerCase()} and learned.`));
    n('got').forEach(e => out.push(GOT[e.it]));
    n('left').forEach(e => out.push(LEFT[e.it]));
    if (n('bin').length) out.push(`Somebody binned ${G.ITEMS[n('bin')[0].it].name.replace('Birthday', 'the birthday')}.`);
    if (n('ride').some(e => e.gary)) out.push("Gary's bare legs carried you somewhere new.");
    if (n('ride').some(e => !e.gary)) out.push('A glove carried you somewhere new.');
    if (n('die').length) out.push(`${plural(n('die').length, 'colony').replace('colonys', 'colonies')} died and left DNA.`);
    if (n('alarm').length) out.push("They've seen enough. Deep clean in 2 turns.");
    out.push(NOTEBOOK[Math.min(4, Math.floor(s.alarm / 25))]);
    return out.length > 5 ? [...out.slice(0, 4), out[out.length - 1]] : out;
  }

  // --- panels ---------------------------------------------------------------
  function meter(id, text, pct, hot) {
    const m = $(id); m.querySelector('b').textContent = text;
    m.querySelector('u').style.width = Math.max(0, Math.min(100, pct)) + '%'; m.classList.toggle('hot', !!hot);
  }
  function panels() {
    const st = G.stageOf(s), pc = Math.floor(G.share(s) * 100);
    $('room').textContent = st.name;
    $('sub').textContent = `Lab ${s.loop + 1}, strain ${s.strain}, day ${s.days + 1}`;
    meter('m-share', `${pc}% of ${Math.round(st.goal * 100)}%`, pc);
    $('m-share').querySelector('em').style.left = st.goal * 100 + '%';
    meter('m-alarm', `${s.alarm}%`, s.alarm, s.alarm >= 60);
    meter('m-clean', plural(s.clean, 'turn'), 100 - (s.clean - 1) / st.deep * 100, s.clean <= 2);

    const en = $('energy'); en.replaceChildren(el('span', 'Energy'));
    for (let i = 0; i < Math.max(G.cap(s), s.e); i++) en.append(el('i', '', i < s.e ? 'on' : ''));
    en.append(el('span', `+${G.income(s)} next turn`));

    const busy = !!anim || s.status !== 'play' || !$('card').hidden;
    $('t-grow').setAttribute('aria-pressed', tool === 'grow'); $('t-sleep').setAttribute('aria-pressed', tool === 'sleep');
    $('t-grow').disabled = $('t-sleep').disabled = $('end').disabled = busy;
    $('rise').disabled = busy || !G.canRise(s);
    $('rise').textContent = G.dead(s) ? `Rise ${G.dead(s)} for ${G.riseCost(s)}` : 'Rise';
    $('undo').disabled = busy || !past.length;

    $('res').replaceChildren(...G.KINDS.map(k => {
      const r = el('div', '', 'row'), bars = el('span'), lv = G.level(s, k);
      r.append(el('span', G.NAMES[k]), bars);
      bars.setAttribute('role', 'img'); bars.setAttribute('aria-label', `level ${lv} of 5`);
      G.STEPS.forEach((n, i) => {
        const from = i ? G.STEPS[i - 1] : 0, b = el('i');
        b.style.setProperty('--c', `var(--${k})`);
        b.style.setProperty('--f', Math.max(0, Math.min(1, (s.xp[k] - from) / (n - from))) * 100 + '%'); bars.append(b);
      });
      return r;
    }));
    $('muts').replaceChildren(...s.muts.map(m => {
      const p = el('p'); p.append(el('b', G.MUTATIONS[m].name + '. '), `${G.MUTATIONS[m].good} ${G.MUTATIONS[m].bad}`); return p;
    }));
    $('hint').textContent = hint();
    $('log').replaceChildren(...notes.map(t => el('li', t)));
  }

  function card(title, text, build) {
    const box = el('div'); const h = el('h2', title); h.tabIndex = -1;
    box.append(h, ...[].concat(text).map(t => el('p', t)));
    build(box); $('card').replaceChildren(box); $('card').hidden = false; grid.inert = true;
    if (cards) h.focus({ preventScroll: true });
  }
  const button = (text, run) => { const b = el('button', text, 'main go'); b.onclick = run; return b; };
  const close = () => { $('card').hidden = true; grid.inert = false; };

  function screens() {
    if (s.status === 'won') {
      const next = G.STAGES[s.stage + 1].name.toLowerCase();
      card(s.stage ? 'The incubator is yours' : 'The flask is yours', [
        s.stage ? 'Every shelf looks normal. Someone opens the door, takes out a tray, and carries you across the room.' : 'It still looks clear from the outside. Someone puts it back in the incubator.',
        `You mutate on the way to ${next}. Every change costs something.`], box => {
        const pick = el('div', '', 'pick');
        s.offer.forEach(m => {
          const b = el('button'), M = G.MUTATIONS[m];
          b.append(el('b', M.name), M.good, el('small', M.bad));
          b.onclick = () => { G.choose(s, m); fresh([`You're in ${next}. It's bigger, and there are more of them.`]); if (s.stage === 1 && !s.loop) meetGary(); };
          pick.append(b);
        });
        box.append(pick);
      });
    } else if (s.status === 'lost') {
      card('They cleaned you out', ['Lab notebook: contamination resolved.', 'One cell made it, in a seam nobody checks. It remembers every dose it survived.'],
        box => box.append(button(`Come back as strain ${s.strain + 1}`, () => { G.retry(s); fresh(['They think they won.']); })));
    } else if (s.status === 'done') {
      if (!best.days || (!s.loop && s.days < best.days)) best.days = best.days && s.loop ? best.days : s.days;
      best.labs = Math.max(best.labs || 0, s.loop + 1); save();
      card('The lab is yours', [
        `It took ${plural(s.days, 'day')} and ${plural(s.strain, 'strain')}. They close the building and send everyone home.`,
        'One of them forgets to change their shoes. The next lab is stricter, and you lose one level of each resistance on the way.',
        `Most labs taken: ${best.labs}.`],
        box => box.append(button(`Take lab ${s.loop + 2}`, () => { G.nextLab(s); fresh(['New lab. Stronger doses.']); })));
    }
  }
  function meetGary() {
    card('Everyone here is spotless. Except Gary.', [
      "Shorts. Flip-flops. That's his tuna sandwich, warming in the incubator.",
      "He never cleans and never notices you. Even thin film sticks to his bare legs, and he sheds it for 3 stops. He leaves food, coffee and his phone lying around, so get to them before someone tidies up."],
      box => {
        const pic = el('div', '', 'gary'); pic.innerHTML = GARY; box.prepend(pic);
        box.append(button('Thank you, Gary', () => { close(); refresh(); }));
      });
    panels();
  }
  const GARY = `<svg viewBox="0 0 120 170" role="img" aria-label="Gary, in a Hawaiian shirt, shorts and flip-flops, holding a coffee and a sandwich">
    <ellipse cx="60" cy="162" rx="40" ry="5" fill="#000" opacity=".15"/>
    <path d="M47 112v42M73 112v42" stroke="#eebf9b" stroke-width="13" stroke-linecap="round"/>
    <path d="M45 128l4 3M50 137l-5 3M71 131l5 3M75 142l-5 2" stroke="#7a4a2d" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M36 160h22M62 160h22" stroke="#1c9a8b" stroke-width="6" stroke-linecap="round"/><path d="M41 156l6-6 7 6M66 156l7-6 6 6" fill="none" stroke="#12675d" stroke-width="3"/>
    <path d="M37 96h46l3 30H63l-3-14-3 14H34z" fill="#c9a263"/><path d="M60 98v14" stroke="#9c7a42" stroke-width="2"/>
    <path d="M38 64L22 88l12 6M82 64l17 20-11 8" fill="none" stroke="#eebf9b" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M42 54h36l13 17-10 9-2 22H41l-2-22-10-9z" fill="#e8483f"/>
    <g fill="#ffd34d"><circle cx="48" cy="69" r="4"/><circle cx="70" cy="64" r="4"/><circle cx="58" cy="83" r="4"/><circle cx="74" cy="90" r="4"/><circle cx="46" cy="94" r="3.5"/></g>
    <path d="M52 54l8 11 8-11z" fill="#eebf9b"/>
    <circle cx="60" cy="34" r="20" fill="#f3c9a6"/><path d="M39 33c-1-20 14-24 24-22 13 1 19 11 17 22-6-3-7-9-9-11-9 5-22 3-27 2-1 4-2 7-5 9z" fill="#8a4b22"/>
    <circle cx="53" cy="35" r="2.4" fill="#2a1233"/><circle cx="68" cy="35" r="2.4" fill="#2a1233"/><path d="M52 43c4 6 12 6 16 0z" fill="#fff" stroke="#8a3b2d" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M47 18c4-6 22-6 27 0" fill="none" stroke="#4a9fe0" stroke-width="5" stroke-linecap="round"/>
    <path d="M27 84h17v13a6 6 0 0 1-6 6h-5a6 6 0 0 1-6-6z" fill="#fff" stroke="#6b4a68" stroke-width="2"/><path d="M29 88h13" stroke="#7a4a2d" stroke-width="4"/><path d="M32 79c-3-4 3-5 0-9M39 79c-3-4 3-5 0-9" fill="none" stroke="#6b4a68" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M80 95l20-13 4 16z" fill="#f2d7a0" stroke="#a9773a" stroke-width="2" stroke-linejoin="round"/><path d="M82 96l21-1" stroke="#4da34a" stroke-width="3"/>
  </svg>`;
  function intro() {
    card('Contaminant', [
      "You're one microbe in a clean lab. You can't move, you can't fight, and everyone here is looking for you.",
      'So go slowly. Spread where nobody looks, let them kill part of you, and learn from what lives. Take the flask, then the incubator, then the lab.'],
      box => box.append(button('Get in', () => { close(); refresh(); $('grid').querySelector('[tabindex="0"]')?.focus({ preventScroll: true }); })));
  }

  // --- board buttons --------------------------------------------------------
  function describe(i) {
    const t = s.tiles[i], c = G.cost(s, tool, i), bits = [`Row ${(i / s.w | 0) + 1}, column ${i % s.w + 1}`, { wet: 'wet', dry: 'dry', hide: 'hiding place', desk: "Gary's desk" }[t.t]];
    if (t.it) bits.push(`${G.ITEMS[t.it].name}. ${G.ITEMS[t.it].does}`);
    bits.push(t.s ? 'dormant' : t.d ? `your colony, thickness ${t.d}` : t.r ? 'DNA remains' : 'empty');
    s.staff.forEach(p => { if (p.out) return; if (p.pos === i) bits.push(p.gary ? 'Gary is here' : 'a scientist is here'); if (p.next === i) bits.push(p.gary ? "Gary's next stop" : `next stop, ${p.act === 'look' ? 'looking' : G.NAMES[p.act]}`); });
    if (t.d && !t.s && !fc[i].d) bits.push('will die this turn');
    else if (t.d && fc[i].d < t.d) bits.push('will survive a dose');
    if (c !== null) bits.push(`costs ${c}`);
    return bits.join(', ');
  }
  function buildGrid() {
    grid.style.gridTemplateColumns = `repeat(${s.w}, 1fr)`;
    grid.style.aspectRatio = `${s.w} / ${s.h}`;
    board.style.maxWidth = `min(100%, ${s.w * 70}px, calc((100vh - 190px) * ${s.w / s.h}))`;
    board.style.minWidth = `min(100%, ${s.w * 42}px)`;
    focus = Math.max(0, s.tiles.findIndex(t => t.d));
    grid.replaceChildren(...s.tiles.map((t, i) => {
      if (t.t === 'wall') return el('span');
      const b = el('button'); b.dataset.i = i; b.tabIndex = i === focus ? 0 : -1; return b;
    }));
    resize();
  }
  const tileBtn = i => grid.querySelector(`[data-i="${i}"]`);
  function refresh() {
    fc = G.forecast(s);
    grid.querySelectorAll('button').forEach(b => {
      const c = G.cost(s, tool, +b.dataset.i);
      b.setAttribute('aria-label', describe(+b.dataset.i)); b.setAttribute('aria-disabled', c === null || c > s.e);
    });
    panels(); draw(performance.now());
  }
  function fresh(lines) { close(); tool = 'grow'; past = []; notes = lines || []; shown = s; buildGrid(); refresh(); save(); }

  function tap(i) {
    if (anim || s.status !== 'play') return;
    const before = G.clone(s), use = tool === 'sleep' && !s.tiles[i].d ? 'grow' : tool;
    if (!G.act(s, use, i)) {
      const c = G.cost(s, use, i);
      notes = [c !== null ? `That costs ${c} and you have ${s.e}.` : s.tiles[i].d ? "That colony can't get any thicker." : s.tiles[i].it ? `${G.ITEMS[s.tiles[i].it].name}. ${G.ITEMS[s.tiles[i].it].does} You can't reach it yet.` : "You can't reach that. You only spread to tiles you touch."];
      panels(); return;
    }
    past.push(before); pop(i); const got = pickNews(); if (got.length) notes = got; after();
  }
  function after() { shown = s; refresh(); save(); if (s.status !== 'play') { past = []; screens(); panels(); } }
  function endTurn() {
    if (anim || s.status !== 'play' || !$('card').hidden) return;
    const before = G.clone(s), ev = G.end(s);
    past = []; notes = story(ev); save();
    const finish = () => { anim = null; shown = s; after(); };
    if (still.matches) return finish();
    shown = before; anim = { from: performance.now(), ev, finish, deep: ev.some(e => e.k === 'deep'), time: ev.some(e => e.k === 'deep') ? 1150 : 800 };
    $('end').disabled = true;
    ev.filter(e => e.k === 'ride').forEach(e => e.i !== undefined && setTimeout(() => pop(e.i), 800));
    loop();
  }

  // --- drawing --------------------------------------------------------------
  const VARS = ['glass', 'rim', 'wet', 'dry', 'hide', 'film', 'cell', 'ghost', 'drug', 'wipe', 'uv', 'bleach', 'coat', 'text', 'bg', 'desk'];
  function colours() {
    const probe = el('i'); probe.style.display = 'none'; document.body.append(probe);
    VARS.forEach(v => { probe.style.color = `var(--${v})`; C[v] = getComputedStyle(probe).color; }); probe.remove();
  }
  function resize() {
    const r = grid.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
    if (!r.width) return;
    cell = r.width / s.w;
    for (const c of [view, film]) { c.width = Math.round(r.width * dpr); c.height = Math.round(cell * s.h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }
  const pops = new Map(), pop = i => { pops.set(i, performance.now()); loop(); };
  const at = i => [(i % s.w + 0.5) * cell, ((i / s.w | 0) + 0.5) * cell];
  const noise = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

  function ground() {
    const T = shown.tiles, R = cell * 0.26;
    // One glass outline round every tile gives the room its shape.
    for (const [grow, col] of [[0.07, C.rim], [0.03, C.glass]]) {
      ctx.fillStyle = col;
      T.forEach((t, i) => {
        if (t.t === 'wall') return;
        const [x, y] = at(i), g = cell * (0.43 + grow);
        rr(ctx, x - g, y - g, g * 2, g * 2, R); ctx.fill();
        if (i % s.w < s.w - 1 && T[i + 1].t !== 'wall') ctx.fillRect(x, y - g, cell, g * 2);
        if (i + s.w < T.length && T[i + s.w].t !== 'wall') ctx.fillRect(x - g, y, g * 2, cell);
        if (i % s.w < s.w - 1 && i + s.w + 1 < T.length && [1, s.w, s.w + 1].every(d => T[i + d].t !== 'wall')) ctx.fillRect(x, y, cell, cell);
      });
    }
    T.forEach((t, i) => {
      if (t.t === 'wall') return;
      const [x, y] = at(i), g = cell * 0.45;
      ctx.fillStyle = C[t.t]; rr(ctx, x - g, y - g, g * 2, g * 2, R * 0.8); ctx.fill();
      if (t.t === 'hide') {
        ctx.strokeStyle = C.rim; ctx.lineWidth = Math.max(1.5, cell * 0.045); ctx.lineCap = 'round';
        for (const k of [-0.2, 0, 0.2]) { ctx.beginPath(); ctx.moveTo(x + k * cell, y - cell * 0.24); ctx.lineTo(x + k * cell, y + cell * 0.24); ctx.stroke(); }
      } else if (t.t === 'desk') {
        ctx.globalAlpha = 0.35; ctx.strokeStyle = C.hide; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
        for (const k of [-0.2, 0.05, 0.28]) { ctx.beginPath(); ctx.moveTo(x - cell * 0.34, y + k * cell); ctx.quadraticCurveTo(x, y + (k + 0.07) * cell, x + cell * 0.34, y + k * cell); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else if (t.t === 'wet') {
        ctx.globalAlpha = 0.45; ctx.strokeStyle = C.glass; ctx.lineWidth = cell * 0.05; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(x, y, cell * 0.33, Math.PI * 1.08, Math.PI * 1.38); ctx.stroke(); ctx.globalAlpha = 1;
      }
    });
  }

  // Gary's things, drawn about half a tile wide. They sit in the corner once you've moved in.
  function mess(now) {
    shown.tiles.forEach((t, i) => {
      if (!t.it) return;
      const [x, y] = at(i), side = t.d || (!anim && s.staff.some(p => !p.out && p.next === i)), k = side ? 0.62 : 1, u = cell * 0.5 * k;
      ctx.save(); ctx.translate(x + (side ? cell * 0.22 : 0), y - (side ? cell * 0.22 : cell * 0.02)); ctx.scale(u, u);
      ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = 0.07; ctx.strokeStyle = '#4b2a3c';
      const shape = (col, pts) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([a, b], n) => ctx[n ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fill(); ctx.stroke(); };
      ctx.fillStyle = 'rgb(30 0 40 / 0.18)'; ctx.beginPath(); ctx.ellipse(0.03, 0.47, 0.55, 0.12, 0, 0, 7); ctx.fill();
      if (t.it === 'coffee') {
        ctx.beginPath(); ctx.arc(0.36, 0.1, 0.19, -1.4, 1.5); ctx.lineWidth = 0.11; ctx.stroke(); ctx.lineWidth = 0.07;
        shape('#fff', [[-0.38, -0.18], [0.36, -0.18], [0.28, 0.46], [-0.3, 0.46]]);
        ctx.fillStyle = '#e8483f'; ctx.fillRect(-0.3, 0.08, 0.6, 0.14);
        ctx.fillStyle = '#7a4a2d'; ctx.beginPath(); ctx.ellipse(-0.01, -0.18, 0.37, 0.12, 0, 0, 7); ctx.fill(); ctx.stroke();
        const w = still.matches ? 0 : Math.sin(now / 500 + i) * 0.06; ctx.globalAlpha = 0.6;
        for (const a of [-0.14, 0.12]) { ctx.beginPath(); ctx.moveTo(a, -0.38); ctx.quadraticCurveTo(a + 0.1 + w, -0.52, a, -0.64); ctx.stroke(); }
      } else if (t.it === 'lunch') {
        shape('#f2d7a0', [[-0.56, 0.4], [0.5, 0.4], [0.06, -0.42]]);
        shape('#5fb356', [[-0.58, 0.28], [0.54, 0.28], [0.56, 0.38], [-0.6, 0.38]]);
        shape('#e8c68a', [[-0.56, 0.4], [0.52, 0.4], [0.5, 0.54], [-0.54, 0.54]]);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0.05, -0.12, 0.07, 0, 7); ctx.arc(-0.12, 0.1, 0.05, 0, 7); ctx.fill();
      } else if (t.it === 'phone') {
        ctx.rotate(0.22); ctx.fillStyle = '#20142b'; rr(ctx, -0.3, -0.54, 0.6, 1.06, 0.1); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#74d0ff'; ctx.fillRect(-0.22, -0.42, 0.44, 0.8); shape('#fff', [[-0.09, -0.16], [0.14, -0.02], [-0.09, 0.12]]);
      } else {
        shape('#ffd9e6', [[-0.5, -0.02], [0.5, -0.02], [0.5, 0.46], [-0.5, 0.46]]); ctx.fillStyle = '#e8483f'; ctx.fillRect(-0.46, 0.18, 0.92, 0.09);
        ctx.fillStyle = '#fff'; for (const a of [-0.36, -0.12, 0.12, 0.36]) { ctx.beginPath(); ctx.arc(a, 0.02, 0.13, 0, 3.15); ctx.fill(); }
        for (const a of [-0.25, 0, 0.25]) { ctx.beginPath(); ctx.moveTo(a, -0.05); ctx.lineTo(a, -0.32); ctx.stroke(); ctx.fillStyle = '#ffb52e'; ctx.beginPath(); ctx.ellipse(a, -0.44, 0.06, 0.1, 0, 0, 7); ctx.fill(); }
      }
      ctx.restore();
    });
  }

  function doses() {
    // Where the next treatments land, and what they do to you.
    const deep = s.clean <= 1, P = new Map();
    s.staff.forEach(p => G.zone(s, p.act, p.next).forEach(z => {
      const o = P.get(z.i); if (!o || o.p < z.p) P.set(z.i, { p: z.p, k: p.act }); }));
    if (deep) G.deepZone(s).forEach(z => { if (!P.has(z.i)) P.set(z.i, { p: z.p, k: 'bleach' }); });
    P.forEach(({ p, k }, i) => {
      const [x, y] = at(i), g = cell * 0.45;
      ctx.save(); rr(ctx, x - g, y - g, g * 2, g * 2, cell * 0.2); ctx.clip();
      ctx.strokeStyle = C[k]; ctx.globalAlpha = 0.42; ctx.lineWidth = cell * 0.06;
      for (let d = -2; d < 3; d++) { ctx.beginPath(); ctx.moveTo(x + d * cell * 0.24 - g, y + g); ctx.lineTo(x + d * cell * 0.24 + g, y - g); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = C[k]; ctx.lineWidth = 2; rr(ctx, x - g, y - g, g * 2, g * 2, cell * 0.2); ctx.stroke();
    });
    return P;
  }
  function badges(P) {
    const f = Math.max(12, cell * 0.25);
    P.forEach(({ p, k }, i) => {
      const [x, y] = at(i), t = s.tiles[i], g = cell * 0.45, r = f * 0.66;
      const bx = x - g + r * 0.85, by = y - g + r * 0.85;
      ctx.fillStyle = C[k]; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
      ctx.fillStyle = C.bg; ctx.font = `700 ${f}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p, bx, by + f * 0.06);
      if (!t.d || t.s) return;
      const cx = x + g - r * 0.85, cy = y + g - r * 0.85, a = r * 0.45, dies = !fc[i].d;
      ctx.fillStyle = dies ? C.bleach : C.text; ctx.strokeStyle = C.bg; ctx.lineWidth = Math.max(1.8, r * 0.26); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (dies) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx - a, cy - a); ctx.lineTo(cx + a, cy + a); ctx.moveTo(cx + a, cy - a); ctx.lineTo(cx - a, cy + a); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.9, cy - r * 0.6); ctx.quadraticCurveTo(cx + r, cy + r * 0.6, cx, cy + r * 1.1);
        ctx.quadraticCurveTo(cx - r, cy + r * 0.6, cx - r * 0.9, cy - r * 0.6); ctx.closePath(); ctx.fill();
      }
    });
  }

  function colony(now) {
    const T = shown.tiles, live = t => t && t.d > 0 && !t.s;
    // Film: one shape per thickness, laid over each other, so neighbours run together.
    [1, 2, 3].forEach(d => {
      fctx.clearRect(0, 0, view.width, view.height); fctx.fillStyle = C.film; let any = false;
      T.forEach((t, i) => {
        if (!live(t) || t.d < d) return; any = true;
        const [x, y] = at(i), born = pops.has(i) ? Math.min(1, (now - pops.get(i)) / 260) : 1;
        const g = cell * (0.41 - d * 0.03) * (still.matches ? 1 : 0.5 + 0.5 * born);
        fctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const a = k / 24 * Math.PI * 2, w = still.matches ? 0 : Math.sin(now / 900 + i * 1.7 + a * 3) * 0.035;
          const r = g * (1 + w + (noise(i * 31 + k % 24) - 0.5) * 0.12);
          fctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        fctx.fill();
        for (const n of [1, s.w]) {
          const u = T[i + n]; if (n === 1 && i % s.w === s.w - 1) continue;
          if (live(u) && u.d >= d) { const [X, Y] = at(i + n), b = cell * (0.24 - d * 0.03);
            n === 1 ? fctx.fillRect(x, y - b, X - x, b * 2) : fctx.fillRect(x - b, y, b * 2, Y - y); }
        }
      });
      if (any) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = [0, 0.42, 0.45, 0.6][d]; ctx.drawImage(film, 0, 0); ctx.restore(); }
    });
    T.forEach((t, i) => {
      const [x, y] = at(i);
      if (t.r) {                                  // the dead: open pink rings
        ctx.strokeStyle = C.ghost; ctx.lineWidth = Math.max(1.5, cell * 0.04);
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + (noise(i * 7 + k) - 0.5) * cell * 0.5, y + (noise(i * 13 + k) - 0.5) * cell * 0.5, cell * 0.075, 0.5, 6); ctx.stroke(); }
      }
      if (!t.d) return;
      if (t.s) {                                  // dormant: one hard shell, eyes shut
        ctx.fillStyle = C.cell; ctx.beginPath(); ctx.ellipse(x, y, cell * 0.27, cell * 0.2, -0.3, 0, 7); ctx.fill();
        ctx.strokeStyle = C.film; ctx.lineWidth = cell * 0.06; ctx.stroke();
        ctx.strokeStyle = C.glass; ctx.lineWidth = Math.max(1.4, cell * 0.035);
        for (const k of [-0.09, 0.09]) { ctx.beginPath(); ctx.arc(x + k * cell, y - cell * 0.02, cell * 0.05, 0.2, 2.9); ctx.stroke(); }
        return;
      }
      ctx.fillStyle = C.cell;
      for (let k = 0; k < [0, 3, 7, 13][t.d]; k++) {
        const a = noise(i * 17 + k) * 6.28, r = Math.sqrt(noise(i * 23 + k)) * cell * 0.3, w = still.matches ? 0 : Math.sin(now / 700 + k * 2 + i) * cell * 0.012;
        ctx.globalAlpha = 0.75; ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * r + w, y + Math.sin(a) * r - w, cell * 0.075, cell * 0.045, a * 3, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t.d > 1) {                              // thick colonies keep an eye on the nearest scientist
        let near = shown.staff[0]; shown.staff.forEach(p => { if (!p.out && !p.gary && dist(p.pos, i) < dist(near.pos, i)) near = p; });
        const [nx, ny] = at(near.pos), a = Math.atan2(ny - y, nx - x), e = cell * (t.d === 3 ? 0.105 : 0.085);
        const shut = !still.matches && (now / 1000 + i * 0.73) % 5 < 0.12;
        for (const k of [-1, 1]) {
          const ex = x + k * e * 1.15;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, y, e, shut ? e * 0.15 : e, 0, 0, 7); ctx.fill();
          if (!shut) { ctx.fillStyle = '#2a0b45'; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * e * 0.42, y + Math.sin(a) * e * 0.42, e * 0.52, 0, 7); ctx.fill(); }
        }
      }
    });
  }
  const dist = (a, b) => Math.hypot(a % s.w - b % s.w, (a / s.w | 0) - (b / s.w | 0));

  function reachable() {
    if (anim || s.status !== 'play' || tool !== 'grow') return;
    s.tiles.forEach((t, i) => {
      const c = G.cost(s, 'grow', i); if (t.d || c === null || c > s.e) return;
      let [x, y] = at(i); ctx.strokeStyle = C.film; ctx.lineWidth = Math.max(1.5, cell * 0.04); ctx.lineCap = 'round';
      const a = cell * (t.it ? 0.055 : 0.08); if (t.it) y += cell * 0.36;
      for (const o of c > 1 ? [-0.12, 0.12] : [0]) { ctx.beginPath(); ctx.moveTo(x + o * cell - a, y); ctx.lineTo(x + o * cell + a, y); ctx.moveTo(x + o * cell, y - a); ctx.lineTo(x + o * cell, y + a); ctx.stroke(); }
    });
  }

  const HAIR = ['#5b3420', '#23182b', '#b4622d'];
  function people(k) {
    if (!anim) s.staff.forEach(p => {
      if (p.out) return;
      const [x, y] = at(p.pos), [X, Y] = at(p.next), c = p.gary ? '#e8483f' : p.act === 'look' ? C.text : C[p.act];
      ctx.strokeStyle = c; ctx.lineWidth = Math.max(2, cell * 0.05); ctx.setLineDash([cell * 0.12, cell * 0.12]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X, Y); ctx.stroke(); ctx.setLineDash([]);
      // Next stop: an eye when they only look, a ring when they treat.
      ctx.fillStyle = C.glass; ctx.beginPath();
      if (p.gary) {                                    // two flip-flop prints: he isn't looking at anything
        ctx.fillStyle = c; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(X + d * cell * 0.09, Y + d * cell * 0.05, cell * 0.06, cell * 0.12, 0, 0, 7); ctx.fill(); }
      } else if (p.act === 'look') { ctx.ellipse(X, Y, cell * 0.23, cell * 0.14, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X, Y, cell * 0.07, 0, 7); ctx.fill(); }
      else { ctx.arc(X, Y, cell * 0.13, 0, 7); ctx.fill(); ctx.stroke(); }
    });
    shown.staff.forEach((p, n) => {
      if (p.out) return;
      let [x, y] = at(p.pos), a = 0; const [X, Y] = at(p.next); a = Math.atan2(Y - y, X - x);
      const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      if (anim) { x += (X - x) * e; y += (Y - y) * e; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); const u = cell * 0.5;
      ctx.fillStyle = 'rgb(30 0 40 / 0.22)'; ctx.beginPath(); ctx.ellipse(-u * 0.04, u * 0.1, u * 0.42, u * 0.64, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C.rim; ctx.lineWidth = Math.max(1, u * 0.05);
      const swing = anim ? Math.sin(k * 18) * 0.12 : 0;
      if (p.gary) { gary(u, swing, p.carry); ctx.restore(); return; }
      for (const d of [-1, 1]) {                       // sleeves and blue gloves
        ctx.fillStyle = C.coat; ctx.beginPath(); ctx.ellipse(u * (0.22 + d * swing), d * u * 0.46, u * 0.26, u * 0.14, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4a9fe0'; ctx.beginPath(); ctx.arc(u * (0.5 + d * swing), d * u * 0.44, u * 0.14, 0, 7); ctx.fill();
      }
      ctx.fillStyle = C.coat; ctx.beginPath(); ctx.ellipse(0, 0, u * 0.34, u * 0.58, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = HAIR[n % 3]; ctx.beginPath(); ctx.arc(0, 0, u * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = '#f0c9a8'; ctx.beginPath(); ctx.arc(u * 0.05, 0, u * 0.27, -0.95, 0.95); ctx.fill();
      ctx.strokeStyle = '#1f2b46'; ctx.lineWidth = u * 0.09; ctx.beginPath(); ctx.arc(0, 0, u * 0.28, -0.7, 0.7); ctx.stroke();   // goggles
      if (p.carry) { ctx.fillStyle = C.film; [[0.52, 0.38], [0.6, 0.5], [0.44, 0.54]].forEach(([q, w]) => { ctx.beginPath(); ctx.arc(u * q, u * w, u * 0.075, 0, 7); ctx.fill(); }); }
      ctx.restore();
    });
  }

  function gary(u, swing, carry) {                     // from above: bare legs, flip-flops, loud shirt
    for (const d of [-1, 1]) {
      const f = d * swing * u;
      ctx.lineCap = 'round'; ctx.strokeStyle = '#1c9a8b'; ctx.lineWidth = u * 0.24; ctx.beginPath(); ctx.moveTo(u * 0.5 + f, d * u * 0.24); ctx.lineTo(u * 0.78 + f, d * u * 0.24); ctx.stroke();
      ctx.strokeStyle = '#eebf9b'; ctx.lineWidth = u * 0.17; ctx.beginPath(); ctx.moveTo(u * 0.1, d * u * 0.22); ctx.lineTo(u * 0.68 + f, d * u * 0.24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, d * u * 0.5); ctx.lineTo(u * 0.3 - f, d * u * 0.62); ctx.stroke();
      if (carry) { ctx.fillStyle = C.film; for (const q of [0.42, 0.56, 0.68]) { ctx.beginPath(); ctx.arc(u * q + f, d * u * (0.2 + q * 0.08), u * 0.075, 0, 7); ctx.fill(); } }
    }
    ctx.fillStyle = '#e8483f'; ctx.beginPath(); ctx.ellipse(0, 0, u * 0.36, u * 0.58, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd34d'; [[-0.2, -0.32], [0.1, -0.42], [-0.22, 0.28], [0.12, 0.42]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(u * a, u * b, u * 0.08, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#8a4b22'; ctx.beginPath(); ctx.arc(0, 0, u * 0.29, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0c9a8'; ctx.beginPath(); ctx.arc(u * 0.05, 0, u * 0.26, -0.9, 0.9); ctx.fill();
  }

  function flash(k) {
    if (!anim || k <= 0) return;
    ctx.globalAlpha = Math.sin(Math.min(1, k) * Math.PI) * 0.75;
    anim.ev.filter(e => e.k === 'walk' && e.act !== 'look').forEach(e => {
      ctx.fillStyle = C[e.act]; e.cells.forEach(i => { const [x, y] = at(i); rr(ctx, x - cell * 0.45, y - cell * 0.45, cell * 0.9, cell * 0.9, cell * 0.2); ctx.fill(); });
    });
    if (anim.deep) { ctx.fillStyle = C.bleach; const h = Math.min(1, k * 1.2) * cell * s.h; s.tiles.forEach((t, i) => { const [x, y] = at(i); if (t.t !== 'wall' && y < h) ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell); }); }
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    if (!s || !shown || shown.tiles.length !== s.tiles.length) return;
    const el = anim ? now - anim.from : 0, walk = anim ? Math.min(1, el / 480) : 1;
    ctx.clearRect(0, 0, view.width, view.height);
    ground();
    const P = anim || s.status !== 'play' ? null : doses();
    colony(now); mess(now); reachable(); people(walk);
    if (P) badges(P);
    if (anim) flash((el - 480) / (anim.time - 480));
    if (anim && el >= anim.time) anim.finish();
  }
  let ticking = false;
  function loop() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function step(now) {
      draw(now);
      if (!document.hidden && (anim || !still.matches)) requestAnimationFrame(step); else ticking = false;
    });
  }

  // --- input ----------------------------------------------------------------
  grid.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { move(+b.dataset.i, false); tap(+b.dataset.i); } });
  function move(i, go = true) { const b = tileBtn(i); if (!b) return; const old = tileBtn(focus); if (old) old.tabIndex = -1; focus = i; b.tabIndex = 0; if (go) b.focus(); }
  grid.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
    e.preventDefault(); let x = focus % s.w, y = focus / s.w | 0;
    for (;;) { x += d[0]; y += d[1]; if (x < 0 || y < 0 || x >= s.w || y >= s.h) return; if (tileBtn(y * s.w + x)) return move(y * s.w + x); }
  });
  const setTool = t => { tool = t; refresh(); };
  const undo = () => { if (past.length && !anim) { s = past.pop(); shown = s; refresh(); save(); } };
  const rise = () => {
    if (anim || !G.canRise(s) || !$('card').hidden) return;
    past.push(G.clone(s)); const up = s.tiles.map((t, i) => t.r ? i : -1).filter(i => i >= 0);
    G.rise(s); up.forEach(pop); notes = [`${plural(up.length, 'colony').replace('colonys', 'colonies')} came back at once. Somebody will notice.`, ...pickNews()]; after();
  };
  $('t-grow').onclick = () => setTool('grow'); $('t-sleep').onclick = () => setTool('sleep');
  $('rise').onclick = rise; $('undo').onclick = undo; $('end').onclick = endTurn;
  let sure = 0;
  $('reset').onclick = () => {
    if (!sure) { $('reset').textContent = 'Lose this lab and start over?'; sure = setTimeout(() => { sure = 0; $('reset').textContent = 'Start over'; }, 4000); return; }
    clearTimeout(sure); sure = 0; $('reset').textContent = 'Start over'; anim = null; seenHints = {};
    s = G.create(Date.now()); fresh(); intro(); panels();
  };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !$('card').hidden) return;
    const f = { g: () => setTool('grow'), s: () => setTool('sleep'), r: rise, u: undo, e: endTurn }[e.key.toLowerCase()]; if (f) f();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });
  still.addEventListener('change', loop);
  const recolour = () => { colours(); draw(performance.now()); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour);
  const themes = new MutationObserver(recolour); themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // --- start ----------------------------------------------------------------
  colours();
  const old = load();
  if (old && old.s && old.s.v === 1) { s = old.s; best = old.best || {}; seenHints = old.seenHints || {}; fresh(s.status === 'play' ? ['Still here. Nobody noticed.'] : []); if (s.status !== 'play') { screens(); panels(); } }
  else { s = G.create(Date.now()); cards = false; fresh(); intro(); cards = true; panels(); }
  const sizes = new ResizeObserver(resize); sizes.observe(grid);
  loop();
}
