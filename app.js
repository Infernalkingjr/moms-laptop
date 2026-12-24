const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const phone = matchMedia('(max-width:820px)');
const desks = $$('.desk');
let at = 0;

/* tiling: the first window gets half, the next ones split what is left */
const GAP = 12;
function tile() {
  desks.forEach((d, i) => {
    if (i === 0) return;
    const wins = [...d.querySelectorAll('.win:not([hidden])')];
    if (phone.matches) { wins.forEach(w => ['left', 'top', 'width', 'height'].forEach(p => w.style[p] = '')); return; }
    let x = GAP, y = GAP, w = d.clientWidth - GAP * 2, h = d.clientHeight - GAP * 2;
    wins.forEach((el, n) => {
      let ww = w, hh = h;
      const last = n === wins.length - 1;
      if (!last) { if (w >= h * 1.05) ww = (w - GAP) / 2; else hh = (h - GAP) / 2; }
      Object.assign(el.style, { left: x + 'px', top: y + 'px', width: ww + 'px', height: hh + 'px' });
      if (!last) { if (ww < w) { x += ww + GAP; w -= ww + GAP; } else { y += hh + GAP; h -= hh + GAP; } }
    });
  });
}
function focusWin(w) {
  if (!w) return;
  w.parentElement.querySelectorAll('.win').forEach(o => o.classList.toggle('active', o === w));
}
$$('.win').forEach(w => {
  w.addEventListener('pointerenter', e => e.pointerType === 'mouse' && focusWin(w));
  w.addEventListener('pointerdown', () => focusWin(w));
});
function openWin(id) {
  const w = $(id);
  if (!w.hidden) return;
  w.hidden = false;
  tile();
  w.classList.add('new');
  w.addEventListener('animationend', () => w.classList.remove('new'), { once: true });
  focusWin(w);
  if (phone.matches) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
  guide();
}

/* the line at the bottom */
function guide() {
  let tip, label, act = () => go(at + 1);
  if (at === 1) {
    if ($('#words').hidden) { tip = 'You\'re on a call and want to check a word.'; label = 'Open word list'; act = () => openWin('#words'); }
    else if ($('#notes').hidden) { tip = 'The screen made room by itself. Now add notes.'; label = 'Open notes'; act = () => openWin('#notes'); }
    else { tip = 'Three windows, and you didn\'t have to move any of them.'; label = 'Next'; }
  }
  if (at === 2) { tip = 'Pick a Kitty Kins. The colors change to match.'; label = 'Next'; }
  if (at === 3) { tip = 'Some things get worse. Better to know now.'; label = 'Next'; }
  if (at === 4) { tip = 'Read it before you sign it.'; label = 'Start over'; act = () => go(0); }
  if (!label) return;
  $('#tip').textContent = tip;
  $('#step').textContent = label;
  $('#step').onclick = act;
}

function go(i) {
  at = Math.max(0, Math.min(desks.length - 1, i));
  document.body.dataset.at = at;
  $('#desks').style.transform = `translateX(${-100 * at}%)`;
  desks.forEach((d, n) => d.classList.toggle('on', n === at));
  $$('#bar nav button').forEach((b, n) => n === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  guide();
  tile();
  if (at === 4) sizeSig();
}
$$('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
$('[data-next]').onclick = () => go(1);
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea') || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key >= '1' && e.key <= '5') go(+e.key - 1);
  if (e.key === 'ArrowRight') go(at + 1);
  if (e.key === 'ArrowLeft') go(at - 1);
});
let sx = 0, sy = 0, swipe = false;
$('#desks').addEventListener('touchstart', e => {
  swipe = e.touches.length === 1 && !e.target.closest('canvas,input,textarea');
  sx = e.touches[0].clientX; sy = e.touches[0].clientY;
}, { passive: true });
$('#desks').addEventListener('touchend', e => {
  if (!swipe) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(at + (dx < 0 ? 1 : -1));
});

