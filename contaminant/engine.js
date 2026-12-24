/* Contaminant: the rules. No drawing here, so the game can be tested without a browser.
   Everything is worked out one turn ahead: scientists choose their next stop, then you play, then they act. */
(function (root) {
  const KINDS = ['drug', 'wipe', 'uv', 'bleach'];
  const NAMES = { drug: 'Antibiotic', wipe: 'Ethanol', uv: 'UV', bleach: 'Bleach' };
  const STEPS = [2, 5, 9, 14, 20];           // doses survived to reach resistance 1 to 5

  // ~ wet   . dry   o hiding place   # nothing there   capital S = wet, and where you start
  // d Gary's desk   c, l, p = the desk with his coffee, lunch or phone on it   L = lunch on a dry tile
  const STAGES = [
    { id: 'flask', name: 'The flask', goal: 0.7, power: 2, deep: 14, staff: 1, kinds: ['drug'],
      map: ['##So##', '##..##', '#....#', '~~~~~~', '~~~~~~', '#~~~~#'] },
    { id: 'incubator', name: 'The incubator', goal: 0.65, power: 3, deep: 13, staff: 2, gary: true, kinds: ['drug', 'wipe'],
      map: ['o.....o', '.SS.~~.', '.SS.~~.', '.......', '.~~.~~.', '.~~.~~L', '...o...', '~~~~~~~'] },
    { id: 'lab', name: 'The lab', goal: 0.6, power: 4, deep: 12, staff: 3, gary: true, kinds: ['drug', 'wipe', 'uv'],
      map: ['o..~~..o', '.~~..~~.', '.~~..~~.', '...##...', '.SS##~~.', '.SS..~~.', '....o...', '.~~..dcd', 'o..~~lpd'] },
  ];

  // Things that should never be in a lab. All of them are Gary's.
  const ITEMS = {
    coffee: { name: "Gary's coffee", does: 'Reach it for 3 energy.' },
    lunch:  { name: "Gary's lunch", does: 'Live in it for 1 more energy every turn.' },
    phone:  { name: "Gary's phone", does: 'Reach it and everyone gathers round a video. Suspicion drops by 25.' },
    cake:   { name: 'Birthday cake', does: 'Reach it and a scientist goes home sick for 3 turns.' },
  };

  const MUTATIONS = {
    slime:   { name: 'Slime coat', good: 'Thick colonies look one step thinner to scientists.', bad: 'You can store 3 less energy.' },
    sticky:  { name: 'Sticky wall', good: 'Gloves pick you up from thin film too.', bad: 'Antibiotic hits 1 harder.' },
    sleeper: { name: 'Light sleeper', good: 'Going dormant is free.', bad: 'Waking costs 2.' },
    scav:    { name: 'Scavenger', good: 'The dead rise at thickness 2.', bad: 'Rising costs 2 more.' },
    fast:    { name: 'Fast divider', good: '1 more energy every turn.', bad: 'Suspicion fades half as fast.' },
    dry:     { name: 'Drought proof', good: 'Dry tiles cost 1 to enter.', bad: 'Dry tiles stop at thickness 2.' },
    reach:   { name: 'Long pili', good: 'Divide across a gap of one tile, for 1 more energy.', bad: 'UV hits 1 harder.' },
    swap:    { name: 'Gene swap', good: 'Surviving a dose also teaches your weakest resistance.', bad: 'Bleach hits 1 harder.' },
  };

  // Small seeded generator, kept in the state so a saved game continues the same way.
  function rnd(s) {
    s.seed = (s.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const has = (s, m) => s.muts.includes(m);
  const live = t => t.d > 0 && !t.s;
  const cheb = (s, a, b) => Math.max(Math.abs(a % s.w - b % s.w), Math.abs((a / s.w | 0) - (b / s.w | 0)));
  const manh = (s, a, b) => Math.abs(a % s.w - b % s.w) + Math.abs((a / s.w | 0) - (b / s.w | 0));

  const stageOf = s => STAGES[s.stage];
  const power = s => stageOf(s).power + s.loop;
  const cap = s => 8 - (has(s, 'slime') ? 3 : 0);
  const maxD = (s, t) => t.t === 'hide' ? 2 : (t.t === 'dry' || t.t === 'desk') && has(s, 'dry') ? 2 : 3;
  const mass = s => s.tiles.reduce((n, t) => n + (live(t) ? t.d : 0), 0);
  const income = s => 2 + Math.floor(mass(s) / 8) + s.tiles.filter(t => live(t) && t.it === 'lunch').length + (has(s, 'fast') ? 1 : 0);
  const share = s => {
    const all = s.tiles.filter(t => t.t !== 'wall');
    return all.filter(live).length / all.length;
  };
  const level = (s, k) => STEPS.filter(n => s.xp[k] >= n).length;
  const dead = s => s.tiles.filter(t => t.r).length;

  function create(seed) {
    const s = { v: 1, seed: seed | 0, loop: 0, stage: 0, strain: 1, days: 0, muts: [],
      xp: { drug: 0, wipe: 0, uv: 0, bleach: 0 }, offer: [], status: 'play' };
    return enter(s);
  }

  function enter(s) {
    const st = stageOf(s);
    s.w = st.map[0].length; s.h = st.map.length;
    s.tiles = st.map.join('').split('').map(c => ({
      t: { '~': 'wet', S: 'wet', '.': 'dry', L: 'dry', o: 'hide', '#': 'wall' }[c] || 'desk',
      it: { c: 'coffee', l: 'lunch', L: 'lunch', p: 'phone' }[c], d: c === 'S' ? 2 : 0, s: false, r: false }));
    s.e = 3; s.alarm = 0; s.clean = st.deep; s.turn = 1; s.status = 'play'; s.offer = [];
    const open = s.tiles.map((t, i) => i).filter(i => s.tiles[i].t !== 'wall' && !s.tiles[i].d);
    s.staff = [];
    for (let i = 0; i < st.staff; i++) {
      s.staff.push({ pos: open[Math.floor(rnd(s) * open.length)], carry: false, next: 0, act: 'look' });
    }
    if (st.gary) {
      const desk = s.tiles.findIndex(t => t.it);
      s.staff.push({ gary: true, pos: desk, carry: 0, next: 0, act: 'look' });
    }
    plan(s);
    s.staff.forEach(p => { p.act = 'look'; });   // the first round is only a look
    return s;
  }

  // Which tiles a treatment touches, and how hard. The dose fades with distance from the middle.
  function zone(s, act, at) {
    if (act === 'look') return [];
    const out = [], P = power(s) + (act === 'drug' && has(s, 'sticky') ? 1 : 0) + (act === 'uv' && has(s, 'reach') ? 1 : 0);
    s.tiles.forEach((t, i) => {
      if (t.t === 'wall' || t.t === 'hide') return;
      const dx = Math.abs(i % s.w - at % s.w), dy = Math.abs((i / s.w | 0) - (at / s.w | 0));
      const hit = act === 'drug' ? dx < 2 && dy < 2 : act === 'wipe' ? dy === 0 && dx < 3 : dx === 0 && dy < 3;
      if (hit) out.push({ i, p: Math.max(1, P - dx - dy) });
    });
    return out;
  }
  function deepZone(s) {
    const P = power(s) + (has(s, 'swap') ? 1 : 0);
    return s.tiles.map((t, i) => ({ i, p: t.t === 'hide' ? Math.max(1, P - 2) : P })).filter(z => s.tiles[z.i].t !== 'wall');
  }

  // Apply one treatment. Old remains wash away, today's dead stay behind.
  function treat(s, kind, cells, ev) {
    const R = level(s, kind);
    let learned = 0;
    for (const { i, p } of cells) {
      const t = s.tiles[i];
      if (!t.d) { t.r = false; continue; }
      if (t.s) continue;
      const loss = Math.max(0, p - R);
      if (!loss) continue;
      t.d = Math.max(0, t.d - loss);
      if (t.d) learned++; else { t.r = true; ev && ev.push({ k: 'die', i }); }
    }
    if (learned) {
      s.xp[kind] += learned;
      if (has(s, 'swap')) {
        const weak = KINDS.filter(k => k !== kind).sort((a, b) => s.xp[a] - s.xp[b])[0];
        s.xp[weak] += 1;
      }
      const now = level(s, kind);
      ev && ev.push({ k: 'learn', kind, n: learned, up: now > R ? now : 0 });
    }
  }

  function plan(s) {
    const st = stageOf(s), taken = new Set();
    for (const p of s.staff) {
      if (p.out) { p.next = p.pos; p.act = 'look'; continue; }
      const opts = [];
      s.tiles.forEach((t, i) => {
        if (t.t === 'wall' || t.t === 'hide' || i === p.pos || taken.has(i) || cheb(s, i, p.pos) > 3) return;
        let seen = 0;
        s.tiles.forEach((u, j) => { if (!p.gary && cheb(s, i, j) < 2) seen += look(s, u); });
        opts.push([i, 1 + seen * (0.15 + s.alarm / 60)]);
      });
      let x = rnd(s) * opts.reduce((n, o) => n + o[1], 0);
      p.next = (opts.find(o => (x -= o[1]) <= 0) || opts[opts.length - 1])[0];
      taken.add(p.next);
      p.act = !p.gary && rnd(s) < 0.45 + s.alarm / 200 ? st.kinds[Math.floor(rnd(s) * st.kinds.length)] : 'look';
    }
  }

  // You got into something of Gary's.
  function take(s, i, ev) {
    const t = s.tiles[i], it = t.it;
    if (!it || !live(t)) return;
    ev = ev || (s.news = s.news || []);
    if (it === 'lunch') { if (!t.ate) { t.ate = true; ev.push({ k: 'got', it, i }); } return; }
    delete t.it;
    if (it === 'coffee') s.e += 3;
    if (it === 'phone') s.alarm = Math.max(0, s.alarm - 25);
    if (it === 'cake') {
      const well = s.staff.filter(p => !p.gary && !p.out), sick = well.find(p => p.act !== 'look') || well[0];
      if (sick) { sick.out = 3; sick.act = 'look'; sick.next = sick.pos; sick.carry = false; }
    }
    ev.push({ k: 'got', it, i });
  }
  const drop = (t, it) => { t.it = it; delete t.ate; };

  // How suspicious one tile looks from right beside it.
  function look(s, t) {
    if (!live(t) || t.t === 'hide') return 0;
    return [0, 0, 3, 7][has(s, 'slime') ? t.d - 1 : t.d];
  }

  // What the board will look like after the scientists act. Used for the warnings on the tiles.
  function forecast(s) {
    const c = clone(s);
    c.staff.forEach(p => { if (p.act !== 'look') treat(c, p.act, zone(c, p.act, p.next)); });
    if (c.clean <= 1) treat(c, 'bleach', deepZone(c));
    return c.tiles;
  }
  const clone = s => JSON.parse(JSON.stringify(s));

  // --- your moves -----------------------------------------------------------
  function source(s, i) {
    let best = 0;
    s.tiles.forEach((t, j) => {
      if (!live(t) || i === j) return;
      const m = manh(s, i, j);
      if (m === 1) best = 1; else if (m === 2 && !best && has(s, 'reach')) best = 2;
    });
    return best;
  }
  // The cost of tapping tile i with a tool, or null when it can't be done.
  function cost(s, tool, i) {
    const t = s.tiles[i];
    if (!t || t.t === 'wall' || s.status !== 'play') return null;
    if (tool === 'sleep') return live(t) ? (has(s, 'sleeper') ? 0 : 1) : null;
    if (t.s) return has(s, 'sleeper') ? 2 : 1;                       // wake
    if (t.d) return t.d < maxD(s, t) ? 1 : null;                     // thicken
    const from = source(s, i);
    if (!from) return null;
    return ((t.t === 'dry' || t.t === 'desk') && !has(s, 'dry') ? 2 : 1) + from - 1;     // divide
  }
  function act(s, tool, i) {
    const c = cost(s, tool, i), t = s.tiles[i];
    if (c === null || c > s.e) return false;
    s.e -= c;
    if (tool === 'sleep') t.s = true;
    else if (t.s) t.s = false;
    else { t.d++; t.r = false; take(s, i); }
    check(s);
    return true;
  }
  const riseCost = s => Math.max(3, Math.ceil(dead(s) / 3)) + (has(s, 'scav') ? 2 : 0);
  const canRise = s => s.status === 'play' && dead(s) > 0 && s.tiles.some(live) && s.e >= riseCost(s);
  function rise(s) {
    if (!canRise(s)) return false;
    s.e -= riseCost(s);
    s.tiles.forEach((t, i) => { if (t.r) { t.r = false; t.d = has(s, 'scav') ? Math.min(2, maxD(s, t)) : 1; take(s, i); } });
    s.alarm = Math.min(100, s.alarm + 15);
    check(s);
    return true;
  }
  function check(s) {
    if (s.status !== 'play' || share(s) < stageOf(s).goal) return;
    if (s.stage === STAGES.length - 1) { s.status = 'done'; return; }
    s.status = 'won';
    const pool = Object.keys(MUTATIONS).filter(m => !has(s, m));
    while (s.offer.length < 3 && pool.length) s.offer.push(pool.splice(Math.floor(rnd(s) * pool.length), 1)[0]);
  }

  // --- end of turn ----------------------------------------------------------
  function end(s) {
    if (s.status !== 'play') return [];
    const ev = [];
    let seen = 0;
    for (const p of s.staff) {
      if (p.out) { p.out--; continue; }
      const from = p.pos;
      // Gloves need a thick colony. Bare legs pick up anything, and shed it for 3 stops.
      if (live(s.tiles[from]) && s.tiles[from].d >= (p.gary || has(s, 'sticky') ? 1 : 2)) p.carry = p.gary ? 3 : true;
      p.pos = p.next;
      ev.push({ k: 'walk', who: s.staff.indexOf(p), from, to: p.pos, act: p.act, cells: zone(s, p.act, p.pos).map(z => z.i) });
      if (!p.gary) s.tiles.forEach((t, j) => {      // Gary has never noticed anything
        const far = cheb(s, j, p.pos);
        seen += far < 2 ? look(s, t) : far === 2 && look(s, t) === 7 ? 3 : 0;
      });
      if (p.act !== 'look') treat(s, p.act, zone(s, p.act, p.pos), ev);
      if (p.carry) {                                   // the glove that cleans also plants
        const t = s.tiles[p.pos];
        if (!t.d) { t.d = 1; t.r = false; p.carry = p.gary ? p.carry - 1 : false; ev.push({ k: 'ride', i: p.pos, gary: p.gary }); take(s, p.pos, ev); }
      }
      const here = s.tiles[p.pos];
      if (p.gary) {                                    // he leaves something behind every few stops
        if (s.turn % 4 === 0 && !here.it && here.t !== 'desk' && s.tiles.filter(t => t.it && t.t !== 'desk').length < 3) {
          const it = ['coffee', 'coffee', 'lunch', 'lunch', 'phone', 'cake'][Math.floor(rnd(s) * 6)];
          drop(here, it); ev.push({ k: 'left', it, i: p.pos }); take(s, p.pos, ev);
        }
      } else s.tiles.forEach((t, j) => {               // everyone else tidies up. Nobody touches his desk.
        if (t.it && t.t !== 'desk' && cheb(s, j, p.pos) < 2) { ev.push({ k: 'bin', it: t.it, i: j }); delete t.it; }
      });
    }
    s.alarm += seen ? seen : -(has(s, 'fast') ? 2 : 4);
    s.alarm = Math.max(0, Math.min(100, s.alarm));
    if (seen) ev.push({ k: 'seen', n: seen });
    s.clean--;
    if (s.clean <= 0) {
      ev.push({ k: 'deep' });
      treat(s, 'bleach', deepZone(s), ev);
      s.clean = stageOf(s).deep;
      s.alarm = Math.min(s.alarm, 30);
      s.staff.forEach(p => { p.carry = false; });
      stageOf(s).map.join('').split('').forEach((c, i) => {   // his desk is restocked by morning
        const it = { c: 'coffee', l: 'lunch', p: 'phone' }[c];
        if (it && s.tiles[i].t === 'desk') { drop(s.tiles[i], it); take(s, i, ev); }
      });
    } else if (s.alarm >= 100 && s.clean > 2) {
      s.clean = 2; ev.push({ k: 'alarm' });
    }
    s.turn++; s.days++;
    if (!s.tiles.some(t => t.d)) { s.status = 'lost'; ev.push({ k: 'lost' }); return ev; }
    // Income never drops below 2, so a colony that is all dormant can always wake one tile.
    s.e = Math.min(cap(s), s.e + income(s));
    check(s);
    if (s.status === 'play') plan(s);
    return ev;
  }

  function choose(s, m) {               // after a takeover: take a mutation, move to the bigger room
    if (s.status !== 'won') return;
    if (m && s.offer.includes(m)) s.muts.push(m);
    s.stage++; enter(s);
  }
  function retry(s) { if (s.status === 'lost') { s.strain++; enter(s); } }
  function nextLab(s) {                 // a stricter lab. Resistance is costly to keep, so each one slips a level.
    if (s.status !== 'done') return;
    KINDS.forEach(k => { const l = level(s, k); s.xp[k] = l > 1 ? STEPS[l - 2] : 0; });
    s.loop++; s.stage = 0; enter(s);
  }

  const api = { KINDS, NAMES, STEPS, STAGES, MUTATIONS, ITEMS, create, act, cost, rise, riseCost, canRise, end, choose, retry,
    nextLab, forecast, zone, deepZone, level, share, income, cap, power, dead, live, clone, maxD, look, stageOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Contaminant = api;
})(typeof self !== 'undefined' ? self : this);
