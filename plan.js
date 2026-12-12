// خطة مقترحة مبنية على أخطاء الطالب — تتجاوز القوانين اللي أثبت إنه فاهمها
(function () {
  const A = window.APP, AR = A.AR, $ = (id) => document.getElementById(id);
  const href = (s, l) => `#sec${s}-l${l}`;
  const MIN = { weak: 12, shaky: 6, fresh: 12 }; // دقائق تقريبية لكل خطوة

  // أهمية القانون = مجموع تكرار أسئلته في التسريبات
  const imp = {};
  DATA.forEach((sec, s) => sec.laws.forEach((law, l) => { imp[s + '-' + l] = law.qs.reduce((t, q) => t + (q.rep || 0), 0); }));
  const maxImp = Math.max(1, ...Object.values(imp));

  function assess() {
    const st = A.st, by = {}, secLoose = DATA.map(() => ({ n: 0, w: 0 }));
    st.log.forEach((e) => {
      if (e.l != null && e.l >= 0 && DATA[e.s] && DATA[e.s].laws[e.l]) (by[e.s + '-' + e.l] = by[e.s + '-' + e.l] || []).push(e);
      else if (secLoose[e.s]) { secLoose[e.s].n++; if (!e.ok) secLoose[e.s].w++; } // أسئلة اختبار ما ارتبطت بقانون
    });
    const laws = [];
    DATA.forEach((sec, s) => sec.laws.forEach((law, l) => {
      const k = s + '-' + l, L = (by[k] || []).sort((a, b) => a.d - b.d), n = L.length;
      // خطأ موزون: المحاولات الأخيرة أهم (كل محاولة أقدم وزنها ×٠٫٧)
      let sw = 0, se = 0; L.forEach((e, i) => { const w = Math.pow(0.7, n - 1 - i); sw += w; se += w * (e.ok ? 0 : 1); });
      const err = n ? se / sw : 0, wrong = L.filter((e) => !e.ok).length, lastOk = n ? !!L[n - 1].ok : null;
      const got = !!st.got[`sec${s}-l${l}`];
      let cls;
      if (!n) cls = 'fresh';
      else if ((n >= 2 && err <= 0.2 && lastOk) || (got && err <= 0.25 && lastOk)) cls = 'ok';
      else if (err >= 0.4 || (lastOk === false && wrong >= 2)) cls = 'weak';
      else cls = 'shaky';
      const loose = secLoose[s].n ? secLoose[s].w / secLoose[s].n : 0;
      const pr = err * (1 + 1.5 * imp[k] / maxImp) + (lastOk === false ? 0.3 : 0) + 0.3 * loose;
      laws.push({ s, l, k, law, sec, n, wrong, err, lastOk, got, cls, pr, loose });
    }));
    return { laws, secLoose, total: st.log.length };
  }

  const why = (o) => {
    const p = [`غلطت ${AR(o.wrong)} من ${AR(o.n)}`];
    if (o.lastOk === false) p.push('آخر محاولة غلط');
    if (imp[o.k] / maxImp > 0.35) p.push('أسئلته تتكرر كثير 🔥');
    return p.join(' · ');
  };
  const row = (o, i, kind) => `<div class="pl-row ${kind}">
      <span class="pl-n">${AR(i + 1)}</span>
      <div class="pl-t"><b>${o.law.title} ${o.law.emoji}</b><small>${o.sec.title} · ${kind === 'fresh' ? (o.loose > 0.3 ? `قسمه غلطت فيه بالاختبار (${AR(Math.round(o.loose * 100))}٪)` : 'ما بدأته للحين') : why(o)}</small></div>
      <div class="pl-a">${kind === 'fresh'
        ? `<a class="pl-b pri" href="${href(o.s, o.l)}">ابدأه</a>`
        : `<a class="pl-b" href="${href(o.s, o.l)}" data-rule="${o.k}">راجع القانون</a><button class="pl-b pri" type="button" data-redo="${o.k}">أعد التدريب 🔁</button>`}</div></div>`;

  function render() {
    const box = $('plan-body'); if (!box) return;
    const R = assess(), L = R.laws;
    const cnt = { ok: 0, weak: 0, shaky: 0, fresh: 0 }; L.forEach((o) => cnt[o.cls]++);
    const weak = L.filter((o) => o.cls === 'weak').sort((a, b) => b.pr - a.pr).slice(0, 5);
    const shaky = L.filter((o) => o.cls === 'shaky').sort((a, b) => b.pr - a.pr).slice(0, 4);
    // قوانين جديدة: أول شي اللي في أقسام تغلط فيها بالاختبار، بعدين بالترتيب
    const fresh = L.filter((o) => o.cls === 'fresh').sort((a, b) => (b.loose > 0.3) - (a.loose > 0.3) || b.loose - a.loose || a.s - b.s || a.l - b.l).slice(0, weak.length + shaky.length ? 3 : 5);
    const okL = L.filter((o) => o.cls === 'ok');
    const mins = weak.length * MIN.weak + shaky.length * MIN.shaky + fresh.length * MIN.fresh + 24;
    const bar = (c, n) => n ? `<i class="${c}" style="flex:${n}"></i>` : '';
    let stepN = 0;
    // عمودين: الأول للخطوة الأولى، والثاني للباقي — بدون فراغات
    const cols = (arr) => { arr = arr.filter(Boolean); return arr.length ? `<div class="pl-col">${arr[0]}</div><div class="pl-col">${arr.slice(1).join('')}</div>` : ''; };
    const step = (title, note, rows, wide) => rows ? `<section class="pl-step${wide ? ' wide' : ''}"><h3><span class="pl-sn">${AR(++stepN)}</span>${title}</h3>${note ? `<p class="pl-note">${note}</p>` : ''}${rows}</section>` : '';

    const starter = R.total < 5;
    box.innerHTML = `<div class="pl-grid">
      <div class="pl-main">
        ${starter ? `<div class="pl-start wide"><b>خطتك تنبني على أخطائك 🧭</b><p>${R.total ? `حليت ${AR(R.total)} أسئلة بس` : 'ما حليت ولا سؤال للحين'} — ما يكفي أعرف وين تغلط. أسرع طريقة: <b>اختبار تشخيصي مختلط</b> (٢٤ سؤال من كل المستويات)، وبعده ترجع هنا وتلقى خطتك جاهزة.</p>
          <div class="m-act" style="justify-content:flex-start"><button class="nb pri" type="button" id="pl-diag">ابدأ الاختبار التشخيصي 📝</button></div></div>` : ''}
        ${cols([step('عالج نقاط ضعفك 🔴', 'اقرأ القانون من جديد، ثم «أعد التدريب» — تنمسح إجاباتك القديمة فيه وتحلّه من أول.', weak.map((o, i) => row(o, i, 'weak')).join('')),
          step('مراجعة سريعة 🟡', 'فاهمها تقريباً بس فيه غلطة — نظرة على القانون تكفي.', shaky.map((o, i) => row(o, i, 'shaky')).join('')),
          step('قوانين ما بدأتها 📚', '', fresh.map((o, i) => row(o, i, 'fresh')).join(''))])}
        ${!starter && !weak.length && !shaky.length && !fresh.length ? '<div class="pl-start wide"><b>ما عندك شي تراجعه 🎉</b><p>كل القوانين اللي جربتها فاهمها. سوّ اختبار صعب عشان تتأكد.</p></div>' : ''}
      </div>
      <aside class="pl-side">
        ${starter ? '' : `<div class="pl-card pl-ex"><h3>آخر خطوة: اختبر نفسك 📝</h3><p class="pl-note">بعد ما تخلص الخطوات، سوّ اختبار يركّز على نقاط ضعفك ويعيد عليك أسئلة غلطت فيها.</p><button class="pl-b pri" type="button" id="pl-exam">ابدأ اختبار نقاط ضعفي 🎯</button></div>`}
        <div class="pl-card"><h3>وين وصلت 📊</h3>
          <div class="pl-bar">${bar('ok', cnt.ok)}${bar('shaky', cnt.shaky)}${bar('weak', cnt.weak)}${bar('fresh', cnt.fresh)}</div>
          <ul class="pl-leg"><li><i class="ok"></i>فاهمها<b>${AR(cnt.ok)}</b></li><li><i class="shaky"></i>تحتاج نظرة<b>${AR(cnt.shaky)}</b></li><li><i class="weak"></i>ضعيف فيها<b>${AR(cnt.weak)}</b></li><li><i class="fresh"></i>ما بدأتها<b>${AR(cnt.fresh)}</b></li></ul>
          ${starter ? '' : `<p class="pl-time">⏱️ الخطة تاخذ تقريباً <b>${AR(Math.round(mins / 5) * 5)} دقيقة</b></p>`}</div>
        <div class="pl-card"><h3>تقدر تتجاوزها ✅ <small>(${AR(okL.length)})</small></h3>
          ${okL.length ? `<p class="pl-note">جاوبت عليها صح في آخر محاولاتك — ما تحتاج تراجعها.</p><div class="pl-chips">${okL.map((o) => `<a href="${href(o.s, o.l)}">${o.law.title}</a>`).join('')}</div>` : '<p class="pl-note">القانون يطلع هنا لما تحلّه صح أكثر من مرة، أو تعلّم إنك فهمته وآخر محاولة لك فيه صح.</p>'}</div>
        <p class="pl-how">كيف أحسبها؟ كل سؤال حليته (تدريب، تطبيق، اختبار) ينحسب لقانونه، والمحاولات الأخيرة لها وزن أكبر — فإذا رجعت وحليت صح، القانون ينتقل لـ«فاهمها» ويختفي من الخطة.</p>
      </aside></div>`;

    box.querySelectorAll('[data-redo]').forEach((b) => b.onclick = () => redo(b.dataset.redo));
    box.querySelectorAll('[data-rule]').forEach((a) => a.onclick = () => { const [s, l] = a.dataset.rule.split('-'); A.st.pos[`sec${s}-l${l}`] = 0; A.save(); });
    const ex = $('pl-exam'); if (ex) ex.onclick = () => window.EXAM && window.EXAM.weak();
    const dg = $('pl-diag'); if (dg) dg.onclick = () => window.EXAM && window.EXAM.mixed();
  }

  // أعد التدريب: امسح إجابات هالقانون (السجل يبقى للتحليل) وابدأ من القانون
  function redo(k) {
    const [s, l] = k.split('-').map(Number), law = DATA[s].laws[l], st = A.st, id = `sec${s}-l${l}`;
    law.qs.forEach((q) => { delete st.ans['p' + q.p]; });
    delete st.app[law.key]; st.pos[id] = 0;
    A.save(); A.refresh(); location.hash = '#' + id;
  }

  window.renderPlan = render;
  if (location.hash === '#plan') render();
})();
