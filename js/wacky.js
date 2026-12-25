// Holiday version of daniel-lu.com. See styles/wacky.css for how to remove it.
{
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s), pick = a => a[Math.floor(Math.random() * a.length)];
const el = (tag, props = {}, html = '') => Object.assign(document.createElement(tag), props, html && { innerHTML: html });
const wacky = root.classList.contains('wacky');

// The normal site is what everyone sees. The holiday one is a secret: type "snow", or tap "San Jose, California" three
// times on the home page, or open a link ending in ?snow. It lasts until the button is pressed or the tab is closed.
const go = on => { try { on ? sessionStorage.setItem('snow', '1') : sessionStorage.removeItem('snow'); } catch {} location.href = location.pathname + (on ? '?snow' : '?plain'); };
if (wacky) {
  const out = el('button', { id: 'plain', type: 'button', textContent: 'Normal version, please' });
  out.onclick = () => go(false); document.body.append(out);
} else {
  let typed = '', taps = [];
  addEventListener('keydown', e => { if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return; typed = (typed + e.key.toLowerCase()).slice(-4); if (typed === 'snow') go(true); });
  $('.tagline')?.addEventListener('click', e => { taps = [...taps.filter(t => e.timeStamp - t < 1500), e.timeStamp]; if (taps.length >= 3) go(true); });
}

// ---------- drawings ----------
const INK = '#3b0a2c';
const HATS = [
  `<path d="M34 30h52v-8H78V-8H42V22H34z" fill="#3b0a2c"/><path d="M42 10h36v8H42z" fill="#e3123f"/>`,                                                   // top hat
  `<path d="M36 28L60-26 84 28z" fill="#ff7a1a"/><path d="M46 6h28l5 11H41z" fill="#fff"/><path d="M28 26h64v7H28z" fill="#ff7a1a"/>`,                    // traffic cone
  `<path d="M34 16a26 22 0 0 1 52 0v14H34z" fill="#ffd0e6"/><path d="M42 6L60-34 78 6z" fill="#d99a4e"/><path d="M50-10L70 4M70-10L50 4" stroke="#a86a22" stroke-width="2"/>`, // dropped ice cream
  `<path d="M36 28q0-26 24-26t24 26z" fill="#7a2be0"/><path d="M84 12q18-6 16 12-8 6-16 0zM36 14Q18 4 16 22" fill="none" stroke="#7a2be0" stroke-width="7"/><circle cx="60" cy="-2" r="5" fill="#ffe14d"/>`, // teapot
];
const NOSES = [
  `<path d="M60 52l34 7-34 6z" fill="#ff7a1a"/>`,
  `<path d="M60 58h26q12 0 12 11t-10 11" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M60 58h26q12 0 12 11t-10 11" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M60 58h26q12 0 12 11t-10 11" fill="none" stroke="#e3123f" stroke-width="9" stroke-dasharray="7 7"/>`,
  `<circle cx="62" cy="59" r="9" fill="#e3123f"/><circle cx="59" cy="56" r="2.5" fill="#fff"/>`,
];
const eye = (x, y, r = 8) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle class="pupil" cx="${x}" cy="${y}" r="${r * 0.45}" fill="${INK}"/></g>`;
const face = (eyes, nose) => (eyes === 3 ? eye(42, 48) + eye(60, 40, 9) + eye(78, 48) : eyes === 1 ? eye(60, 42, 14) : eye(48, 46) + eye(73, 46, 10)) + nose
  + `<path d="M42 70q18 13 36 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
