// تأسيس الكمي — واجهة الملفات والخطوات
(function () {
  const AR = (s) => String(s).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const KEY = 'qudrat-tasees-v1';
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { st = {}; }
  st.got = st.got || {}; st.ans = st.ans || {}; st.log = st.log || []; st.exams = st.exams || []; st.open = st.open || {}; st.pos = st.pos || {}; st.app = st.app || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const $ = (id) => document.getElementById(id);
  const LET = ['أ', 'ب', 'ج', 'د'];
  // ألوان الملفات: كلها غامقة كفاية للنص الأبيض (تباين ٤٫٥ أو أكثر)
  const COL = ['#4a5a1c', '#1d6560', '#9a4423', '#7a5a0c', '#6a3768', '#36506b', '#704621', '#2a6534', '#3f4a85', '#8a3628', '#1b5f78', '#565316'];
  const LV = { 1: 'سهل', 2: 'متوسط', 3: 'صعب' };
  const lid = (s, l) => `sec${s}-l${l}`;
  const dots = (d) => `<span class="dots d${d}" title="${LV[d]}"><i></i><i></i><i></i></span>`;

  // صور الأسئلة (٦ أسئلة في كل صورة)
  const bg = (el) => {
    const s = SPR[el.dataset.id]; if (!s) return;
    const [n, y, h, H] = s;
    el.style.backgroundImage = `url(g/${n}.jpg)`;
    el.style.backgroundPosition = `0 ${H > h ? (y / (H - h)) * 100 : 0}%`;
  };
  window.QI = (id, cls) => { const s = SPR[id] || [0, 0, 400, 400]; return `<div class="qi ${cls || ''}" role="img" aria-label="نص السؤال" data-id="${id}" style="aspect-ratio:750/${s[2]}"></div>`; };
  window.QIload = (root) => root.querySelectorAll('.qi:not([data-on])').forEach((el) => { el.dataset.on = 1; bg(el); });

  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); };

  // ====== حالة القوانين ======
  const lawDone = (s, l) => !!st.got[lid(s, l)];
  const unlocked = (s, l) => l === 0 || lawDone(s, l - 1) || lawDone(s, l) || st.open[lid(s, l)] || DATA[s].laws[l].qs.some((q) => st.ans['p' + q.p]);
  const secDone = (s) => DATA[s].laws.filter((_, l) => lawDone(s, l)).length;
  const total = DATA.reduce((a, s) => a + s.laws.length, 0);

  // ====== الرئيسية ======
  function renderHome() {
    $('folders').innerHTML = DATA.map((s, i) => {
      const d = secDone(i), n = s.laws.length, q = s.laws.reduce((a, l) => a + l.qs.length, 0);
      return `<a class="folder ${d === n ? 'done' : ''}" href="#sec${i}">
        <span class="fd" aria-hidden="true"><span class="fd-back"></span><span class="fd-p p1"></span><span class="fd-p p3"></span><span class="fd-p p2"></span>
          <span class="fd-front"><span class="fd-emo">${s.emoji}</span></span>${d === n ? '<span class="fd-ok">✓</span>' : ''}</span>
        <span class="f-title">${s.title}</span>
        <span class="f-meta">${AR(d)} من ${AR(n)} قوانين · ${AR(q)} سؤال</span>
        <span class="f-bar"><i style="width:${(d / n) * 100}%"></i></span></a>`;
    }).join('');
    let ns = -1, nl = -1;
    for (let s = 0; s < DATA.length && ns < 0; s++) for (let l = 0; l < DATA[s].laws.length; l++) if (!lawDone(s, l)) { ns = s; nl = l; break; }
    const nx = $('next');
    if (ns < 0) { nx.innerHTML = `<span><small>خلصت كل القوانين!</small><b>جرّب اختبار محاكي</b></span><span class="ni">🏆</span><span class="go">ابدأ ←</span>`; nx.onclick = () => document.querySelector('[data-open-exam]').click(); }
    else {
      const started = Object.keys(st.got).length || Object.keys(st.ans).length;
      nx.innerHTML = `<span><small>${started ? 'كمّل من حيث وقفت' : 'ابدأ من هنا'} · ${DATA[ns].title} ${DATA[ns].emoji}</small><b>${DATA[ns].laws[nl].title}</b></span><span class="ni">${DATA[ns].laws[nl].emoji}</span><span class="go">${started ? 'كمّل' : 'ابدأ'} ←</span>`;
      nx.onclick = () => { location.hash = '#' + lid(ns, nl); };
    }
    $('s-laws').textContent = `${AR(Object.values(st.got).filter(Boolean).length)}/${AR(total)}`;
    $('s-right').textContent = AR(st.log.filter((e) => e.ok).length);
    $('s-exams').textContent = AR(st.exams.length);
  }

  // ====== القسم ======
  let S = 0, L = 0, step = 0, shownAt = Date.now();
  const slidesOf = (law) => ['rule', 'ex', ...(hasApp(law) ? ['app'] : []), ...law.qs.map((_, i) => 'q' + i), 'done'];
  const answered = (q) => st.ans['p' + q.p];
  const tmOf = (id) => { for (let i = st.log.length - 1; i >= 0; i--) if (st.log[i].i === id) return st.log[i].t; return null; };
  const tmTag = (id, ideal) => { const t = tmOf(id); if (t == null || t < 1) return ''; const c = t <= ideal ? 'fast' : t <= ideal * 1.6 ? 'mid' : 'slow';
    return ` <span class="tmb ${c}" title="الوقت المثالي تقريباً ${AR(ideal)} ثانية">⏱️ ${AR(t)} ث${c === 'slow' ? ' — أبطأ من المطلوب' : c === 'fast' ? ' — ممتاز' : ''}</span>`; };
  // ====== طبّق: ٥ أسئلة لكل قانون + زيادة ======
  const APP_MIN = 5;
  let appI = 0, appLaw = '';
  const apS = (law) => { let v = st.app[law.key]; if (typeof v === 'string') v = st.app[law.key] = { a: { 0: v }, n: APP_MIN }; return v || { a: {}, n: APP_MIN }; };
  const apQ = (law, i) => (i === 0 && law.app ? law.app : (window.GEN && GEN.get(law.key, i)) || null);
  const apInfo = (law) => { const v = apS(law), n = Math.max(APP_MIN, v.n || APP_MIN); let done = 0, ok = 0;
    for (let i = 0; i < n; i++) { const a = v.a[i]; if (a) { done++; const q = apQ(law, i); if (q && a === q.a) ok++; } }
    return { v, n, done, ok }; };
  const hasApp = (law) => !!(law.app || (window.GEN && GEN.get(law.key, 1)));
  function renderLaws() {
    const sec = DATA[S];
    $('laws-h').style.background = COL[S];
    $('laws-h').innerHTML = `<span>${sec.title}<small>${AR(secDone(S))} من ${AR(sec.laws.length)} قوانين</small></span><span style="font-size:24px">${sec.emoji}</span><button class="tbtn" id="lawsBtn" type="button">القوانين ☰</button>`;
    $('lawsBtn').onclick = () => $('secv').classList.toggle('open');
    $('laws-l').innerHTML = sec.laws.map((l, i) => {
      const g = lawDone(S, i), u = unlocked(S, i);
      return `<button type="button" class="lw ${i === L ? 'cur' : ''} ${g ? 'got' : ''} ${u ? '' : 'lock'}" data-l="${i}">
        <span class="st">${g ? '✓' : u ? AR(i + 1) : '🔒'}</span><span class="t">${l.title}</span>${dots(l.d || 1)}</button>`;
    }).join('');
    $('laws-l').onclick = (e) => { const b = e.target.closest('.lw'); if (b) { $('secv').classList.remove('open'); location.hash = '#' + lid(S, +b.dataset.l); } };
  }
  function renderStage() {
    const law = DATA[S].laws[L], sl = slidesOf(law), stg = $('stage');
    const head = `<div class="st-h"><div class="st-h1"><h2>${law.title} ${law.emoji}</h2><span class="lvl l${law.d || 1}">${LV[law.d || 1]}</span></div>`;
    if (!unlocked(S, L)) {
      stg.innerHTML = head + `</div><div class="st-b"><div class="lockbox"><div class="big">🔒</div><h3>هذا القانون يجي بعد «${DATA[S].laws[L - 1].title}»</h3>
        <p>نمشي حبة حبة: خلّص اللي قبله أول عشان يكون الأساس واضح.</p>
        <div class="m-act"><button class="nb pri" type="button" id="goPrev">ابدأ باللي قبله</button><button class="nb sec" type="button" id="forceOpen">افتحه على أي حال</button></div></div></div>`;
      $('goPrev').onclick = () => { location.hash = '#' + lid(S, L - 1); };
      $('forceOpen').onclick = () => { st.open[lid(S, L)] = 1; save(); renderLaws(); renderStage(); };
      return;
    }
    if (appLaw !== law.key) { appLaw = law.key; const I = apInfo(law); appI = 0; while (appI < I.n - 1 && I.v.a[appI]) appI++; }
    const API = hasApp(law) ? apInfo(law) : null;
    const appOk = !API || API.done >= Math.min(APP_MIN, API.n);
    const canGo = (i) => { const k = sl[i]; if (k === 'rule' || k === 'ex' || k === 'app') return true; if (!appOk) return false; const qi = k === 'done' ? law.qs.length : +k.slice(1); return law.qs.slice(0, qi).every(answered); };
    const chips = sl.map((k, i) => {
      let t, cls = '';
      if (k === 'rule') t = 'القانون 📌'; else if (k === 'ex') t = 'مثال ✏️'; else if (k === 'done') t = 'الخلاصة 🏁';
      else if (k === 'app') { t = `طبّق ${AR(API.done)}/${AR(API.n)} 🧪`; if (API.done >= API.n) cls = API.ok === API.n ? 'ok' : 'no'; }
      else { const q = law.qs[+k.slice(1)], a = answered(q); t = `${dots(q.d)} سؤال ${AR(+k.slice(1) + 1)}`; if (a) cls = a === q.ans ? 'ok' : 'no'; }
      return `<button type="button" class="stp ${i === step ? 'cur' : ''} ${cls}" data-i="${i}" ${canGo(i) ? '' : 'disabled'}>${t}</button>`;
    }).join('');
    const k = sl[step];
    let body = '', nextOk = true;
    if (k === 'rule') {
      const sum = `<div class="paper"><div class="paper-tag">${law.img ? 'باختصار ✏️' : 'القانون 📌'}</div><div class="rule">${law.rule}</div></div>${law.explain ? `<div class="tip">${law.explain} 💡</div>` : ''}`;
      body = law.img ? `<div class="rulewrap"><figure class="book"><figcaption>القانون من الكتاب 📖</figcaption>${law.img.map((f) => `<img src="law/${f}.jpg" alt="صفحة القانون من ملخص القوانين">`).join('')}<small>اضغط على الصورة لتكبيرها 🔍</small></figure><div class="rside">${sum}</div></div>` : sum;
    } else if (k === 'ex') {
      body = `<div class="exq"><b>مثال:</b> ${law.example.q} ✏️</div><button class="nb sec reveal" type="button" id="showEx">فكّر فيه ثم اعرض الحل 👀</button><div class="exs" id="exs" hidden><b>الحل:</b> ${law.example.s}</div>`;
    } else if (k === 'app') {
      const P = apQ(law, appI), a = API.v.a[appI];
      nextOk = !!a && (appI < API.n - 1 || appOk);
      const dots2 = Array.from({ length: API.n }, (_, i) => { const x = API.v.a[i], q = x && apQ(law, i); return `<button type="button" class="apd ${i === appI ? 'cur' : ''} ${x ? (q && x === q.a ? 'ok' : 'no') : ''}" data-ai="${i}" aria-label="تمرين ${AR(i + 1)}">${AR(i + 1)}</button>`; }).join('');
      const fbT = a ? (a === P.a ? ['صح! طبّقت القانون صح 🎉', 'ممتاز، كذا بالضبط 🎉', 'صح عليك 👏'][appI % 3] : `الإجابة الصحيحة (${P.a}) ${P.o[LET.indexOf(P.a)]} ❌`)
        : (API.done < Math.min(APP_MIN, API.n) ? `حل ${AR(APP_MIN)} تمارين عشان تفتح أسئلة التسريبات (باقي ${AR(Math.min(APP_MIN, API.n) - API.done)})` : 'اختر إجابتك');
      body = `<div class="apbar"><span class="app-tag">طبّق بنفسك — تمرين ${AR(appI + 1)} من ${AR(API.n)} 🧪</span><div class="apds">${dots2}</div>
          <button type="button" class="nb sec apmore" id="apMore">زيدني سؤال ➕</button><button type="button" class="nb sec apmore" data-chal="${law.key}" title="دقيقتين: أكبر عدد صح">تحدّي ⚡</button></div>
        <div class="appq"><div class="app-t">${P.q}</div></div>
        <div class="aopts">${P.o.map((o, i) => { const x = LET[i]; return `<button type="button" class="aopt opt ${a ? (x === P.a ? 'ok' : x === a ? 'no' : '') : ''}" data-l="${x}" ${a ? 'disabled' : ''}><b>${x}</b><span>${o}</span></button>`; }).join('')}</div>
        <div class="fb ${a ? (a === P.a ? 'ok' : 'no') : ''}">${fbT}${a ? tmTag('a' + law.key + (appI ? '#' + appI : ''), 45) : ''}</div>
        ${a ? `<div class="sol"><b>الشرح:</b> ${P.s}${a !== P.a ? ' · <button class="linkb" type="button" id="reRule">ارجع للقانون</button>' : ''}</div>` : ''}`;
    } else if (k === 'done') {
      const ok = law.qs.filter((q) => answered(q) === q.ans).length, n = law.qs.length;
      body = `<div class="done"><div class="big">${ok === n ? '🎉' : '💪'}</div><h3>${ok === n ? 'ممتاز! فهمت القانون' : 'خلصت أسئلة القانون'}</h3>
        <div class="score"><span style="background:var(--ok-bg);color:var(--ok)">${AR(ok)} صح ✓</span>${n - ok ? `<span style="background:var(--no-bg);color:var(--no)">${AR(n - ok)} غلط ✗</span>` : ''}</div>
        <p>${ok === n ? 'جاهز للقانون اللي بعده.' : 'ارجع للقانون واقرأه مرة ثانية، ثم كمّل — الغلط هنا أحسن من الغلط في الاختبار.'}</p>
        <div class="m-act">${ok < n ? '<button class="nb sec" type="button" id="reRule">ارجع للقانون 📌</button>' : ''}<button class="nb pri" type="button" id="gotNext">${L < DATA[S].laws.length - 1 ? 'فهمته — القانون اللي بعده ✅' : 'فهمته — خلصت الملف ✅'}</button></div></div>`;
    } else {
      const q = law.qs[+k.slice(1)], a = answered(q);
      nextOk = !!a;
      body = `<div class="qhead"><span class="lvl l${q.d}">${dots(q.d)} ${LV[q.d]}</span><span class="rep">تكرر ${AR(q.rep)} مرة 🔁</span></div>
        <div class="qwrap"><div>${QI('m' + q.p, 'q-img')}</div><div class="qside">
        <div class="opts">${LET.map((x) => `<button type="button" class="opt ${a ? (x === q.ans ? 'ok' : x === a ? 'no' : '') : ''}" data-l="${x}" ${a ? 'disabled' : ''}>${x}</button>`).join('')}</div>
        <div class="fb ${a ? (a === q.ans ? 'ok' : 'no') : ''}">${a ? (a === q.ans ? 'صح! أحسنت 🎉' : `الإجابة الصحيحة ${q.ans} ❌`) + tmTag('m' + q.p, 60) : 'اختر إجابتك — ما تقدر تكمّل قبل ما تجاوب'}</div>
        ${a ? `<div class="sol"><b>الحل:</b> ${q.sol} <div><b class="a">الإجابة: ${q.ans} ✅</b>${a !== q.ans ? ' · <button class="linkb" type="button" id="reRule">ارجع للقانون</button>' : ''}</div></div>` : ''}</div></div>`;
    }
    const last = step === sl.length - 1;
    stg.innerHTML = head + `<div class="steps">${chips}</div></div><div class="st-b">${body}</div>
      <div class="st-f"><button class="nb sec" type="button" id="prev" ${step === 0 ? 'disabled' : ''}>→ السابق</button><span class="sp">${AR(step + 1)} / ${AR(sl.length)}</span><button class="nb sec bdbtn" type="button" id="bdBtn">سبورة ✏️</button>
      ${last ? '' : `<button class="nb pri" type="button" id="nextS" ${nextOk ? '' : 'disabled'}>التالي ←</button>`}</div>`;
    QIload(stg);
    stg.querySelectorAll('.book img').forEach((im) => im.onclick = () => { const z = $('zoom'); z.querySelector('img').src = im.src; z.hidden = false; });
    stg.querySelector('.steps').onclick = (e) => { const b = e.target.closest('.stp'); if (b && !b.disabled) go(+b.dataset.i); };
    const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
    on('prev', () => go(step - 1));
    on('nextS', () => { if (k === 'app' && appI < API.n - 1) { appI++; renderStage(); } else go(step + 1); });
    on('showEx', () => { $('exs').hidden = false; $('showEx').remove(); });
    on('reRule', () => go(0));
    on('gotNext', () => {
      st.got[lid(S, L)] = true; save(); refresh();
      if (L < DATA[S].laws.length - 1) location.hash = '#' + lid(S, L + 1);
      else { toast(`خلصت ملف ${DATA[S].title} 🎉`); location.hash = '#home'; }
    });
    stg.querySelectorAll('.aopt:not(:disabled)').forEach((b) => b.onclick = () => {
      const v = apS(law); if (v.a[appI]) return;
      const x = b.dataset.l, P = apQ(law, appI);
      st.log.push({ i: 'a' + law.key + (appI ? '#' + appI : ''), s: S, l: L, c: 0, r: 0, a: x, k: P.a, ok: x === P.a ? 1 : 0, t: Math.round((Date.now() - shownAt) / 1000), src: 'app', d: Date.now() });
      v.a[appI] = x; v.n = Math.max(APP_MIN, v.n || APP_MIN); st.app[law.key] = v; save(); renderStage(); refresh();
    });
    stg.querySelectorAll('.apd').forEach((b) => b.onclick = () => { appI = +b.dataset.ai; renderStage(); });
    on('apMore', () => { const v = apS(law); v.n = Math.max(APP_MIN, v.n || APP_MIN) + 1; st.app[law.key] = v; save(); appI = v.n - 1; renderStage(); });
    stg.querySelectorAll('.opt:not(.aopt):not(:disabled)').forEach((b) => b.onclick = () => {
      const q = law.qs[+k.slice(1)], x = b.dataset.l;
      if (answered(q)) return;
      const it = POOL.find((p) => p.i === 'm' + q.p) || {};
      st.log.push({ i: 'm' + q.p, s: S, l: L, c: it.c || 0, r: q.rep || 0, a: x, k: q.ans, ok: x === q.ans ? 1 : 0, t: Math.round((Date.now() - shownAt) / 1000), src: 'law', d: Date.now() });
      st.ans['p' + q.p] = x; save(); renderStage(); renderLaws(); refresh();
    });
    const bk = k === 'app' ? `a${law.key}#${appI}` : /^q\d/.test(k) ? 'm' + law.qs[+k.slice(1)].p : 'law:' + law.key;
    const bl = law.title + (k === 'app' ? ` · تمرين ${AR(appI + 1)}` : /^q\d/.test(k) ? ` · سؤال ${AR(+k.slice(1) + 1)}` : '');
    window.BKEY = [bk, bl]; if (window.BOARD) BOARD.setKey(bk, bl);
    shownAt = Date.now();
  }
  function go(i) { const sl = slidesOf(DATA[S].laws[L]); step = Math.max(0, Math.min(sl.length - 1, i)); st.pos[lid(S, L)] = step; save(); renderStage(); }

  // ====== المراجعة ======
  function renderReview() {
    $('review-grid').innerHTML = DATA.map((s, i) => `<h3 class="rv-h">${s.title} ${s.emoji}</h3><div class="rv-g">${s.laws.map((l, j) => `<a class="rv" href="#${lid(i, j)}"><div class="rv-t">${l.title}</div><div class="rv-r">${l.rule}</div></a>`).join('')}</div>`).join('');
  }

  // ====== التنقل ======
  function route() {
    const h = location.hash.slice(1);
    let m, v = 'home', crumb = '';
    if ((m = h.match(/^sec(\d+)(?:-l(\d+))?$/)) && DATA[+m[1]]) {
      v = 'sec'; const ns = +m[1];
      let nl = m[2] != null ? +m[2] : -1;
      if (!DATA[ns].laws[nl]) { nl = DATA[ns].laws.findIndex((_, l) => !lawDone(ns, l)); if (nl < 0) nl = 0; }
      if (ns !== S || nl !== L || $('v-sec').hidden) { S = ns; L = nl; step = st.pos[lid(S, L)] || 0; if (step >= slidesOf(DATA[S].laws[L]).length) step = 0; }
      crumb = `/ ${DATA[S].title} ${DATA[S].emoji}`;
      renderLaws(); renderStage();
    } else if (h === 'analysis') { v = 'analysis'; crumb = '/ تحليل أخطائك'; if (window.renderAnalysis) window.renderAnalysis(); }
    else if (h === 'review') { v = 'review'; crumb = '/ بطاقات المراجعة'; }
    else if (h === 'plan') { v = 'plan'; crumb = '/ خطتي'; if (window.renderPlan) window.renderPlan(); }
    else if (h === 'mistakes') { v = 'mistakes'; crumb = '/ دفتر الأخطاء'; if (window.renderMistakes) window.renderMistakes(); }
    else if (h === 'me') { v = 'me'; crumb = '/ إنجازاتي'; if (window.renderMe) window.renderMe(); }
    else renderHome();
    ['home', 'sec', 'analysis', 'review', 'plan', 'mistakes', 'me'].forEach((x) => { $('v-' + x).hidden = x !== v; });
    $('crumb').textContent = crumb;
  }
  window.addEventListener('hashchange', route);

  function refresh() {
    const g = Object.values(st.got).filter(Boolean).length;
    $('t-laws').textContent = `${AR(g)}/${AR(total)} قانون`;
    $('t-bar').style.width = (g / total) * 100 + '%';
    if (!$('v-home').hidden) renderHome();
    if (!$('v-analysis').hidden && window.renderAnalysis) window.renderAnalysis();
    if (!$('v-plan').hidden && window.renderPlan) window.renderPlan();
    if (!$('v-me').hidden && window.renderMe) window.renderMe();
    if (window.checkBadges) window.checkBadges();
  }

  document.addEventListener('keydown', (e) => {
    if ($('v-sec').hidden || !$('exam').hidden) return;
    if (e.key === 'ArrowLeft') { const b = $('nextS'); if (b && !b.disabled) b.click(); }
    if (e.key === 'ArrowRight') { const b = $('prev'); if (b && !b.disabled) b.click(); }
    const x = { '1': 'أ', '2': 'ب', '3': 'ج', '4': 'د' }[e.key];
    if (x) { const b = $('stage').querySelector(`.opt[data-l="${x}"]:not(:disabled)`); if (b) b.click(); }
  });

  $('zoom').onclick = () => { $('zoom').hidden = true; };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('zoom').hidden = true; });

  $('reset').addEventListener('click', () => {
    const r = $('reset');
    if (!r.dataset.sure) { r.dataset.sure = 1; r.textContent = 'متأكد؟ اضغط مرة ثانية لمسح كل تقدّمك ⚠️'; setTimeout(() => { delete r.dataset.sure; r.textContent = 'ابدأ من جديد ↺'; }, 4000); return; }
    st = { got: {}, ans: {}, log: [], exams: [], open: {}, pos: {}, app: {} }; try { localStorage.removeItem('qudrat-board-v1'); } catch (e) {} save(); location.hash = '#home'; location.reload();
  });

  window.APP = { get st() { return st; }, save, refresh, AR, toast, LET, lid, COL };
  renderReview(); refresh(); route();
})();
