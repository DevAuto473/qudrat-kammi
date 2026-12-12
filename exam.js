// الاختبار المحاكي + تحليل الأخطاء
(function () {
  const A = window.APP, AR = A.AR;
  const LET = ['أ', 'ب', 'ج', 'د'];
  const N = 24, MIN = 24;
  const LVN = { 0: '🎲 مختلط', 1: '🟢 سهل', 2: '🟡 متوسط', 3: '🔴 صعب' };
  const LVW = { 0: 'مختلط', 1: 'سهل', 2: 'متوسط', 3: 'صعب' };
  let LVL = 0;
  const SEC = DATA.map((s) => s.emoji + ' ' + s.title);
  const lawTitle = (s, l) => (DATA[s] && DATA[s].laws[l]) ? DATA[s].laws[l].title : '';
  const lawHref = (s, l) => `#sec${s}-l${l}`;
  const secHref = (s) => `#sec${s}`;
  const $ = (id) => document.getElementById(id);
  const mmss = (t) => { t = Math.max(0, Math.round(t)); return AR(String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')); };

  // ========== إحصاءات من السجل ==========
  function stats() {
    const log = A.st.log;
    const bySec = SEC.map(() => ({ n: 0, w: 0 }));
    const byLaw = {};
    log.forEach((e) => {
      if (bySec[e.s]) { bySec[e.s].n++; if (!e.ok) bySec[e.s].w++; }
      if (e.l != null && e.l >= 0) {
        const k = e.s + '-' + e.l; byLaw[k] = byLaw[k] || { s: e.s, l: e.l, n: 0, w: 0 };
        byLaw[k].n++; if (!e.ok) byLaw[k].w++;
      }
    });
    // معدل خطأ مُنعّم: (خطأ + ١) ÷ (محاولات + ٣) حتى لا يحكم من سؤال واحد
    const sm = (o) => (o.w + 1) / (o.n + 3);
    return { log, bySec, byLaw, sm };
  }

  // ========== اختيار الأسئلة ==========
  function pick(weak, lv) {
    const seen = new Set(A.st.log.map((e) => e.i));
    const wrong = new Set(A.st.log.filter((e) => !e.ok).map((e) => e.i));
    const S = stats();
    const secErr = S.bySec.map((o) => S.sm(o));
    const lawErr = {}; Object.values(S.byLaw).forEach((o) => { lawErr[o.s + '-' + o.l] = S.sm(o); });
    const weight = (x) => {
      let w = x.i[0] === 'm' ? Math.sqrt((x.r || 1) + 4) : 2.2;
      if (seen.has(x.i)) w *= 0.25;
      if (weak) {
        w *= 0.3 + 4 * secErr[x.s];
        if (x.l != null && lawErr[x.s + '-' + x.l]) w *= 1 + 3 * lawErr[x.s + '-' + x.l];
        if (wrong.has(x.i)) w *= 10; // أعد عليه الأسئلة اللي غلط فيها
      }
      return w;
    };
    const take = (arr, k) => {
      const a = arr.map((x) => ({ x, w: weight(x) })), out = [];
      while (out.length < k && a.length) {
        let tot = a.reduce((s, o) => s + o.w, 0), r = Math.random() * tot, i = 0;
        for (; i < a.length - 1; i++) { r -= a[i].w; if (r <= 0) break; }
        out.push(a[i].x); a.splice(i, 1);
      }
      return out;
    };
    const base = lv ? POOL.filter((x) => x.d === lv) : POOL;
    const mPool = base.filter((x) => x.i[0] === 'm'), sPool = base.filter((x) => x.i[0] === 's');
    const mix = () => [].concat(...[[1, 6], [2, 12], [3, 6]].map(([d, k]) => { const km = Math.round(k * 17 / N), b = POOL.filter((x) => x.d === d); return take(b.filter((x) => x.i[0] === 'm'), km).concat(take(b.filter((x) => x.i[0] === 's'), k - km)); }));
    const qs = weak ? take(base, N) : !lv ? mix() : take(mPool, 17).concat(take(sPool, N - 17));
    for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
    return qs;
  }

  // ========== واجهة الاختبار ==========
  let E = null, tick = null;
  const ex = $('exam');

  function start(weak, lv) {
    if (lv == null) lv = LVL;
    $('exam-start').hidden = true;
    E = { weak, lv, qs: pick(weak, lv), cur: 0, ans: {}, mark: {}, visit: {}, time: {}, enter: Date.now(), end: Date.now() + MIN * 60000, zoom: 1, t0: Date.now() };
    ex.hidden = false; document.body.classList.add('exam-on');
    $('ex-title').textContent = (weak ? 'القسم الكمي — اختبار نقاط الضعف' : 'القسم الكمي — اختبار محاكي') + (lv ? ' · ' + LVW[lv] : '');
    $('ex-total').textContent = AR(N);
    buildGrid(); go(0);
    clearInterval(tick); tick = setInterval(timer, 1000); timer();
  }
  function timer() {
    const left = (E.end - Date.now()) / 1000;
    $('ex-time').textContent = mmss(left);
    $('ex-time').classList.toggle('low', left < 120);
    $('ex-time-m').textContent = '⏱ ' + mmss(left); $('ex-time-m').classList.toggle('low', left < 120);
    if (left <= 0) finish(true);
  }
  function buildGrid() {
    $('ex-grid').innerHTML = E.qs.map((_, i) => `<button type="button" data-i="${i}">${AR(i + 1)}</button>`).join('');
  }
  function leave() { const q = E.qs[E.cur]; E.time[q.i] = (E.time[q.i] || 0) + (Date.now() - E.enter) / 1000; }
  function go(i) {
    if (E.cur !== i) { leave(); E.enter = Date.now(); }
    E.cur = i; E.visit[i] = 1;
    const q = E.qs[i];
    $('ex-num').textContent = AR(i + 1);
    const img = $('ex-img'); img.innerHTML = QI(q.i); QIload(img, true); window.BKEY = [q.i, 'سؤال ' + AR(E.cur + 1)]; if (window.BOARD) BOARD.setKey(q.i, 'سؤال ' + AR(E.cur + 1));
    img.style.width = Math.min(100, 70 * E.zoom) + '%';
    $('ex-opts').innerHTML = LET.map((L) => `<label class="ex-opt"><input type="radio" name="exo" value="${L}" ${E.ans[i] === L ? 'checked' : ''}> <span>${L}</span></label>`).join('');
    $('ex-opts').style.fontSize = (18 * E.zoom) + 'px';
    $('ex-prev').disabled = i === 0;
    $('ex-mark').classList.toggle('on', !!E.mark[i]);
    $('ex-mark').textContent = E.mark[i] ? '🔖 إلغاء التمييز' : '🔖 تمييز السؤال للمراجعة';
    paint();
  }
  function paint() {
    const done = Object.keys(E.ans).length;
    $('ex-solved').textContent = AR(done);
    let vis = 0, notv = 0;
    E.qs.forEach((_, i) => { if (!E.visit[i]) notv++; else if (!E.ans[i]) vis++; });
    $('c-ans').textContent = AR(done); $('c-left').textContent = AR(N - done);
    $('c-notv').textContent = AR(notv); $('c-vis').textContent = AR(vis);
    $('c-mark').textContent = AR(Object.values(E.mark).filter(Boolean).length);
    [...$('ex-grid').children].forEach((b, i) => {
      b.className = E.ans[i] ? 'g-ans' : E.visit[i] ? 'g-vis' : 'g-not';
      if (E.mark[i]) b.classList.add('g-mark');
      if (i === E.cur) b.classList.add('g-cur');
    });
  }
  function choose() { const r = ex.querySelector('input[name=exo]:checked'); if (r) E.ans[E.cur] = r.value; }

  ex.addEventListener('change', (e) => { if (e.target.name === 'exo') { choose(); paint(); } });
  $('ex-grid').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
  $('ex-next').addEventListener('click', () => { choose(); if (E.cur < N - 1) go(E.cur + 1); else { paint(); askFinish(); } });
  $('ex-prev').addEventListener('click', () => { if (E.cur > 0) go(E.cur - 1); });
  $('ex-mark').addEventListener('click', () => { E.mark[E.cur] = !E.mark[E.cur]; go(E.cur); });
  ex.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
    const z = b.dataset.zoom; E.zoom = z === '0' ? 1 : Math.max(0.8, Math.min(1.45, E.zoom + (+z) * 0.15)); go(E.cur);
  }));
  const modal = (html) => { $('ex-modal-b').innerHTML = html; $('ex-modal').hidden = false; };
  $('ex-modal').addEventListener('click', (e) => { if (e.target.id === 'ex-modal' || e.target.closest('.m-close')) $('ex-modal').hidden = true; });
  $('ex-sec-help').addEventListener('click', () => modal(`<h3>📋 تعليمات القسم</h3><ul><li>عدد الأسئلة ${AR(N)} سؤالاً، والوقت ${AR(MIN)} دقيقة (دقيقة لكل سؤال تقريباً).</li><li>الأسئلة مختارة عشوائياً: أغلبها من ملف «الأكثر تكراراً» (الأكثر تكراراً له فرصة أكبر)، وبعضها من «الأقسام».</li><li>تقدر ترجع لأي سؤال من الأرقام على الجنب ما دام القسم مفتوح.</li><li>بعد «إنهاء القسم» ما تقدر تعدّل إجاباتك.</li></ul>`));
  $('ex-exam-help').addEventListener('click', () => modal(`<h3>📖 تعليمات الاختبار</h3><ul><li>🟩 أخضر: تمت الإجابة • ⬜ رمادي: لم تتم زيارته • 🟧 برتقالي: زرته وما جاوبت • 🔖 أزرق: مميز للمراجعة.</li><li>«حفظ والتالي» يحفظ إجابتك وينقلك للسؤال اللي بعده.</li><li>A+ و A- يكبّرون ويصغّرون السؤال.</li><li>إذا خلص الوقت ينتهي القسم تلقائياً.</li><li>وقتك على كل سؤال ينحسب ويدخل في «تحليل أخطائك».</li></ul>`));
  $('ex-laws').addEventListener('click', () => modal(`<h3>📌 القوانين</h3><div class="m-laws">${DATA.map((s) => `<h4>${s.emoji} ${s.title}</h4>` + s.laws.map((l) => `<div class="rv"><div class="rv-t">${l.title}</div><div class="rv-r">${l.rule}</div></div>`).join('')).join('')}</div>`));
  function askFinish() {
    const left = N - Object.keys(E.ans).length;
    modal(`<h3>🏁 إنهاء القسم</h3><p>${left ? `باقي <b>${AR(left)}</b> سؤال ما جاوبت عليها. ` : 'جاوبت على كل الأسئلة. '}متأكد تبي تنهي القسم؟ ما تقدر ترجع بعدها.</p>
      <div class="m-act"><button class="btn-red" id="m-fin" type="button">نعم، إنهاء القسم</button><button class="btn-gray m-close" type="button">رجوع للأسئلة</button></div>`);
    $('m-fin').addEventListener('click', () => { $('ex-modal').hidden = true; finish(false); });
  }
  $('ex-finish').addEventListener('click', () => { choose(); askFinish(); });

  function finish(timeout) {
    clearInterval(tick); leave();
    const used = Math.min(MIN * 60, (Date.now() - E.t0) / 1000);
    let right = 0;
    const rows = E.qs.map((q, i) => {
      const a = E.ans[i] || null, ok = a === q.a ? 1 : 0; right += ok;
      const e = { i: q.i, s: q.s, l: q.l != null ? q.l : -1, c: q.c, r: q.r || 0, a, k: q.a, ok, t: Math.round(E.time[q.i] || 0), src: 'exam', d: Date.now() };
      A.st.log.push(e); return e;
    });
    A.st.exams.push({ d: Date.now(), n: N, right, used: Math.round(used), weak: E.weak ? 1 : 0, lv: E.lv || 0 });
    A.save();
    showResult(rows, right, used, timeout);
    A.refresh();
  }

  function showResult(rows, right, used, timeout) {
    const pct = Math.round(right / N * 100);
    const secAgg = {};
    rows.forEach((r) => { const o = secAgg[r.s] = secAgg[r.s] || { n: 0, ok: 0 }; o.n++; o.ok += r.ok; });
    const wrong = rows.filter((r) => !r.ok);
    $('ex-main').hidden = true; $('ex-side').hidden = true;
    const R = $('ex-result'); R.hidden = false;
    R.innerHTML = `<div class="res-top">
        <div class="res-score ${pct >= 80 ? 'hi' : pct >= 60 ? 'mid' : 'lo'}"><b>${AR(pct)}٪</b><span>${AR(right)} من ${AR(N)}</span></div>
        <div class="res-meta"><h2>${timeout ? '⏰ انتهى الوقت' : '🏁 انتهى القسم'}</h2>
          <p class="res-lv">المستوى: <b>${LVN[E.lv || 0]}</b></p>
          <p>الوقت المستخدم: <b>${mmss(used)}</b> · متوسط السؤال: <b>${AR(Math.round(used / N))}</b> ثانية</p>
          <p>${pct >= 85 ? 'ممتاز! مستواك عالي 👏' : pct >= 65 ? 'زين، وتقدر توصل أعلى — شوف أخطاءك تحت 💪' : 'لا تشيل هم، ركّز على الأقسام اللي تحت وارجع للقوانين 🌱'}</p>
          <div class="m-act"><button class="btn-green" id="r-ana" type="button">📊 تحليل أخطائي</button>${E.lv && E.lv < 3 && pct >= 80 ? `<button class="btn-green" id="r-up" type="button">⬆️ جرّب مستوى ${LVW[E.lv + 1]}</button>` : ''}<button class="btn-blue" id="r-again" type="button">🔁 اختبار جديد</button><button class="btn-gray" id="r-close" type="button">رجوع للقوانين</button></div>
        </div></div>
      <h3>📚 نتيجتك حسب القسم</h3>
      <div class="res-secs">${Object.entries(secAgg).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([s, o]) =>
        `<div class="rs"><span>${SEC[s]}</span><span class="rs-bar"><i style="width:${o.ok / o.n * 100}%"></i></span><b>${AR(o.ok)}/${AR(o.n)}</b></div>`).join('')}</div>
      <h3>❌ الأسئلة اللي غلطت فيها (${AR(wrong.length)})</h3>
      ${wrong.length ? wrong.map((r) => `<div class="res-q">${QI(r.i)}
          <div class="res-q-b">${r.a ? `إجابتك: <b class="no">${r.a}</b> · ` : '<b class="no">ما جاوبت</b> · '}الصحيحة: <b class="ok">${r.k}</b> · وقتك ${AR(r.t)} ث
          ${r.l >= 0 ? ` · <a class="lk" href="${lawHref(r.s, r.l)}">📌 راجع: ${lawTitle(r.s, r.l)}</a>` : ` · <a class="lk" href="${secHref(r.s)}">📌 راجع قسم ${SEC[r.s]}</a>`}</div></div>`).join('') : '<p>ولا غلطة! 🎉</p>'}`;
    QIload(R, true); R.scrollTop = 0;
    $('r-again').addEventListener('click', () => openStart());
    const up = $('r-up'); if (up) up.addEventListener('click', () => { setLvl(E.lv + 1); openStart(); });
    $('r-close').addEventListener('click', close);
    $('r-ana').addEventListener('click', () => { close(); location.hash = '#analysis'; });
    R.querySelectorAll('a.lk').forEach((a) => a.addEventListener('click', close));
  }
  function close() {
    clearInterval(tick); ex.hidden = true; document.body.classList.remove('exam-on'); $('exam-start').hidden = true;
  }
  function openStart() {
    ex.hidden = false; document.body.classList.add('exam-on');
    $('ex-main').hidden = false; $('ex-side').hidden = false; $('ex-result').hidden = true;
    $('exam-start').hidden = false;
    setLvl(A.st.lvl != null ? A.st.lvl : suggest());
    const n = A.st.log.length;
    const wb = $('st-weak'); wb.disabled = n < 8;
    $('st-weak-note').textContent = n < 8 ? `يتفعّل بعد ما تحل ${AR(8)} أسئلة على الأقل (حليت ${AR(n)})` : 'أسئلة أكثر من الأقسام والقوانين اللي تغلط فيها، مع إعادة أسئلة غلطت فيها قبل';
  }
  // المستوى المقترح: أول مستوى ما جبت فيه ٨٠٪ أو أكثر
  function suggest() {
    for (const lv of [1, 2, 3]) if (!A.st.exams.some((x) => x.lv === lv && x.right / x.n >= 0.8)) return lv;
    return 3;
  }
  function setLvl(lv) {
    LVL = lv; A.st.lvl = lv; A.save();
    const sg = suggest();
    document.querySelectorAll('#st-lv .lvb').forEach((b) => {
      const v = +b.dataset.lv; b.classList.toggle('on', v === lv); b.setAttribute('aria-pressed', v === lv);
      const best = A.st.exams.filter((x) => (x.lv || 0) === v).reduce((m, x) => Math.max(m, Math.round(x.right / x.n * 100)), -1);
      b.querySelector('small').textContent = v === sg && v ? '⭐ مقترح لك' : best >= 0 ? `أفضل نتيجة ${AR(best)}٪` : v ? `${AR(POOL.filter((x) => x.d === v).length)} سؤال` : 'كل المستويات';
    });
    $('st-lv-note').textContent = { 0: 'مزيج مثل الاختبار الحقيقي: ٦ سهلة + ١٢ متوسطة + ٦ صعبة', 1: 'أسئلة بخطوة وحدة — قراءة رسم، تطبيق مباشر للقانون. ابدأ فيه لو تأسيسك جديد', 2: 'تطبيق القانون بخطوتين أو أكثر — أغلب أسئلة الاختبار من هالنوع', 3: 'أسئلة متعددة الخطوات وفيها فخاخ — للي يبي الدرجة العالية' }[lv];
  }
  $('st-lv').addEventListener('click', (e) => { const b = e.target.closest('.lvb'); if (b) setLvl(+b.dataset.lv); });
  $('st-rand').addEventListener('click', () => start(false));
  $('st-weak').addEventListener('click', () => start(true));
  $('st-cancel').addEventListener('click', close);
  window.EXAM = { weak: () => { openStart(); start(true, 0); }, mixed: () => { openStart(); setLvl(0); start(false, 0); } };
  document.querySelectorAll('[data-open-exam]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openStart(); }));
  document.querySelectorAll('[data-weak-exam]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openStart(); }));
  document.addEventListener('keydown', (e) => {
    if (ex.hidden || !E || !$('ex-result').hidden || !$('exam-start').hidden || !$('ex-modal').hidden) return;
    const k = { '1': 'أ', '2': 'ب', '3': 'ج', '4': 'د' }[e.key];
    if (k) { E.ans[E.cur] = k; go(E.cur); }
    if (e.key === 'ArrowLeft' && E.cur < N - 1) go(E.cur + 1);
    if (e.key === 'ArrowRight' && E.cur > 0) go(E.cur - 1);
  });

  // ========== تحليل الأخطاء ==========
  window.renderAnalysis = function () {
    const box = $('ana-body'); if (!box) return;
    const S = stats(), log = S.log;
    if (log.length < 5) {
      box.innerHTML = `<div class="ana-empty">🔍 حل <b>${AR(5)}</b> أسئلة على الأقل (من التدريبات أو الاختبار المحاكي) وأطلع لك وين تغلط أكثر.<br><small>حليت حتى الآن ${AR(log.length)}.</small>
        <div class="m-act"><button class="btn-green" type="button" data-open-exam2>📝 ابدأ اختبار محاكي</button></div></div>`;
      box.querySelector('[data-open-exam2]').addEventListener('click', openStart);
      return;
    }
    const tot = log.length, ok = log.filter((e) => e.ok).length;
    // ١) الأقسام
    const secs = S.bySec.map((o, s) => ({ s, ...o, e: S.sm(o) })).filter((o) => o.n > 0).sort((a, b) => b.e - a.e);
    // ٢) القوانين
    const laws = Object.values(S.byLaw).filter((o) => o.w > 0).map((o) => ({ ...o, e: S.sm(o) })).sort((a, b) => b.e - a.e || b.w - a.w);
    // ٣) أنماط
    const pats = [];
    const cmp = log.filter((e) => e.c), ncmp = log.filter((e) => !e.c);
    const acc = (a) => a.length ? a.filter((e) => e.ok).length / a.length : 1;
    if (cmp.length >= 4) {
      const cw = cmp.filter((e) => !e.ok);
      const dWrong = cw.filter((e) => e.a === 'د' && e.k !== 'د').length;
      const missD = cw.filter((e) => e.k === 'د').length;
      if (acc(cmp) < acc(ncmp) - 0.1) pats.push(['⚖️', 'أسئلة المقارنة نقطة ضعف', `دقتك في المقارنات ${AR(Math.round(acc(cmp) * 100))}٪ مقابل ${AR(Math.round(acc(ncmp) * 100))}٪ في باقي الأسئلة.`]);
      if (dWrong >= 2 && dWrong >= cw.length * 0.35) pats.push(['🅳', 'تختار «المعطيات غير كافية» وهي مو الجواب', `${AR(dWrong)} من أخطاء المقارنة كانت (د). قبل ما تختار (د) تأكد إن فيه حالتين فعلاً تعطي نتائج مختلفة — غالباً المعطيات تكفي.`]);
      if (missD >= 2 && missD >= cw.length * 0.35) pats.push(['🧪', 'تفوتك حالات (د)', `${AR(missD)} أسئلة كان جوابها (د) وما انتبهت. عوّض دائماً بثلاث أنواع: عدد موجب أكبر من ١، كسر بين ٠ و ١، وعدد سالب أو صفر.`]);
    }
    const timed = log.filter((e) => e.t != null && e.a);
    if (timed.length >= 6) {
      const fast = timed.filter((e) => e.t < 25), slow = timed.filter((e) => e.t >= 25);
      if (fast.length >= 3 && acc(fast) < acc(slow) - 0.15) pats.push(['⚡', 'تتسرّع', `لما تجاوب في أقل من ${AR(25)} ثانية دقتك ${AR(Math.round(acc(fast) * 100))}٪ بس، ولما تاخذ وقتك ${AR(Math.round(acc(slow) * 100))}٪. اقرأ السؤال مرتين قبل ما تختار.`]);
      const avg = timed.reduce((s, e) => s + e.t, 0) / timed.length;
      if (avg > 70) pats.push(['🐢', 'وقتك أطول من المطلوب', `متوسط وقتك ${AR(Math.round(avg))} ثانية للسؤال، والمطلوب حوالي ${AR(60)}. إذا علّقت في سؤال ميّزه وارجع له.`]);
      const slowW = timed.filter((e) => !e.ok && e.t > 90).length;
      if (slowW >= 3) pats.push(['⌛', 'تطوّل وتغلط', `${AR(slowW)} أسئلة أخذت فيها أكثر من دقيقة ونص وطلعت غلط — علامة إن القانون مو واضح. راجع قوانينها تحت.`]);
    }
    const skipped = log.filter((e) => e.src === 'exam' && !e.a).length;
    if (skipped >= 3) pats.push(['⏭️', 'أسئلة تتركها بدون إجابة', `تركت ${AR(skipped)} سؤال فاضي. ما فيه خصم على الغلط، فلا تترك سؤال بدون إجابة أبداً.`]);
    const hot = log.filter((e) => !e.ok && e.r >= 20).length;
    if (hot >= 2) pats.push(['🔥', 'تغلط في أسئلة متكررة كثير', `${AR(hot)} أخطاء في أسئلة تكررت ${AR(20)} مرة أو أكثر — هذي أولى شي تذاكره لأنها بتجيك غالباً.`]);
    const wl = log.filter((e) => !e.ok && e.a);
    if (wl.length >= 6) {
      const cnt = {}; wl.forEach((e) => { cnt[e.a] = (cnt[e.a] || 0) + 1; });
      const [L, c] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      if (c / wl.length >= 0.45) pats.push(['🎯', `ميل لاختيار (${L})`, `${AR(Math.round(c / wl.length * 100))}٪ من إجاباتك الغلط كانت (${L}). ممكن تختارها لما تشك — حاول تحذف الخيارات الخطأ بدل التخمين.`]);
    }
    laws.forEach((o) => { if (A.st.got[`sec${o.s}-l${o.l}`] && o.w >= 2) pats.push(['🤔', `علّمت إنك فهمت «${lawTitle(o.s, o.l)}» بس غلطت فيه`, `غلطت ${AR(o.w)} مرات في هذا القانون. <a href="${lawHref(o.s, o.l)}">ارجع له ←</a>`]); });
    const ex = A.st.exams;
    let trend = '';
    if (ex.length >= 2) {
      const L5 = ex.slice(-5), last = L5.map((x) => Math.round(x.right / x.n * 100));
      const same = L5.every((x) => (x.lv || 0) === (L5[0].lv || 0)), d = last[last.length - 1] - last[0];
      trend = `<div class="ana-trend">📈 آخر اختباراتك: ${L5.map((x, k) => `<b>${AR(last[k])}٪</b> <small>${LVN[x.lv || 0].split(' ')[0]}</small>`).join(' ← ')} ${same ? (d > 0 ? '— تتحسّن 👏' : d < 0 ? '— نزلت شوي، ركّز على التوصيات تحت' : '') : '<small>(قارن نتايج نفس المستوى مع بعض)</small>'}</div>`;
    }
    if (!pats.length) pats.push(['✅', 'ما فيه نمط واضح', 'أخطاؤك موزّعة. كمّل حل اختبارات عشان تتضح الصورة أكثر.']);

    const weakSecs = secs.filter((o) => o.w > 0).slice(0, 4);
    const rec = [];
    laws.slice(0, 3).forEach((o) => rec.push(`<a href="${lawHref(o.s, o.l)}">📌 راجع قانون «${lawTitle(o.s, o.l)}» وحل تدريباته (${AR(o.w)} خطأ)</a>`));
    weakSecs.slice(0, 2).forEach((o) => rec.push(`<a href="${secHref(o.s)}">📚 راجع قسم ${SEC[o.s]} — نسبة الخطأ ${AR(Math.round(o.w / o.n * 100))}٪</a>`));

    box.innerHTML = `<div class="ana-kpis">
        <div><b>${AR(tot)}</b><span>سؤال حليته</span></div>
        <div><b>${AR(Math.round(ok / tot * 100))}٪</b><span>نسبة الصح</span></div>
        <div><b>${AR(ex.length)}</b><span>اختبار محاكي</span></div>
        <div><b>${AR(tot - ok)}</b><span>خطأ</span></div></div>
      ${trend}
      <div class="ana-grid">
        <div class="ana-card"><h3>📚 وين تغلط أكثر (حسب القسم)</h3>
          ${secs.slice(0, 7).map((o) => `<a class="rs" href="${secHref(o.s)}"><span>${SEC[o.s]}</span><span class="rs-bar err"><i style="width:${o.w / o.n * 100}%"></i></span><b>${AR(o.w)}/${AR(o.n)}</b></a>`).join('')}
          <small class="ana-note">الشريط = نسبة الخطأ · الترتيب يراعي عدد المحاولات حتى ما نحكم من سؤال واحد</small></div>
        <div class="ana-card"><h3>📌 القوانين اللي تغلط فيها</h3>
          ${laws.length ? laws.slice(0, 6).map((o) => `<a class="ana-law" href="${lawHref(o.s, o.l)}"><span>${lawTitle(o.s, o.l)}</span><b>${AR(o.w)} من ${AR(o.n)}</b></a>`).join('') : '<p class="ana-note">الأخطاء اللي عندك في أسئلة ما ارتبطت بقانون محدد — شوف الأقسام.</p>'}</div>
      </div>
      <div class="ana-card"><h3>🧠 أنماط لاحظتها في أخطائك</h3>
        ${pats.map(([i, t, d]) => `<div class="pat"><span class="pat-i">${i}</span><div><b>${t}</b><p>${d}</p></div></div>`).join('')}</div>
      <div class="ana-card rec"><h3>✅ وش تسوي الحين</h3>
        ${rec.length ? rec.join('') : ''}
        <div class="m-act"><button class="btn-green" type="button" id="ana-weak">🎯 اختبار يركّز على نقاط ضعفي</button><button class="btn-gray" type="button" id="ana-rand">📝 اختبار محاكي (اختر المستوى)</button></div></div>`;
    $('ana-weak').addEventListener('click', () => { openStart(); start(true, 0); });
    $('ana-rand').addEventListener('click', () => { openStart(); });
  };
  window.renderAnalysis();
})();