const ball = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="3.5"/><path d="M${cx - r * 0.72} ${cy + r * 0.45}a${r * 0.86} ${r * 0.86} 0 0 0 ${r * 1.44} 0" fill="#cdeefb"/>`;
const leg = c => `<g class="leg ${c}"><path d="M60 146v42" stroke="#fff" stroke-width="13"/><path d="M60 146v42" stroke="#0b8f63" stroke-width="13" stroke-dasharray="6 6"/><path d="M52 184h26q8 2 8 11H52z" fill="#e3123f" stroke="${INK}" stroke-width="3"/></g>`;
const snowman = (hat = pick(HATS), eyes = pick([2, 2, 3, 1]), nose = pick(NOSES), legs = true) => `<svg viewBox="0 -40 120 236" aria-hidden="true">${legs ? leg('a') + leg('b') : ''}<g class="body">
  <path d="M22 100L-6 78M98 100l28-26" stroke="#7a4a1e" stroke-width="6" stroke-linecap="round"/>${ball(60, 116, 40)}${ball(60, 56, 32)}
  <path d="M30 82q30 16 60 0l4 12q-34 18-68 0z" fill="${pick(['#e3123f', '#7a2be0', '#0b8f63', '#ffb700'])}" stroke="${INK}" stroke-width="3"/>
  <circle cx="60" cy="112" r="5" fill="#0b62b8"/><circle cx="60" cy="130" r="5" fill="#e3123f"/>${hat}${face(eyes, nose)}</g></svg>`;

const s = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
const SWEETS = [
  ['snowflake', s(`<g stroke="#9ff0ff" stroke-width="9" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<path transform="rotate(${a} 50 50)" d="M50 8v84M36 18l14 13 14-13M36 82l14-13 14 13"/>`).join('')}</g>`)],
  ['snowman', s(`<circle cx="50" cy="56" r="38" fill="#fff"/><path d="M20 28h60v-9H69V2H31v17H20z" fill="#1c0616"/><circle cx="37" cy="50" r="6" fill="#1c0616"/><circle cx="63" cy="50" r="6" fill="#1c0616"/><path d="M50 56l32 8-32 7z" fill="#ff7a1a"/><path d="M30 76q18 12 32 4" stroke="#1c0616" stroke-width="5" fill="none"/>`)],
  ['candy cane', s(`<path d="M34 92V34q0-24 21-24t21 24v8" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path d="M34 92V34q0-24 21-24t21 24v8" fill="none" stroke="#ff2f5e" stroke-width="20" stroke-dasharray="13 13"/>`)],
  ['green gumdrop', s(`<path d="M12 84q0-72 38-72t38 72q0 8-9 8H21q-9 0-9-8z" fill="#2be08f"/><path d="M28 48q4-20 16-24" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/><g fill="#fff" opacity=".7"><circle cx="60" cy="40" r="3"/><circle cx="70" cy="62" r="3"/><circle cx="46" cy="66" r="3"/><circle cx="28" cy="76" r="3"/></g>`)],
  ['yellow sweet', s(`<path d="M4 26l28 24L4 74zM96 26L68 50l28 24z" fill="#ffb700"/><circle cx="50" cy="50" r="29" fill="#ffe14d"/><path d="M34 32q16 18 0 36M52 24q18 26 0 52" stroke="#ff8a00" stroke-width="6" fill="none"/>`)],
  ['blue swirl', s(`<circle cx="50" cy="50" r="42" fill="#3f8cff"/><path d="M50 50q0-14 13-12t10 20-26 16-22-28 32-28" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`)],
];

