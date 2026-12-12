// سبورة للحل: تنفتح جنب السؤال، تشتغل بالماوس واللمس والقلم
(function () {
  const COLORS = [['#1f2a14', 'أسود'], ['#2f6b2a', 'أخضر'], ['#c0392b', 'أحمر'], ['#1f5fae', 'أزرق']];
  const el = document.createElement('div');
  el.id = 'wboard'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'سبورة');
  el.innerHTML = `<div class="bd-bar">
      <b class="bd-t">سبورة ✏️</b>
      <div class="bd-tools">
        ${COLORS.map((c, i) => `<button type="button" class="bd-c ${i ? '' : 'on'}" data-c="${c[0]}" style="--c:${c[0]}" aria-label="قلم ${c[1]}" title="قلم ${c[1]}"></button>`).join('')}
        <button type="button" class="bd-b" data-w="1" title="خط رفيع">رفيع</button>
        <button type="button" class="bd-b" data-er title="ممحاة">ممحاة 🧽</button>
        <button type="button" class="bd-b" data-undo title="تراجع">تراجع ↶</button>
        <button type="button" class="bd-b" data-clear title="مسح الكل">مسح 🗑️</button>
      </div>
      <button type="button" class="bd-b bd-x" data-close title="إغلاق">إغلاق ✕</button>
    </div>
    <div class="bd-wrap"><canvas></canvas><div class="bd-hint">اكتب وحل هنا بالماوس أو بإصبعك ✍️</div></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), wrap = el.querySelector('.bd-wrap'), hint = el.querySelector('.bd-hint');
  let strokes = [], cur = null, color = COLORS[0][0], thin = false, eraser = false;

  function size() {
    const r = wrap.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d);
    cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0); draw();
  }
  function line(s) {
    ctx.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
    ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); const p = s.p;
    ctx.moveTo(p[0][0], p[0][1]);
    if (p.length === 1) ctx.lineTo(p[0][0] + 0.1, p[0][1]);
    for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
    if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    ctx.stroke();
  }
  function draw() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); strokes.forEach(line); hint.hidden = strokes.length > 0; }
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const pr = e.pointerType === 'pen' && e.pressure ? 0.6 + e.pressure : 1;
    cur = { c: color, w: (eraser ? 26 : thin ? 2 : 3.5) * pr, e: eraser, p: [pos(e)] }; strokes.push(cur); draw();
  });
  cv.addEventListener('pointermove', (e) => { if (!cur) return; e.preventDefault(); (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach((ev) => cur.p.push(pos(ev))); draw(); });
  const end = () => { cur = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  el.querySelector('.bd-bar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { color = b.dataset.c; eraser = false; el.querySelectorAll('.bd-c').forEach((x) => x.classList.toggle('on', x === b)); el.querySelector('[data-er]').classList.remove('on'); }
    else if ('w' in b.dataset) { thin = !thin; b.classList.toggle('on', thin); }
    else if ('er' in b.dataset) { eraser = !eraser; b.classList.toggle('on', eraser); }
    else if ('undo' in b.dataset) { strokes.pop(); draw(); }
    else if ('clear' in b.dataset) { strokes = []; draw(); }
    else if ('close' in b.dataset) toggle(false);
  });
  function toggle(on) {
    const show = on == null ? el.hidden : on;
    el.hidden = !show; document.body.classList.toggle('bd-open', show);
    document.querySelectorAll('.bdbtn').forEach((b) => b.classList.toggle('on', show));
    if (show) requestAnimationFrame(size);
  }
  window.addEventListener('resize', () => { if (!el.hidden) size(); });
  document.addEventListener('keydown', (e) => {
    if (el.hidden) return;
    if (e.key === 'Escape') toggle(false);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); strokes.pop(); draw(); }
  });
  document.addEventListener('click', (e) => { const b = e.target.closest('.bdbtn'); if (b) toggle(); });
  window.BOARD = { toggle, clear: () => { strokes = []; draw(); } };
})();
