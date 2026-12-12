// دفتر الأخطاء ، تحدّي السرعة ، الشارات ، تقدير الدرجة ، وتحليل الوقت
(function () {
  const A = window.APP, AR = A.AR, LET = A.LET, $ = (id) => document.getElementById(id);
  const st = () => { const s = A.st; s.mk = s.mk || {}; s.ch = s.ch || {}; return s; };
  const LAW = {}; DATA.forEach((sec, s) => sec.laws.forEach((law, l) => { LAW[law.key] = { s, l, law }; }));
  const MQ = {}; DATA.forEach((sec, s) => sec.laws.forEach((law, l) => law.qs.forEach((q) => { MQ['m' + q.p] = { s, l, q }; })));
  const PO = {}; POOL.forEach((x) => { PO[x.i] = x; });
  const lawT = (s, l) => (DATA[s] && DATA[s].laws[l] ? DATA[s].laws[l].title : DATA[s] ? DATA[s].title : '');
  const href = (s, l) => (l != null && l >= 0 ? `#sec${s}-l${l}` : `#sec${s}`);
  const SRC = { law: 'تدريب القانون', app: 'طبّق', exam: 'الاختبار', ch: 'تحدّي السرعة', redo: 'الدفتر' };
  const subL = (id) => { if (id[0] === 'a') { const m = id.match(/#(\d+)$/); return '· تمرين ' + AR((m ? +m[1] : 0) + 1); } return id[0] === 'm' ? '· سؤال تسريبات' : '· سؤال اختبار'; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // سؤال من المعرّف: نص أو صورة
  function qOf(id) {
    if (id[0] === 'a') {
      const m = id.slice(1).match(/^(.+?)(?:#(\d+))?$/), key = m[1], n = m[2] ? +m[2] : 0, L = LAW[key]; if (!L) return null;
      const P = n === 0 && L.law.app ? L.law.app : window.GEN && GEN.get(key, n); if (!P) return null;
      return { id, kind: 'txt', s: L.s, l: L.l, P, k: P.a, sol: P.s };
    }
    const x = PO[id], m = MQ[id];
    if (!x && !m) return null;
    return { id, kind: 'img', s: m ? m.s : x.s, l: m ? m.l : x.l != null ? x.l : -1, k: m ? m.q.ans : x.a, sol: m ? m.q.sol : '', c: x ? x.c : 0, r: m ? m.q.rep : x ? x.r : 0 };
  }

  // ========== دفتر الأخطاء ==========
  function mkItems() {
    const by = {};
    st().log.forEach((e) => {
      if (!e.i) return;
      const o = by[e.i] || (by[e.i] = { id: e.i, s: e.s, l: e.l, n: 0, w: 0, src: {}, wd: 0, wa: '', t: null });
      o.n++; o.src[e.src] = 1; if (!e.ok) { o.w++; o.wd = e.d; o.wa = e.a; o.t = e.t; }
    });
    const all = Object.values(by).filter((o) => o.w > 0), mk = st().mk;
    return { open: all.filter((o) => (mk[o.id] || 0) < 2 || o.id === mkKeep).sort((a, b) => b.wd - a.wd), done: all.filter((o) => (mk[o.id] || 0) >= 2) };
  }
  let mkF = 'all', mkCur = null, mkShown = 0, mkKeep = null;
  const FIL = [['all', 'الكل'], ['m', 'التسريبات'], ['a', 'التمارين'], ['exam', 'الاختبارات']];
  const pass = (o) => mkF === 'all' || (mkF === 'exam' ? o.src.exam : o.id[0] === mkF || (mkF === 'm' && o.id[0] === 's'));
  window.renderMistakes = function () {
    const box = $('mk-body'); if (!box) return;
    const { open, done } = mkItems(), list = open.filter(pass);
    $('mk-head').innerHTML = `<span class="mk-stat">باقي <b>${AR(open.length)}</b></span><span class="mk-stat ok">أتقنت <b>${AR(done.length)}</b> ✅</span>
      <div class="mk-fil">${FIL.map(([k, t]) => `<button type="button" class="chip ${mkF === k ? 'on' : ''}" data-f="${k}">${t}</button>`).join('')}</div>`;
    $('mk-head').querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { mkF = b.dataset.f; mkCur = null; renderMistakes(); });
    if (!open.length) {
      box.innerHTML = `<div class="ana-empty"><div style="font-size:46px">${done.length ? '🏆' : '📕'}</div>${done.length ? `<b>دفترك فاضي!</b> أتقنت ${AR(done.length)} سؤال كنت غلطان فيه.` : '<b>ما عندك أخطاء للحين.</b> أي سؤال تغلط فيه (في القوانين أو التمارين أو الاختبار) ينحفظ هنا عشان تحله مرة ثانية.'}
        <br><small>السؤال يطلع من الدفتر لما تحله صح مرتين ورا بعض.</small></div>`; return;
    }
    if (!list.length) { box.innerHTML = '<div class="ana-empty">ما فيه أخطاء في هذا التصنيف 👌</div>'; return; }
    if (!mkCur || !list.some((o) => o.id === mkCur)) { mkCur = list[0].id; mkShown = 0; }
    const it = list.find((o) => o.id === mkCur), Q = qOf(it.id), m = st().mk[it.id] || 0;
    const fresh = mkShown === 0, ans = fresh ? null : mkShown;
    const lst = list.map((o) => { const mm = st().mk[o.id] || 0;
      return `<button type="button" class="mk-it ${o.id === mkCur ? 'cur' : ''}" data-id="${o.id}"><span class="mk-t">${esc(lawT(o.s, o.l) || 'سؤال')} <small class="mk-sub">${subL(o.id)}</small></span>
        <span class="mk-m"><small>${Object.keys(o.src).filter((k) => k !== 'redo').map((k) => SRC[k] || k).join(' · ')}</small><small>غلطت ${AR(o.w)} ${o.w > 2 ? 'مرات' : 'مرة'}</small><span class="mk-dots" title="يطلع من الدفتر بعد حلّين صح"><i class="${mm >= 1 ? 'on' : ''}"></i><i class="${mm >= 2 ? 'on' : ''}"></i></span></span></button>`; }).join('');
    let qh = '';
    if (!Q) qh = '<p>ما قدرت أعرض هذا السؤال.</p>';
    else if (Q.kind === 'txt') qh = `<div class="appq"><div class="app-t">${Q.P.q}</div></div>
      <div class="aopts">${Q.P.o.map((o, i) => { const x = LET[i]; return `<button type="button" class="aopt opt mko ${ans ? (x === Q.k ? 'ok' : x === ans ? 'no' : '') : ''}" data-l="${x}" ${ans ? 'disabled' : ''}><b>${x}</b><span>${o}</span></button>`; }).join('')}</div>`;
    else qh = `<div class="mk-q">${QI(Q.id, 'q-img')}</div><div class="opts mk-opts">${LET.map((x) => `<button type="button" class="opt mko ${ans ? (x === Q.k ? 'ok' : x === ans ? 'no' : '') : ''}" data-l="${x}" ${ans ? 'disabled' : ''}>${x}</button>`).join('')}</div>`;
    const prev = it.wa ? `إجابتك الغلط آخر مرة: <b>(${it.wa})</b>` : 'تركته بدون إجابة آخر مرة';
    box.innerHTML = `<div class="mk-list">${lst}</div>
      <section class="mk-pan">
        <div class="mk-ph"><a href="${href(it.s, it.l)}" class="mk-law">${esc(lawT(it.s, it.l))} ←</a><span class="mk-prev">${prev}${it.t != null ? ` · أخذت ${AR(it.t)} ث` : ''}</span></div>
        <div class="mk-qb">${qh}
        <div class="fb ${ans ? (ans === Q.k ? 'ok' : 'no') : ''}">${ans ? (ans === Q.k ? (m >= 2 ? 'صح! أتقنته وطلع من الدفتر 🎉' : 'صح! حله صح مرة ثانية ويطلع من الدفتر 👍') : `غلط، الصحيحة (${Q.k}) — يرجع العدّاد من الصفر ❌`) : 'حله من جديد — بعد حلّين صح ورا بعض يطلع من الدفتر'}</div>
        ${ans && Q.sol ? `<div class="sol"><b>الشرح:</b> ${Q.sol}</div>` : ans ? `<div class="sol"><b>الإجابة: (${Q.k})</b> · <a href="${href(it.s, it.l)}">راجع القانون</a></div>` : ''}</div>
        <div class="mk-f"><button type="button" class="nb sec bdbtn">سبورة ✏️</button><span class="sp"></span><button type="button" class="nb pri" id="mk-next">${ans ? 'اللي بعده ←' : 'تخطّاه ←'}</button></div>
      </section>`;
    QIload(box);
    if (Q) { window.BKEY = [Q.id, 'دفتر الأخطاء']; if (window.BOARD) BOARD.setKey(Q.id, 'دفتر الأخطاء'); }
    box.querySelectorAll('.mk-it').forEach((b) => b.onclick = () => { mkCur = b.dataset.id; mkShown = 0; mkKeep = null; renderMistakes(); });
    const t0 = Date.now();
    box.querySelectorAll('.mko:not(:disabled)').forEach((b) => b.onclick = () => {
      const x = b.dataset.l, ok = x === Q.k ? 1 : 0, s = st();
      s.log.push({ i: Q.id, s: Q.s, l: Q.l, c: Q.c || 0, r: Q.r || 0, a: x, k: Q.k, ok, t: Math.round((Date.now() - t0) / 1000), src: 'redo', d: Date.now() });
      s.mk[Q.id] = ok ? (s.mk[Q.id] || 0) + 1 : 0; mkShown = x; mkKeep = Q.id; A.save(); A.refresh(); renderMistakes();
    });
    $('mk-next').onclick = () => { const i = list.findIndex((o) => o.id === mkCur), nx = list[i + 1] || list[0]; mkCur = nx.id; mkShown = 0; mkKeep = null; renderMistakes(); };
  };
  function mkCount() { const c = $('mk-cnt'); if (c) { const n = mkItems().open.length; c.textContent = n ? AR(n > 99 ? 99 : n) : ''; c.hidden = !n; } }

  // ========== تحدّي السرعة ==========
  const DUR = 120;
  const CH = { key: null, run: 0, i: 0, sc: 0, n: 0, end: 0, tm: null, lock: false, wrong: 0 };
  function chHtml() {
    const opts = DATA.map((sec) => `<optgroup label="${esc(sec.title)}">${sec.laws.map((l) => `<option value="${l.key}">${esc(l.title)}</option>`).join('')}</optgroup>`).join('');
    const d = document.createElement('div'); d.id = 'chal'; d.hidden = true;
    d.innerHTML = `<div class="ch-card"><button type="button" class="m-close ch-x" aria-label="إغلاق">✕</button><div id="ch-b"></div></div>`;
    document.body.appendChild(d);
    d.querySelector('.ch-x').onclick = () => chClose();
    CH.opts = opts;
  }
  chHtml();
  function chStartScreen(key) {
    CH.key = key || CH.key || DATA[0].laws[0].key;
    const r = st().ch[CH.key];
    $('ch-b').innerHTML = `<div class="ch-intro"><div class="ch-big">⚡</div><h3>تحدّي السرعة</h3>
      <p>عندك <b>دقيقتين</b>: جاوب أكبر عدد ممكن صح من تمارين قانون واحد. الغلط ما ينقص نقاط بس يضيّع وقتك.</p>
      <label class="ch-sel">القانون: <select id="ch-law">${CH.opts}</select></label>
      <p class="ch-rec" id="ch-rec"></p>
      <div class="m-act"><button type="button" class="btn-green" id="ch-go">ابدأ ⚡</button></div></div>`;
    const sel = $('ch-law'); sel.value = CH.key;
    const rec = () => { const r2 = st().ch[sel.value]; $('ch-rec').innerHTML = r2 ? `🏆 أفضل رقم لك هنا: <b>${AR(r2.best)}</b> صح (لعبت ${AR(r2.runs)} ${r2.runs > 2 ? 'مرات' : 'مرة'})` : 'ما لعبت هذا القانون قبل — سجّل أول رقم!'; };
    sel.onchange = () => { CH.key = sel.value; rec(); }; rec();
    $('ch-go').onclick = chGo;
  }
  function chGo() {
    const r = st().ch[CH.key] || { best: 0, runs: 0 };
    Object.assign(CH, { run: r.runs, i: 0, sc: 0, n: 0, wrong: 0, lock: false, end: Date.now() + DUR * 1000 });
    chQ(); clearInterval(CH.tm); CH.tm = setInterval(chTick, 250);
  }
  const chIdx = () => 300 + ((CH.run * 37 + CH.i) % 400);
  function chTick() {
    const left = Math.max(0, (CH.end - Date.now()) / 1000), b = $('ch-bar'), t = $('ch-time');
    if (b) b.style.width = (left / DUR * 100) + '%';
    if (t) t.textContent = AR(Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0'));
    if (left <= 0) chEnd();
  }
  function chQ() {
    const P = GEN.get(CH.key, chIdx());
    if (!P) { chEnd(); return; }
    CH.P = P; CH.t0 = Date.now();
    window.BKEY = ['ch:' + CH.key, 'تحدّي السرعة']; if (window.BOARD) BOARD.setKey('ch:' + CH.key, 'تحدّي السرعة');
    $('ch-b').innerHTML = `<div class="ch-top"><span>⚡ ${esc(LAW[CH.key].law.title)}</span><b id="ch-time"></b><span class="ch-sc">✅ <b>${AR(CH.sc)}</b> · ❌ <b>${AR(CH.wrong)}</b></span></div>
      <div class="ch-tb"><i id="ch-bar"></i></div>
      <div class="appq"><div class="app-t">${P.q}</div></div>
      <div class="aopts">${P.o.map((o, i) => `<button type="button" class="aopt opt cho" data-l="${LET[i]}"><b>${LET[i]}</b><span>${o}</span></button>`).join('')}</div>
      <div class="ch-f"><button type="button" class="nb sec bdbtn">سبورة ✏️</button><button type="button" class="nb sec" id="ch-skip">تخطّي ⏭️</button></div>`;
    chTick();
    $('ch-b').querySelectorAll('.cho').forEach((b) => b.onclick = () => {
      if (CH.lock) return; CH.lock = true;
      const x = b.dataset.l, ok = x === P.a, L = LAW[CH.key];
      st().log.push({ i: 'a' + CH.key + '#' + chIdx(), s: L.s, l: L.l, c: 0, r: 0, a: x, k: P.a, ok: ok ? 1 : 0, t: Math.round((Date.now() - CH.t0) / 1000), src: 'ch', d: Date.now() });
      if (ok) CH.sc++; else CH.wrong++; CH.n++;
      b.classList.add(ok ? 'ok' : 'no'); if (!ok) $('ch-b').querySelector(`.cho[data-l="${P.a}"]`).classList.add('ok');
      setTimeout(() => { CH.lock = false; CH.i++; if (Date.now() < CH.end) chQ(); }, ok ? 350 : 1100);
    });
    $('ch-skip').onclick = () => { CH.i++; chQ(); };
  }
  function chEnd() {
    clearInterval(CH.tm); CH.tm = null;
    const s = st(), r = s.ch[CH.key] || { best: 0, runs: 0 }, rec = CH.sc > r.best;
    s.ch[CH.key] = { best: Math.max(r.best, CH.sc), runs: r.runs + 1, last: CH.sc, d: Date.now() };
    A.save(); A.refresh();
    $('ch-b').innerHTML = `<div class="ch-intro"><div class="ch-big">${rec ? '🏆' : CH.sc >= 5 ? '💪' : '⏱️'}</div><h3>${rec ? 'رقم قياسي جديد!' : 'خلص الوقت'}</h3>
      <div class="score"><span style="background:var(--ok-bg);color:var(--ok)">${AR(CH.sc)} صح ✓</span>${CH.wrong ? `<span style="background:var(--no-bg);color:var(--no)">${AR(CH.wrong)} غلط ✗</span>` : ''}</div>
      <p>أفضل رقم لك في «${esc(LAW[CH.key].law.title)}»: <b>${AR(s.ch[CH.key].best)}</b>${CH.wrong ? ' · أخطاؤك انحفظت في <a href="#mistakes" id="ch-mk">دفتر الأخطاء 📕</a>' : ''}</p>
      <div class="m-act"><button type="button" class="btn-green" id="ch-again">مرة ثانية 🔁</button><button type="button" class="btn-gray" id="ch-other">قانون ثاني</button></div></div>`;
    $('ch-again').onclick = chGo; $('ch-other').onclick = () => chStartScreen(CH.key);
    const mk = $('ch-mk'); if (mk) mk.onclick = () => chClose();
  }
  function chOpen(key) { $('chal').hidden = false; document.body.classList.add('ch-on'); chStartScreen(key); }
  function chClose() { clearInterval(CH.tm); CH.tm = null; $('chal').hidden = true; document.body.classList.remove('ch-on'); if (window.BOARD && BOARD.open) BOARD.toggle(false); }
  document.addEventListener('keydown', (e) => {
    if ($('chal').hidden) return;
    if (e.key === 'Escape' && !(window.BOARD && BOARD.open)) chClose();
    const x = { '1': 'أ', '2': 'ب', '3': 'ج', '4': 'د' }[e.key]; if (x) { const b = $('ch-b').querySelector(`.cho[data-l="${x}"]`); if (b) b.click(); }
  });
  window.CHAL = { open: chOpen };

  // ========== الشارات ==========
  function facts() {
    const s = st(), log = s.log, sc = log.filter((e) => e.ok).length;
    let run = 0, best = 0; log.forEach((e) => { if (e.ok) { run++; best = Math.max(best, run); } else run = 0; });
    const days = new Set(log.map((e) => new Date(e.d).toDateString())).size;
    const secDone = DATA.map((sec, i) => sec.laws.every((_, l) => s.got[`sec${i}-l${l}`]));
    const appDone = Object.values(s.app || {}).filter((v) => v && typeof v === 'object' && Object.keys(v.a || {}).length >= 5).length;
    const ex = s.exams, pct = (x) => x.right / x.n;
    const mkDone = Object.values(s.mk || {}).filter((v) => v >= 2).length;
    const chBest = Math.max(0, ...Object.values(s.ch || {}).map((v) => v.best || 0));
    const fast = log.filter((e) => e.ok && e.t != null && e.t > 0 && e.t < 60 && e.src !== 'ch').length;
    return { n: log.length, sc, best, days, secDone, appDone, ex, pct, mkDone, chBest, fast };
  }
  const BADGES = [
    ['first', '🌱', 'البداية', 'أول إجابة صح', (f) => f.sc >= 1],
    ['s10', '🔥', 'على نار', '١٠ إجابات صح ورا بعض', (f) => f.best >= 10],
    ['s25', '🚀', 'ما يوقفك شي', '٢٥ إجابة صح ورا بعض', (f) => f.best >= 25],
    ['q100', '💯', 'مية سؤال', 'حليت ١٠٠ سؤال', (f) => f.n >= 100],
    ['q500', '🏋️', 'مثابر', 'حليت ٥٠٠ سؤال', (f) => f.n >= 500],
    ['fast', '⏱️', 'سريع ودقيق', '٢٠ إجابة صح في أقل من دقيقة لكل سؤال', (f) => f.fast >= 20],
    ['d3', '📆', 'ثلاث أيام', 'ذاكرت في ٣ أيام مختلفة', (f) => f.days >= 3],
    ['d7', '🌟', 'أسبوع كامل', 'ذاكرت في ٧ أيام مختلفة', (f) => f.days >= 7],
    ['ex1', '📝', 'أول اختبار', 'خلّصت أول اختبار محاكي', (f) => f.ex.length >= 1],
    ['ex5', '🗂️', 'متعوّد', 'خلّصت ٥ اختبارات محاكية', (f) => f.ex.length >= 5],
    ['ex80', '🎯', 'في الهدف', 'اختبار محاكي بـ ٨٠٪ أو أكثر', (f) => f.ex.some((x) => f.pct(x) >= 0.8)],
    ['hard80', '🏆', 'الصعب سهل', 'اختبار صعب بـ ٨٠٪ أو أكثر', (f) => f.ex.some((x) => x.lv === 3 && f.pct(x) >= 0.8)],
    ['sec1', '📂', 'أول ملف', 'خلّصت كل قوانين ملف واحد', (f) => f.secDone.some(Boolean)],
    ['secAll', '👑', 'خلّصت التأسيس', 'خلّصت كل الملفات', (f) => f.secDone.every(Boolean)],
    ['app20', '🧪', 'يطبّق', 'خلّصت تمارين «طبّق» في ٢٠ قانون', (f) => f.appDone >= 20],
    ['mk10', '📕', 'يتعلم من غلطه', 'أتقنت ١٠ أسئلة من دفتر الأخطاء', (f) => f.mkDone >= 10],
    ['ch10', '⚡', 'برق', '١٠ إجابات صح في تحدّي السرعة', (f) => f.chBest >= 10]
  ];
  window.checkBadges = function () {
    const s = st(); mkCount();
    const silent = !s.bdg; s.bdg = s.bdg || {};
    const f = facts(), nw = [];
    BADGES.forEach(([id, em, t, , ok]) => { if (!s.bdg[id] && ok(f)) { s.bdg[id] = Date.now(); nw.push(em + ' ' + t); } });
    if (nw.length || silent) A.save();
    if (nw.length && !silent) A.toast('🏅 شارة جديدة: ' + nw.join(' · '));
  };

  // ========== تقدير الدرجة ==========
  const LVF = { 0: 1, 1: 0.88, 2: 1, 3: 1.08 };
  function estimate() {
    const ex = st().exams; if (!ex.length) return null;
    const L = ex.slice(-8); let sw = 0, sv = 0;
    L.forEach((x, i) => { const w = Math.pow(0.75, L.length - 1 - i), v = Math.min(100, (x.right / x.n) * 100 * (LVF[x.lv || 0] || 1)); sw += w; sv += w * v; });
    const est = Math.round(sv / sw), spread = Math.round(Math.max(4, 14 / Math.sqrt(L.length)));
    return { est, lo: Math.max(0, est - spread), hi: Math.min(100, est + spread), L };
  }

  // ========== صفحة إنجازاتي ==========
  window.renderMe = function () {
    const box = $('me-body'); if (!box) return;
    const s = st(), f = facts(), E = estimate(), LVN = ['مختلط', 'سهل', 'متوسط', 'صعب'];
    const est = E ? `<div class="me-est"><div class="me-num"><b>${AR(E.est)}٪</b><small>بين ${AR(E.lo)}٪ و ${AR(E.hi)}٪</small></div>
        <div class="me-spark">${E.L.map((x) => { const p = Math.round(x.right / x.n * 100); return `<span title="${AR(p)}٪ · ${LVN[x.lv || 0]}"><i style="height:${Math.max(6, p)}%" class="l${x.lv || 0}"></i><small>${AR(p)}</small></span>`; }).join('')}</div></div>
        <p class="ana-note">تقدير تقريبي لنسبتك في القسم الكمي من آخر ${AR(E.L.length)} ${E.L.length > 2 ? 'اختبارات' : 'اختبار'} محاكي (الأحدث له وزن أكبر، والمستوى الصعب يرفع التقدير والسهل ينزّله). <b>مو درجة رسمية.</b> ${E.L.length < 3 ? 'كل ما حليت اختبارات أكثر صار التقدير أدق.' : ''}</p>`
      : `<div class="ana-empty" style="padding:14px">ما حليت اختبار محاكي للحين. حل واحد وأطلع لك تقدير لدرجتك.<div class="m-act"><button type="button" class="btn-green" id="me-ex">📝 اختبار محاكي</button></div></div>`;
    const earned = BADGES.filter((b) => s.bdg && s.bdg[b[0]]).length;
    const recs = Object.entries(s.ch || {}).sort((a, b) => b[1].best - a[1].best).slice(0, 5);
    box.innerHTML = `<div class="me-grid">
      <div class="ana-card"><h3>🎓 تقدير درجتك</h3>${est}</div>
      <div class="ana-card"><h3>⚡ تحدّي السرعة</h3>
        <p class="ana-note" style="margin-top:0">دقيقتين، قانون واحد، أكبر عدد صح.</p>
        ${recs.length ? recs.map(([k, v]) => `<div class="ana-law"><span>${esc(LAW[k] ? LAW[k].law.title : k)}</span><b>🏆 ${AR(v.best)}</b></div>`).join('') : '<p class="ana-note">ما سجّلت أرقام للحين.</p>'}
        <div class="m-act"><button type="button" class="btn-green" id="me-ch">ابدأ تحدّي ⚡</button></div></div>
      <div class="ana-card me-b"><h3>🏅 الشارات <small>${AR(earned)} من ${AR(BADGES.length)}</small></h3>
        <div class="bdg-g">${BADGES.map(([id, em, t, d]) => { const on = s.bdg && s.bdg[id]; return `<div class="bdg ${on ? 'on' : ''}" title="${esc(d)}"><span class="bdg-i">${on ? em : '🔒'}</span><span><b>${t}</b><small>${d}</small></span></div>`; }).join('')}</div>
        <h4 class="me-h4">ملفاتك 📂</h4>
        <div class="me-secs">${DATA.map((sec, i) => `<a href="#sec${i}" class="me-sec ${f.secDone[i] ? 'on' : ''}" style="--c:${A.COL[i]}" title="${esc(sec.title)}"><span>${sec.emoji}</span><small>${esc(sec.title)}</small></a>`).join('')}</div>
      </div></div>`;
    const ex = $('me-ex'); if (ex) ex.onclick = () => window.EXAM && EXAM.mixed();
    $('me-ch').onclick = () => { const w = weakest(); chOpen(w); };
  };
  function weakest() {
    const by = {}; st().log.forEach((e) => { if (e.l >= 0 && DATA[e.s] && DATA[e.s].laws[e.l]) { const k = DATA[e.s].laws[e.l].key; (by[k] = by[k] || [0, 0]); by[k][0]++; if (!e.ok) by[k][1]++; } });
    const w = Object.entries(by).filter(([, v]) => v[0] >= 2).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0])[0];
    return w ? w[0] : CH.key || DATA[0].laws[0].key;
  }

  // ========== الوقت في تحليل الأخطاء ==========
  const baseAna = window.renderAnalysis;
  window.renderAnalysis = function () {
    baseAna();
    const box = $('ana-body'); if (!box) return;
    const tl = st().log.filter((e) => e.t != null && e.t > 0 && e.a && e.src !== 'ch');
    if (tl.length < 5) return;
    const avg = tl.reduce((a, e) => a + e.t, 0) / tl.length, by = {};
    tl.forEach((e) => { if (e.l >= 0 && DATA[e.s] && DATA[e.s].laws[e.l]) { const k = e.s + '-' + e.l; (by[k] = by[k] || { s: e.s, l: e.l, t: 0, n: 0, ok: 0 }); by[k].t += e.t; by[k].n++; by[k].ok += e.ok ? 1 : 0; } });
    const L = Object.values(by).filter((o) => o.n >= 2).map((o) => ({ ...o, a: o.t / o.n })).sort((a, b) => b.a - a.a);
    const row = (o) => `<a class="ana-law" href="${href(o.s, o.l)}"><span>${esc(lawT(o.s, o.l))}</span><b class="${o.a > 75 ? 'slow' : o.a <= 45 ? 'fast' : ''}">${AR(Math.round(o.a))} ث</b></a>`;
    const card = document.createElement('div'); card.className = 'ana-card';
    card.innerHTML = `<h3>⏱️ وقتك في الحل</h3>
      <p class="ana-note" style="margin-top:0">متوسط وقتك <b>${AR(Math.round(avg))} ثانية</b> للسؤال، والمطلوب في الاختبار تقريباً <b>${AR(60)}</b> ثانية ${avg <= 60 ? '— ممتاز 👌' : '— تحتاج تسرّع شوي'}.</p>
      ${L.length >= 2 ? `<div class="ana-grid"><div><h4 class="me-h4">🐢 أبطأ القوانين</h4>${L.slice(0, 3).map(row).join('')}</div><div><h4 class="me-h4">⚡ أسرع القوانين</h4>${L.slice(-3).reverse().map(row).join('')}</div></div>` : '<p class="ana-note">حل أكثر من سؤال في نفس القانون عشان أقارن سرعتك بين القوانين.</p>'}
      <div class="m-act"><button type="button" class="btn-gray" id="ana-ch">⚡ درّب سرعتك في ${L.length ? esc(lawT(L[0].s, L[0].l)) : 'تحدّي'}</button></div>`;
    const rec = box.querySelector('.ana-card.rec'); box.insertBefore(card, rec || null);
    $('ana-ch').onclick = () => chOpen(L.length ? DATA[L[0].s].laws[L[0].l].key : weakest());
  };

  // زر التحدّي داخل «طبّق»
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-chal]'); if (b) chOpen(b.dataset.chal); });
  checkBadges();
  if (location.hash === '#mistakes') renderMistakes();
  if (location.hash === '#me') renderMe();
  if (!$('v-analysis').hidden) window.renderAnalysis();
})();
