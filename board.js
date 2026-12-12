// سبورة الحل: تتكبّر وتتصغّر وتنسحب، ملء الشاشة، أشكال هندسية، وحفظ لكل سؤال
(function () {
  const COLORS = [['#1f2a14', 'أسود'], ['#2f6b2a', 'أخضر'], ['#c0392b', 'أحمر'], ['#1f5fae', 'أزرق'], ['#8a4fb0', 'بنفسجي'], ['#d98200', 'برتقالي']];
  const TOOLS = [['pen', 'قلم', '✏️'], ['hl', 'تظليل', '🖍️'], ['line', 'خط مستقيم', '📏'], ['rect', 'مستطيل', '⬜'], ['circ', 'دائرة', '⭕'], ['er', 'ممحاة', '🧽']];
  const SIZES = [2, 3.5, 6, 10];
  const BGS = [['grid', 'مربعات'], ['lines', 'سطور'], ['plain', 'سادة']];
  const SKEY = 'qudrat-board-v1', PKEY = 'qudrat-board-ui';
  const el = document.createElement('div');
  el.id = 'wboard'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'سبورة');
  el.innerHTML = `<div class="bd-grip" title="اسحب لتغيير الحجم" aria-hidden="true"></div>
    <div class="bd-bar">
      <div class="bd-row">
        <b class="bd-t">سبورة ✏️</b><small class="bd-k" id="bd-k"></small>
        <span class="bd-sp"></span>
        <button type="button" class="bd-b" data-a="smaller" title="صغّر السبورة">➖</button>
        <button type="button" class="bd-b" data-a="bigger" title="كبّر السبورة">➕</button>
        <button type="button" class="bd-b" data-a="full" title="ملء الشاشة">⛶ ملء الشاشة</button>
        <button type="button" class="bd-b bd-x" data-a="close" title="إغلاق (Esc)">✕</button>
      </div>
      <div class="bd-row">
        ${TOOLS.map((t, i) => `<button type="button" class="bd-b bd-tool ${i ? '' : 'on'}" data-t="${t[0]}" title="${t[1]}">${t[2]}<span class="bd-l">${t[1]}</span></button>`).join('')}
      </div>
      <div class="bd-row">
        ${COLORS.map((c, i) => `<button type="button" class="bd-c ${i ? '' : 'on'}" data-c="${c[0]}" style="--c:${c[0]}" aria-label="لون ${c[1]}" title="${c[1]}"></button>`).join('')}
        <span class="bd-sep"></span>
        ${SIZES.map((s, i) => `<button type="button" class="bd-s ${i === 1 ? 'on' : ''}" data-s="${i}" aria-label="سماكة ${i + 1}" title="سماكة ${i + 1}"><i style="width:${s + 3}px;height:${s + 3}px"></i></button>`).join('')}
        <span class="bd-sep"></span>
        <button type="button" class="bd-b" data-a="undo" title="تراجع (Ctrl+Z)">↶</button>
        <button type="button" class="bd-b" data-a="redo" title="إعادة (Ctrl+Y)">↷</button>
        <button type="button" class="bd-b" data-a="bg" title="شكل الخلفية">▦ <span id="bd-bgn">مربعات</span></button>
        <button type="button" class="bd-b" data-a="png" title="حفظ صورة">💾</button>
        <button type="button" class="bd-b" data-a="clear" title="مسح الكل">🗑️</button>
      </div>
    </div>
    <div class="bd-wrap bg-grid"><canvas></canvas><div class="bd-hint">حل هنا بالماوس أو بإصبعك ✍️<br><small>اللي تكتبه ينحفظ مع السؤال، ترجع له تلقاه</small></div></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), wrap = el.querySelector('.bd-wrap'), hint = el.querySelector('.bd-hint');
  let strokes = [], redo = [], cur = null, color = COLORS[0][0], size = 1, tool = 'pen', bg = 0, key = 'free';
  let ui = {}; try { ui = JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch (e) { ui = {}; }
  let store = {}; try { store = JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch (e) { store = {}; }
  const mob = () => matchMedia('(max-width:760px)').matches;

  // ---------- الحجم ----------
  function applySize() {
    const full = el.classList.contains('full');
    if (mob()) { const h = ui.h || 46; el.style.height = full ? '' : h + 'dvh'; el.style.width = ''; document.documentElement.style.setProperty('--bdw', '0px'); document.documentElement.style.setProperty('--bdh', full ? '0px' : h + 'dvh'); }
    else { const w = Math.min(Math.max(ui.w || 40, 22), 75); el.style.width = full ? '' : w + 'vw'; el.style.height = ''; document.documentElement.style.setProperty('--bdw', full ? '0px' : w + 'vw'); document.documentElement.style.setProperty('--bdh', '0px'); }
    requestAnimationFrame(fit);
  }
  const saveUi = () => { try { localStorage.setItem(PKEY, JSON.stringify(ui)); } catch (e) {} };
  function step(d) { if (mob()) ui.h = Math.min(85, Math.max(25, (ui.h || 46) + d * 10)); else ui.w = Math.min(75, Math.max(22, (ui.w || 40) + d * 8)); el.classList.remove('full'); saveUi(); applySize(); }
  const grip = el.querySelector('.bd-grip');
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId); el.classList.remove('full'); el.classList.add('drag');
    const mv = (ev) => {
      if (mob()) ui.h = Math.min(85, Math.max(25, (innerHeight - ev.clientY) / innerHeight * 100));
      else ui.w = Math.min(75, Math.max(22, ev.clientX / innerWidth * 100));
      applySize();
    };
    const up = () => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); el.classList.remove('drag'); saveUi(); };
    grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up);
  });

  // ---------- الرسم ----------
  function fit() {
    const r = wrap.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    if (!r.width) return;
    cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d));
    cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0); draw();
  }
  function paint(s) {
    ctx.save();
    ctx.globalCompositeOperation = s.t === 'er' ? 'destination-out' : 'source-over';
    ctx.globalAlpha = s.t === 'hl' ? 0.3 : 1;
    ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.lineCap = ctx.lineJoin = 'round';
    const p = s.p; ctx.beginPath();
    if (s.t === 'line') { ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); }
    else if (s.t === 'rect') ctx.rect(Math.min(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.abs(p[1][0] - p[0][0]), Math.abs(p[1][1] - p[0][1]));
    else if (s.t === 'circ') { const cx = (p[0][0] + p[1][0]) / 2, cy = (p[0][1] + p[1][1]) / 2; ctx.ellipse(cx, cy, Math.abs(p[1][0] - p[0][0]) / 2 + .1, Math.abs(p[1][1] - p[0][1]) / 2 + .1, 0, 0, Math.PI * 2); }
    else {
      ctx.moveTo(p[0][0], p[0][1]);
      if (p.length === 1) ctx.lineTo(p[0][0] + 0.1, p[0][1]);
      for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    }
    ctx.stroke(); ctx.restore();
  }
  function draw() {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
    strokes.forEach(paint); hint.hidden = strokes.length > 0;
  }
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const pr = e.pointerType === 'pen' && e.pressure ? 0.6 + e.pressure : 1, base = SIZES[size];
    const w = tool === 'er' ? base * 5 + 8 : tool === 'hl' ? base * 3 + 8 : base * pr;
    const p0 = pos(e);
    cur = { t: tool, c: color, w, p: ['line', 'rect', 'circ'].includes(tool) ? [p0, p0] : [p0] };
    strokes.push(cur); redo = []; draw();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!cur) return; e.preventDefault();
    if (['line', 'rect', 'circ'].includes(cur.t)) {
      let q = pos(e);
      if (e.shiftKey && cur.t === 'line') { const dx = q[0] - cur.p[0][0], dy = q[1] - cur.p[0][1]; if (Math.abs(dx) > Math.abs(dy)) q = [q[0], cur.p[0][1]]; else q = [cur.p[0][0], q[1]]; }
      cur.p[1] = q;
    } else (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach((ev) => cur.p.push(pos(ev)));
    draw();
  });
  const end = () => { if (cur) { cur = null; persist(); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  // ---------- الحفظ لكل سؤال ----------
  function persist() {
    if (strokes.length) store[key] = { s: strokes, d: Date.now() }; else delete store[key];
    const ks = Object.keys(store); if (ks.length > 80) ks.sort((a, b) => store[a].d - store[b].d).slice(0, ks.length - 80).forEach((k) => delete store[k]);
    try { localStorage.setItem(SKEY, JSON.stringify(store)); } catch (e) { /* المساحة ممتلئة: نحذف أقدم سبورات */ ks.sort((a, b) => store[a].d - store[b].d).slice(0, 20).forEach((k) => delete store[k]); try { localStorage.setItem(SKEY, JSON.stringify(store)); } catch (e2) {} }
  }
  function setKey(k, label) {
    k = k || 'free';
    $k.textContent = label ? '· ' + label : '';
    if (k === key) return;
    key = k; strokes = store[k] ? store[k].s.slice() : []; redo = []; draw();
  }
  const $k = el.querySelector('#bd-k');

  // ---------- الأزرار ----------
  el.querySelector('.bd-bar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { tool = b.dataset.t; el.querySelectorAll('.bd-tool').forEach((x) => x.classList.toggle('on', x === b)); cv.dataset.t = tool; }
    else if (b.dataset.c) { color = b.dataset.c; if (tool === 'er') { tool = 'pen'; el.querySelectorAll('.bd-tool').forEach((x) => x.classList.toggle('on', x.dataset.t === 'pen')); } el.querySelectorAll('.bd-c').forEach((x) => x.classList.toggle('on', x === b)); }
    else if (b.dataset.s) { size = +b.dataset.s; el.querySelectorAll('.bd-s').forEach((x) => x.classList.toggle('on', x === b)); }
    else act(b.dataset.a);
  });
  function act(a) {
    if (a === 'undo') { if (strokes.length) { redo.push(strokes.pop()); draw(); persist(); } }
    else if (a === 'redo') { if (redo.length) { strokes.push(redo.pop()); draw(); persist(); } }
    else if (a === 'clear') { if (strokes.length) { redo = strokes.slice().reverse(); strokes = []; draw(); persist(); } }
    else if (a === 'bg') { bg = (bg + 1) % BGS.length; ui.bg = bg; saveUi(); setBg(); }
    else if (a === 'png') {
      const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; const x = c2.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(cv, 0, 0);
      const a2 = document.createElement('a'); a2.download = 'سبورة.png'; a2.href = c2.toDataURL('image/png'); a2.click();
    }
    else if (a === 'smaller') step(-1);
    else if (a === 'bigger') step(1);
    else if (a === 'full') { el.classList.toggle('full'); el.querySelector('[data-a="full"]').classList.toggle('on', el.classList.contains('full')); applySize(); }
    else if (a === 'close') toggle(false);
  }
  function setBg() { wrap.className = 'bd-wrap bg-' + BGS[bg][0]; el.querySelector('#bd-bgn').textContent = BGS[bg][1]; }
  bg = ui.bg || 0; setBg();

  function toggle(on) {
    const show = on == null ? el.hidden : on;
    el.hidden = !show; document.body.classList.toggle('bd-open', show);
    document.querySelectorAll('.bdbtn').forEach((b) => b.classList.toggle('on', show));
    if (show) applySize(); else { el.classList.remove('full'); el.querySelector('[data-a="full"]').classList.remove('on'); }
  }
  window.addEventListener('resize', () => { if (!el.hidden) applySize(); });
  document.addEventListener('keydown', (e) => {
    if (el.hidden) return;
    if (e.key === 'Escape') { if (el.classList.contains('full')) act('full'); else toggle(false); }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); act(e.shiftKey ? 'redo' : 'undo'); }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); act('redo'); }
  });
  document.addEventListener('click', (e) => { const b = e.target.closest('.bdbtn'); if (b) toggle(); });
  if (window.BKEY) setKey(window.BKEY[0], window.BKEY[1]);
  window.BOARD = { toggle, setKey, clear: () => act('clear'), get open() { return !el.hidden; } };
})();