if (wacky) {
  // ---------- headings: every letter its own colour, still read as one sentence by a screen reader ----------
  let n = 0;
  for (const h of document.querySelectorAll('h1, h2')) {
    const text = h.textContent;
    h.innerHTML = `<span aria-hidden="true">${text.split(' ').map(w => `<span class="w">${[...w].map(c => `<i style="--n:${n++}">${c.replace('&', '&amp;')}</i>`).join('')}</span>`).join(' ')}</span>`;
    h.setAttribute('aria-label', text);
  }

  // ---------- giant canes ----------
  const caneArt = `<svg viewBox="0 0 130 620"><g fill="none" stroke-linecap="round"><path d="M36 600V80q0-48 34-48t34 48v24" stroke="#a20a2d" stroke-width="50"/><path d="M36 600V80q0-48 34-48t34 48v24" stroke="#fff" stroke-width="42"/><path d="M36 600V80q0-48 34-48t34 48v24" stroke="#e3123f" stroke-width="42" stroke-linecap="butt" stroke-dasharray="30 30"/></g></svg>`;
  for (const side of ['l', 'r']) document.body.append(el('div', { className: 'cane ' + side, ariaHidden: 'true' }, caneArt));

  // ---------- snow, with sweets in it ----------
  const sky = el('canvas', { id: 'sky' }), cx = sky.getContext('2d'); sky.setAttribute('aria-hidden', 'true'); document.body.prepend(sky);
  let W, H; const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; sky.width = W * d; sky.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', () => { size(); if (still) paint(0); });
  const imgs = SWEETS.slice(1).map(([, art]) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(art.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" ')); return i; });
  const bits = Array.from({ length: Math.min(90, Math.round(W / 12)) }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 5 + Math.random() * 11, v: 0.03 + Math.random() * 0.06, a: Math.random() * 6, w: Math.random() * 2 - 1, img: i % 5 === 0 ? pick(imgs) : null }));
  const paint = dt => {
    cx.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.y += b.v * dt; b.a += b.w * dt; b.x += Math.sin(b.a) * 0.0006;
      if (b.y > 1.06) { b.y = -0.06; b.x = Math.random(); }
      cx.save(); cx.translate(b.x * W, b.y * H); cx.rotate(b.a);
      if (b.img) { if (b.img.complete) cx.drawImage(b.img, -b.r * 1.5, -b.r * 1.5, b.r * 3, b.r * 3); }
      else { cx.strokeStyle = '#fff'; cx.lineWidth = b.r / 5; cx.lineCap = 'round'; for (let k = 0; k < 6; k++) { cx.rotate(Math.PI / 3); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, b.r); cx.moveTo(-b.r * 0.3, b.r * 0.8); cx.lineTo(0, b.r * 0.5); cx.lineTo(b.r * 0.3, b.r * 0.8); cx.stroke(); } }
      cx.restore();
    }
  };

  // ---------- snowmen with legs ----------
  const LINES = ['My nose is on back order.', 'I have legs now. Nobody approved this.', 'Three quotes for one carrot, please.', 'I am 40% scarf.', 'Do not tell the sun where I am.', 'I ate the hat. This is a new hat.', 'I used to be a puddle in San Jose.', 'Is it Tuesday? I can only see Tuesdays.', 'I am the shipment. Sign here.', 'Your cursor looks delicious.'];
  const ground = el('div', { id: 'ground' }, `<svg viewBox="0 0 1200 58" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26Q150 0 330 20T680 16T980 22T1200 12V58H0z" fill="#fff"/><path d="M0 42q200-16 420-2t420 0 360-6v24H0z" fill="#d3f1fc"/></svg>`);
  document.body.append(ground);
  const walkers = Array.from({ length: W > 760 ? 4 : 2 }, (_, i) => {
    const b = el('button', { className: 'walker', type: 'button', ariaLabel: 'Poke the snowman' }, snowman(HATS[i], [2, 3, 1, 2][i], NOSES[i % 3]));
    const w = { b, x: (i + 0.3) / 4 * W, v: (i % 2 ? -1 : 1) * (26 + i * 9) };
    b.onclick = () => {
      if (b.classList.contains('melt')) return;
      b.querySelector('.say')?.remove(); b.append(el('span', { className: 'say', textContent: pick(LINES) })); b.classList.add('melt'); blip(180, 60);
      setTimeout(() => { b.classList.remove('melt'); w.v *= -1; }, 1700); setTimeout(() => b.querySelector('.say')?.remove(), 3200);
    };
    ground.append(b); return w;
  });
  const stroll = dt => {
    for (const w of walkers) {
      if (!w.b.classList.contains('melt')) w.x += w.v * dt;
      if (w.x > W + 40) w.x = -130; if (w.x < -130) w.x = W + 40;
      w.b.style.transform = `translateX(${w.x}px)`; w.b.firstElementChild.style.transform = w.v < 0 ? 'scaleX(-1)' : '';
    }
  };
  // Every eye on the page follows the pointer.
  let looked = 0;
  addEventListener('pointermove', e => {
    if (e.timeStamp - looked < 50) return; looked = e.timeStamp;
    for (const p of document.querySelectorAll('.pupil')) {
      const r = p.parentNode.getBoundingClientRect(), flip = p.closest('.walker svg')?.style.transform ? -1 : 1, a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
      p.setAttribute('transform', `translate(${Math.cos(a) * 4 * flip} ${Math.sin(a) * 4})`);
    }
  }, { passive: true });
  let last = 0;
  const frame = t => { const dt = Math.min((t - last) / 1000, 0.05); last = t; paint(dt); stroll(dt); requestAnimationFrame(frame); };
  if (still) { stroll(0); setTimeout(() => paint(0), 300); } else requestAnimationFrame(frame);

  // ---------- sound: off until asked ----------
  let ac = null, loud = false;
  function blip(from, to) {
    if (!loud) return; ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + 0.18); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.21);
  }

  // ---------- the pole ----------
  const pranks = el('div', { id: 'pranks' }), lick = el('button', { type: 'button', className: 'lick', textContent: 'Do not lick this pole' }), noise = el('button', { type: 'button', textContent: 'Sound: off' });
  const LICKED = ['You licked it. You are stuck.', 'Again? Really?', 'The pole is starting to like you.', 'The pole has your tongue. It wants your hat.', 'Do not lick this pole'];
  let licks = 0, thaw = 0;
  lick.onclick = () => {
    lick.textContent = LICKED[licks++ % LICKED.length]; root.classList.add('stuck'); blip(90, 700); clearTimeout(thaw); thaw = setTimeout(() => root.classList.remove('stuck'), 4000);
    if (!still) for (let i = 0; i < 26; i++) setTimeout(() => {
      const f = el('div', { className: 'falling' }, i % 3 ? pick(SWEETS)[1] : snowman()); f.style.left = Math.random() * 94 + 'vw'; f.style.setProperty('--d', 1.6 + Math.random() * 2 + 's'); f.style.setProperty('--r', Math.random() * 900 - 450 + 'deg');
      f.onanimationend = e => e.target === f && f.remove(); document.body.append(f);
    }, i * 90);
  };
  noise.onclick = () => { loud = !loud; noise.textContent = 'Sound: ' + (loud ? 'on' : 'off'); blip(300, 900); };
  pranks.append(lick, noise); $('main').append(pranks);

  // ---------- match three, on the home page: the snowman grows a head every 300 points ----------
  if (location.pathname.endsWith('/') || location.pathname.endsWith('index.html')) {
    const sec = el('section', { id: 'game', className: 'fade' }, `<h2 aria-label="Feed the snowman">Feed the snowman</h2><p>Swap two neighbours to line up three. He grows a new head every 300 points. We do not know how to stop him.</p>
      <div class="row" style="margin-top:1.2rem"><div id="board" role="group" aria-label="Sweets board, 7 by 7. Arrow keys move, Enter picks."></div><div id="totem"></div></div><p aria-live="polite" id="score"></p><button class="go" type="button">New sweets</button>`);
    document.querySelector('.hero').after(sec);
    const N = 7, board = $('#board'); let g = [], score = 0, heads = 1, sel = -1, busy = false, down = -1;
    const cells = Array.from({ length: N * N }, (_, i) => { const b = el('button', { type: 'button' }); b.dataset.i = i; board.append(b); return b; });
    const near = (a, b) => (Math.abs(a - b) === N) || (Math.abs(a - b) === 1 && Math.floor(a / N) === Math.floor(b / N));
    const runs = () => { // every cell in a line of three or more
      const hit = new Set(), scan = (at) => { for (let r = 0; r < N; r++) for (let c = 0; c < N;) { let k = c + 1; while (k < N && g[at(r, k)] === g[at(r, c)]) k++; if (k - c >= 3) for (let q = c; q < k; q++) hit.add(at(r, q)); c = k; } };
      scan((r, c) => r * N + c); scan((r, c) => c * N + r); return hit;
    };
    const swapG = (a, b) => { [g[a], g[b]] = [g[b], g[a]]; };
    const moves = () => { for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) if (j < N * N && near(i, j)) { swapG(i, j); const ok = runs().size; swapG(i, j); if (ok) return true; } return false; };
    const deal = () => { do { g = Array.from({ length: N * N }, () => Math.floor(Math.random() * SWEETS.length)); } while (runs().size || !moves()); };
    const draw = (fresh = new Set()) => cells.forEach((b, i) => { const [name, art] = SWEETS[g[i]]; if (b.dataset.k !== name) { b.innerHTML = art; b.dataset.k = name; } b.className = (i === sel ? 'on ' : '') + (fresh.has(i) ? 'new' : ''); b.ariaLabel = `${name}, row ${Math.floor(i / N) + 1}, column ${i % N + 1}`; b.setAttribute('aria-pressed', i === sel); });
    const totem = () => {
      const show = Math.min(heads, 7), top = -40 - (show - 1) * 52;
      $('#totem').innerHTML = `<svg viewBox="-12 ${top} 144 ${200 - top}" role="img" aria-label="A snowman with ${heads} head${heads > 1 ? 's' : ''}"><path d="M22 116L-6 92M98 116l28-26" stroke="#7a4a1e" stroke-width="6" stroke-linecap="round"/>${ball(60, 152, 46)}
        ${Array.from({ length: show }, (_, i) => `<g transform="translate(0 ${-i * 52 + 26})">${ball(60, 56, 32)}${face([2, 3, 1][i % 3], NOSES[i % 3])}${i === show - 1 ? HATS[heads % HATS.length] : ''}</g>`).join('')}</svg>`;
    };
    const MOODS = ['He is hungry.', 'He says thank you with both mouths.', 'The new head disagrees with the old one.', 'They have started a meeting.', 'They have elected a leader. It is the hat.', 'They speak only in invoices now.', 'Please stop feeding him.', 'There is no more sky.'];
    const tell = () => { $('#score').textContent = `Score: ${score}. Heads: ${heads}. ${MOODS[Math.min(heads - 1, MOODS.length - 1)]}`; };
    const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
    const settle = async () => {
      for (let combo = 1, hit; (hit = runs()).size; combo++) {
        hit.forEach(i => cells[i].classList.add('pop')); blip(300 + combo * 120, 700 + combo * 160); score += hit.size * 10 * combo; await wait(240);
        const fresh = new Set();
        for (let c = 0; c < N; c++) { const keep = []; for (let r = N - 1; r >= 0; r--) if (!hit.has(r * N + c)) keep.push(g[r * N + c]); for (let r = N - 1, k = 0; r >= 0; r--, k++) { const i = r * N + c; if (k >= keep.length || hit.has(i) || keep[k] !== g[i]) fresh.add(i); g[i] = keep[k] ?? Math.floor(Math.random() * SWEETS.length); } }
        const h = 1 + Math.floor(score / 300); if (h > heads) { heads = h; totem(); blip(200, 1200); } draw(fresh); tell(); await wait(320);
      }
      if (!moves()) { deal(); draw(); $('#score').textContent += ' No moves were left, so he shook the box.'; }
    };
    const play = async (a, b) => {
      if (busy) return; busy = true; sel = -1; swapG(a, b); draw();
      if (runs().size) await settle(); else { await wait(160); swapG(a, b); draw(); cells[a].classList.add('no'); cells[b].classList.add('no'); blip(200, 90); }
      busy = false;
    };
    const press = i => { if (busy) return; if (sel < 0) { sel = i; draw(); } else if (sel === i) { sel = -1; draw(); } else if (near(sel, i)) play(sel, i); else { sel = i; draw(); } };
    // Tap two neighbours, or drag one onto the next.
    let from = null;
    board.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { down = +b.dataset.i; from = [e.clientX, e.clientY]; } });
    addEventListener('pointerup', e => {
      if (down < 0) return; const i = down, dx = e.clientX - from[0], dy = e.clientY - from[1]; down = -1;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return press(i);
      const j = Math.abs(dx) > Math.abs(dy) ? i + Math.sign(dx) : i + N * Math.sign(dy); if (j >= 0 && j < N * N && near(i, j)) play(i, j);
    });
    addEventListener('pointercancel', () => { down = -1; });
    board.addEventListener('keydown', e => {
      const i = +e.target.dataset.i, to = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - N, ArrowDown: i + N }[e.key];
      if (to !== undefined) { e.preventDefault(); if (cells[to] && near(i, to)) cells[to].focus(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(i); }
    });
    sec.querySelector('.go').onclick = () => { if (busy) return; score = 0; heads = 1; sel = -1; deal(); draw(); totem(); tell(); };
    deal(); draw(); totem(); tell();
    const h = sec.querySelector('h2'); let k = 0; h.innerHTML = `<span aria-hidden="true">${h.textContent.split(' ').map(w => `<span class="w">${[...w].map(c => `<i style="--n:${k++}">${c}</i>`).join('')}</span>`).join(' ')}</span>`;
  }
}
}