/* clock */
function tick() { $('#clock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
tick(); setInterval(tick, 5000);

/* practice call: sentences and words come from the Interpreter Playbook */
const LINES = ['mitral valve', 'hypertension', 'pericardium', 'thrombus', 'edema', 'aneurysm']
  .map(k => TERMS.find(t => t[0] === k)).filter(t => t);
let ln = 0;
function showLine() {
  const [en, , , , ex, exko] = LINES[ln], box = $('#line');
  const i = ex.toLowerCase().indexOf(en.toLowerCase());
  box.textContent = '';
  if (i < 0) box.textContent = ex;
  else {
    const b = document.createElement('button');
    b.textContent = ex.slice(i, i + en.length);
    b.onclick = () => { openWin('#words'); $('#q').value = en; search(); };
    box.append(ex.slice(0, i), b, ex.slice(i + en.length));
  }
  $('#lineko').textContent = '';
  $('#showko').disabled = false;
  $('#showko').onclick = () => { $('#lineko').textContent = exko; $('#showko').disabled = true; };
}
$('#nextline').onclick = () => { ln = (ln + 1) % LINES.length; showLine(); };
showLine();

/* word list */
const items = TERMS.map(([en, say, ko, mean]) => {
  const li = document.createElement('li'), top = document.createElement('div'), p = document.createElement('p');
  const a = document.createElement('span'), b = document.createElement('span');
  top.className = 'top'; a.textContent = en; b.textContent = ko; b.lang = 'ko'; p.textContent = mean;
  top.append(a, b); li.append(top, p);
  return { li, key: (en + ' ' + ko + ' ' + ko.replace(/\s/g, '')).toLowerCase() };
});
const none = document.createElement('li');
none.textContent = 'Not in this list yet.';
function search() {
  const q = $('#q').value.trim().toLowerCase();
  const hit = items.filter(t => t.key.includes(q)).map(t => t.li);
  $('#list').replaceChildren(...(hit.length ? hit : [none]));
  $('#list').scrollTop = 0;
}
$('#q').oninput = search;
search();

$('#pad').value = store.get('notes') || '';
$('#pad').oninput = e => store.set('notes', e.target.value);

/* wallpaper */
function wall(name) {
  document.body.dataset.wall = name;
  $$('.thumbs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.wall === name));
  store.set('wall', name);
}
$$('.thumbs button').forEach(b => b.onclick = () => wall(b.dataset.wall));
const saved = store.get('wall');
wall(['nap', 'stretch', 'zoom', 'airfryer'].includes(saved) ? saved : 'nap');

/* music */
const music = $('#music'), mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
$('#play').onclick = () => music.paused ? music.play().catch(() => {}) : music.pause();
$('#island').onclick = () => go(2);
music.onplay = music.onpause = music.onended = () => {
  document.body.classList.toggle('playing', !music.paused);
  $('#play').textContent = music.paused ? 'Play' : 'Pause';
};
music.ontimeupdate = () => {
  if (!music.duration) return;
  $('#seek').value = music.currentTime / music.duration * 1000;
  $('#time').textContent = mmss(music.currentTime) + ' / ' + mmss(music.duration);
};
$('#seek').oninput = e => { if (music.duration) music.currentTime = e.target.value / 1000 * music.duration; };

/* signature: kept as points from 0 to 1, so it survives a resize or a theme change */
const sig = $('#sig'), pen = sig.getContext('2d');
let strokes = [], drawing = null;
function ink(ctx, w, h, color, width) {
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  for (const s of strokes) {
    ctx.beginPath();
    if (s.length === 1) { ctx.arc(s[0][0] * w, s[0][1] * h, width / 2, 0, 7); ctx.fill(); continue; }
    s.forEach(([x, y], i) => i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h));
    ctx.stroke();
  }
}
function paint() {
  pen.clearRect(0, 0, sig.width, sig.height);
  ink(pen, sig.width, sig.height, getComputedStyle(document.body).getPropertyValue('--ink').trim(), 3 * devicePixelRatio);
  $('#deal').classList.toggle('signed', strokes.length > 0);
  $('#save').disabled = !strokes.length;
}
function sizeSig() {
  sig.width = sig.clientWidth * devicePixelRatio; sig.height = sig.clientHeight * devicePixelRatio;
  paint();
}
const point = e => { const r = sig.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
sig.onpointerdown = e => { sig.setPointerCapture(e.pointerId); drawing = [point(e)]; strokes.push(drawing); paint(); };
sig.onpointermove = e => { if (drawing) { drawing.push(point(e)); paint(); } };
sig.onpointerup = sig.onpointercancel = () => {
  if (!drawing) return;
  drawing = null;
  $('#said').textContent = 'Kitty Kins saw that.';
};
$('#clear').onclick = () => { strokes = []; paint(); $('#said').textContent = ''; };
$('#notyet').onclick = () => { $('#said').textContent = 'That\'s OK. You can try it on my laptop first.'; };

/* the signed deal as a picture */
$('#save').onclick = async () => {
  await document.fonts.ready;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 1200; c.height = 1000;
  g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 1200, 1000);
  g.fillStyle = '#232a36'; g.font = '680 62px Inter, sans-serif';
  g.fillText('Mom tries Linux for two weeks.', 90, 160);
  g.font = '400 32px Inter, sans-serif';
  ['Taeyang backs up the files first, sets everything up,', 'and fixes whatever breaks.', '',
    'The old system stays on the laptop. If Mom doesn\'t like', 'Linux, Taeyang puts everything back and stops asking.']
    .forEach((t, i) => g.fillText(t, 90, 250 + i * 46));
  const k = Math.min(1020 / sig.width, 280 / sig.height), w = sig.width * k, h = sig.height * k;
  g.save(); g.translate(90, 830 - h); ink(g, w, h, '#232a36', 5); g.restore();
  g.fillRect(90, 836, 1020, 3);
  g.fillText('Mom', 90, 890);
  g.textAlign = 'right';
  g.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), 1110, 890);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'linux-deal.png', { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); $('#said').textContent = 'Now send it to Taeyang.'; return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  $('#said').textContent = 'Saved. Now show it to Taeyang.';
};

addEventListener('resize', () => { tile(); if (at === 4) sizeSig(); });
desks.forEach(d => focusWin(d.querySelector('.win')));
go(/^#[1-5]$/.test(location.hash) ? +location.hash[1] - 1 : 0);
document.fonts.ready.then(tile);
