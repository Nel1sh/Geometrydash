/* ===== ПОШАГОВОЕ ОБЪЯСНЕНИЕ (кнопка «Воспроизвести») =====
   Подключается в index.html ПОСЛЕ app.js и animations.js. app.js и styles.css не меняются.

   Что делает: кнопка «Воспроизвести» запускает «урок» по текущей сцене. Объекты сцены и их формулы
   появляются по очереди, текущий объект подсвечивается, а под сценой выводится подпись шага
   (заголовок, пояснение и формула). Можно ставить на паузу, листать шаги, менять скорость.

   Как описать шаги в своей сцене (необязательно — без этого плеер сам построит шаги по info):

     steps: v => [                         // v — текущие значения параметров
       { t: 'Цилиндр',                     // заголовок шага
         d: 'Все точки на расстоянии $R$ от оси.',   // пояснение ($…$ — формулы KaTeX)
         tex: 'x^2+z^2=R^2',               // крупная формула в подписи (необязательно)
         show: ['cyl'],                    // какие меши появляются на этом шаге (по mesh.name)
         fx: 0,                            // номер карточки формулы в панели справа: откроется и подсветит объект
         set: { th: 60 }, tween: true,     // изменить параметры (tween — плавно)
         cam: { alpha: 1, beta: 1, radius: 10 },   // 3D: плавно повернуть камеру
         run() {},                         // свой код на входе в шаг
         dur: 4000 },                      // время шага, мс (по умолчанию — по длине текста)
       ...
     ]

   Правила: show накапливается (всё, что появилось, остаётся); only: true — начать набор заново.
   Имя можно задать шаблоном 'point*' (все меши, имя которых начинается с «point»).
   steps можно положить и в объект, который возвращает build (inst.steps) — если шагам нужны данные из замыкания.
   Необязательные методы того же объекта: tutorialEnd() — привести сцену в обычное состояние после урока. */
(() => {
  const css = `
.tut{margin:10px 0 0;padding:12px 14px 0;background:var(--deep);border:1px solid var(--line);border-radius:10px;display:grid;gap:8px;overflow:hidden;position:relative}
.tut .t-top{display:flex;align-items:center;gap:10px;min-height:24px}
.tut .t-badge{flex:none;padding:2px 9px;border-radius:99px;background:var(--acc);color:#fff;font-size:11px;letter-spacing:.04em}
.tut.idle .t-badge{background:var(--panel2);color:var(--mut)}
.tut.done .t-badge{background:#2f9e5b}
.tut .t-ttl{font-weight:600;font-size:15px}
.tut .t-body{min-height:84px;display:grid;gap:6px;align-content:start}
.tut .t-body.in{animation:tutIn .45s ease both}
.tut .t-txt{color:#cfcfd4;font-size:13.5px;line-height:1.55}
.tut .t-txt b{color:#fff}
.tut .t-fm{overflow-x:auto;overflow-y:hidden;padding:2px 0}
.tut .t-fm:empty{display:none}
.tut .t-fm .katex-display{margin:.2em 0}
.tut .t-ctl{display:flex;align-items:center;gap:6px;padding:6px 0 8px;border-top:1px solid var(--line)}
.tut .t-ctl button,.tut .t-ctl select{background:var(--panel);color:var(--tx);border:1px solid var(--line);border-radius:7px;padding:4px 10px;font:inherit;font-size:13px;cursor:pointer}
.tut .t-ctl button:hover{background:var(--panel2)}
.tut .t-ctl button:disabled{opacity:.35;cursor:default}
.tut .t-dots{display:flex;gap:4px;flex:1;min-width:0;align-items:center;padding:0 6px}
.tut .t-dots i{flex:1 1 0;max-width:34px;height:7px;border-radius:4px;background:#3c3d43;cursor:pointer;position:relative;overflow:hidden;transition:background .25s}
.tut .t-dots i.on{background:var(--acc)}
.tut .t-dots i.cur{background:#3c3d43}
.tut .t-dots i.cur::after{content:"";position:absolute;inset:0;width:var(--p,0%);background:var(--acc)}
.tut .t-dots i:hover{filter:brightness(1.3)}
.tut.idle .t-dots,.tut.idle .t-nav{display:none}
.tut select{color-scheme:dark}
@keyframes tutIn{from{opacity:0;transform:translateY(8px)}}
#pbody.tut-on .fx{display:none}
#pbody>section,#pbody .fx{min-width:0}   /* длинные формулы прокручиваются внутри карточки, а не растягивают панель */
@media(prefers-reduced-motion:reduce){.tut .t-body.in{animation:none}}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style><style id="tutFx"></style>`);
  const fxStyle = document.getElementById('tutFx'), pb = $('#pbody'), playBtn = $('#play');

  /* ---------- разметка подписи под сценой ---------- */
  const bar = document.createElement('section');
  bar.className = 'tut idle'; bar.setAttribute('aria-live', 'polite');
  bar.innerHTML = `<div class="t-top"><span class="t-badge"></span><span class="t-ttl"></span></div>
<div class="t-body"><div class="t-txt"></div><div class="t-fm"></div></div>
<div class="t-ctl"><button class="t-nav" data-a="prev" title="Предыдущий шаг" aria-label="Предыдущий шаг">⏮</button>
<button data-a="toggle" title="Пауза / продолжить"></button>
<button class="t-nav" data-a="next" title="Следующий шаг" aria-label="Следующий шаг">⏭</button>
<div class="t-dots"></div>
<button class="t-nav" data-a="stop" title="Остановить и вернуть сцену" aria-label="Остановить">■</button>
<select class="t-nav" data-a="speed" title="Скорость" aria-label="Скорость"><option value="0.6">0.6×</option><option value="1" selected>1×</option><option value="1.6">1.6×</option><option value="2.5">2.5×</option></select></div>`;
  canvas.insertAdjacentElement('afterend', bar);
  const q = s => bar.querySelector(s), elBadge = q('.t-badge'), elTtl = q('.t-ttl'), elTxt = q('.t-txt'), elFm = q('.t-fm'),
    elBody = q('.t-body'), elDots = q('.t-dots'), elToggle = q('[data-a=toggle]'), elSpeed = q('[data-a=speed]');

  /* ---------- состояние ---------- */
  const T = { state: 'idle', i: 0, t: 0, n: 0, def: null, inst: null, base: null, managed: [], vis: [], born: {}, seen: new Set(), cur: -1, tw: null, ct: null, steps: [], last: 0 };
  const matchAny = (list, name) => list.some(p => p.endsWith('*') ? name.startsWith(p.slice(0, -1)) : p === name);
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  /* шаги: из сцены или, если их нет, автоматически из формул панели «info» */
  function autoSteps() {
    const out = [{ t: 'Начинаем', d: 'Сцена строится по шагам: объекты и их формулы будут появляться по очереди.', show: [] }], acc = [];
    fl.forEach((f, i) => { const tg = f.target ? [].concat(f.target) : []; acc.push(...tg);
      out.push({ t: f.label || 'Формула ' + (i + 1), d: f.note ? tex(f.note) : '', tex: f.tex, show: [...acc], fx: i }); });
    return out;
  }
  // шаги считаются по исходным значениям параметров (урок сам меняет ползунки, а текст должен остаться верным)
  const baseVals = () => T.state !== 'idle' && T.base ? T.base : vals;
  function getSteps() {
    const v = baseVals();
    let raw = inst && inst.steps ? inst.steps(v) : def.steps;
    if (typeof raw === 'function') raw = raw(v);
    return raw && raw.length ? raw : autoSteps();
  }

  /* ---------- применение шага ---------- */
  const setPanelFx = () => {
    if (T.state !== 'play' && T.state !== 'pause') { pb.classList.remove('tut-on'); fxStyle.textContent = ''; return; }   // формулы скрыты только во время урока
    pb.classList.add('tut-on');
    fxStyle.textContent = [...T.seen].map(i => `#pbody.tut-on .fx[data-i="${i}"]{display:block}`).join('') +
      (T.cur >= 0 ? `#pbody.tut-on .fx[data-i="${T.cur}"]{animation:tutIn .6s}` : '');
  };
  const dur = s => s.dur || Math.min(9000, Math.max(3600, 2600 + (s.d ? s.d.length : 0) * 24));

  function renderBar(s) {
    const n = T.n, st = T.state;
    elBadge.textContent = st === 'done' ? 'Готово ✓' : `Шаг ${T.i + 1} / ${n}`;
    elTtl.textContent = s.t || '';
    elTxt.innerHTML = tex(s.d || '');
    elFm.innerHTML = s.tex ? texS(s.tex, true) : '';
    elBody.classList.remove('in'); void elBody.offsetWidth; elBody.classList.add('in');
    if (elDots.children.length !== n) elDots.innerHTML = Array.from({ length: n }, (_, k) => `<i data-k="${k}" title="Шаг ${k + 1}"></i>`).join('');
    paintDots();
    bar.querySelector('[data-a=prev]').disabled = T.i <= 0;
    bar.querySelector('[data-a=next]').disabled = st === 'done';
  }
  const paintDots = () => [...elDots.children].forEach((d, k) => { d.classList.toggle('on', k < T.i || T.state === 'done'); d.classList.toggle('cur', k === T.i && T.state !== 'done'); if (k !== T.i) d.style.removeProperty('--p'); });
  const label = () => {
    const m = { idle: 'Воспроизвести', play: 'Пауза', pause: 'Продолжить', done: 'Повторить' };
    playBtn.textContent = m[T.state]; elToggle.textContent = { idle: '▶ Воспроизвести', play: '⏸ Пауза', pause: '▶ Продолжить', done: '↻ Повторить' }[T.state];
    bar.classList.toggle('idle', T.state === 'idle'); bar.classList.toggle('done', T.state === 'done');
  };
  function showIdle() {
    elBadge.textContent = 'Пошаговое объяснение'; elTtl.textContent = '';
    elTxt.innerHTML = 'Нажмите <b>«Воспроизвести»</b> — сцена построится шаг за шагом: фигуры и формулы появятся по очереди, а здесь будет объяснение того, что происходит на экране.';
    elFm.innerHTML = ''; label();
  }

  function enter(i, instant) {
    T.steps = getSteps(); T.n = T.steps.length;
    i = Math.max(0, Math.min(T.n - 1, i)); T.i = i; T.t = 0;
    const s = T.steps[i];
    // что видно: накопление show по шагам 0…i
    T.managed = []; T.vis = [];
    T.steps.forEach((x, k) => { (x.show || []).forEach(p => T.managed.push(p)); (x.hide || []).forEach(p => T.managed.push(p)); });
    T.steps.forEach((x, k) => { if (k > i) return; if (x.only) T.vis = []; T.vis.push(...(x.show || [])); if (x.hide) T.vis = T.vis.filter(p => !x.hide.includes(p)); });
    for (const k of Object.keys(T.born)) if (!matchAny(T.vis, k)) delete T.born[k];
    T.seen = new Set(); T.steps.forEach((x, k) => { if (k <= i && x.fx != null && x.fx >= 0) T.seen.add(x.fx); });
    T.cur = s.fx != null ? s.fx : -1;
    // параметры
    if (s.set) {
      if (s.tween && !instant) T.tw = { from: Object.fromEntries(Object.keys(s.set).map(k => [k, vals[k]])), to: s.set, t: 0, ms: 1100 };
      else { T.tw = null; applyParams(s.set); }
    } else T.tw = null;
    if (s.cam && mode === '3d' && !instant) T.ct = { from: [cam.alpha, cam.beta, cam.radius], to: [s.cam.alpha ?? cam.alpha, s.cam.beta ?? cam.beta, s.cam.radius ?? cam.radius], t: 0, ms: 1200 };
    try { s.run && s.run(s); } catch (e) { log('шаг ' + (i + 1) + ': ' + e.message, 'err'); }
    setPanelFx(); applyVis(performance.now());
    select(T.cur);
    renderBar(s); label();
  }
  function applyParams(o) {
    for (const k of Object.keys(o)) { const p = (def.params || []).find(r => r.id === k); if (!p) continue;
      const dec = (String(p.step || 1).split('.')[1] || '').length;            // округляем до шага ползунка
      setP(k, +Math.min(p.max, Math.max(p.min, o[k])).toFixed(dec + 1), true); }
    update(); }

  /* видимость мешей: невидимые «ещё не появились», новые плавно проявляются */
  function applyVis(now) {
    if (T.state === 'idle' || !root) return;
    root.getChildMeshes().forEach(m => {
      if (!matchAny(T.managed, m.name)) return;
      const on = matchAny(T.vis, m.name);
      if (!on) { m.isVisible = false; return; }
      if (T.born[m.name] == null) T.born[m.name] = now;
      const f = reduceMotion ? 1 : Math.min(1, (now - T.born[m.name]) / 500);
      m.isVisible = true; if (m instanceof B.LinesMesh) m.alpha = f; else m.visibility = f;
    });
  }
  function unhide() {
    if (!root) return;
    root.getChildMeshes().forEach(m => { m.isVisible = true; m.visibility = 1; if (m instanceof B.LinesMesh) m.alpha = 1; });
  }
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- управление ---------- */
  function start() {
    T.def = def; T.inst = inst; T.base = { ...vals };
    T.state = 'play'; T.born = {}; select(-1);
    enter(0); showHintCheck();
  }
  const showHintCheck = () => { if (!T.n) stop(); };
  function restoreParams(instant) {
    T.tw = null;
    if (!T.base) return;
    const diff = Object.keys(T.base).some(k => vals[k] !== T.base[k]);
    if (!diff) return;
    if (instant) { const b = T.base; Object.keys(b).forEach(k => setP(k, b[k], true)); update(); }
    else T.tw = { from: { ...vals }, to: { ...T.base }, t: 0, ms: 800, final: true };
  }
  function finish(done) {            // done=true — дошли до конца; false — остановили вручную
    const s = T.steps[T.i];
    T.state = done ? 'done' : 'idle'; T.managed = []; T.vis = []; T.seen = new Set(); T.cur = -1; T.ct = null;
    unhide(); select(-1); setPanelFx();
    try { inst.tutorialEnd && inst.tutorialEnd(); } catch (e) { log('tutorialEnd: ' + e.message, 'err'); }
    restoreParams(!done);
    if (done) { renderBar(s); paintDots(); } else showIdle();
    label();
  }
  const stop = () => { if (T.state !== 'idle') finish(false); else showIdle(); };
  function toggle() {
    if (T.state === 'idle' || T.state === 'done') { if (T.state === 'done') { restoreParams(true); } start(); }
    else if (T.state === 'play') { T.state = 'pause'; label(); }
    else { T.state = 'play'; label(); }
  }
  const go = k => { if (T.state === 'idle' || T.state === 'done') { start(); if (k !== 0) { T.state = 'pause'; enter(k); label(); } return; }
    const was = T.state; enter(k); T.state = was === 'play' ? 'play' : 'pause'; label(); };
  playBtn.onclick = toggle;
  bar.addEventListener('click', e => {
    const b = e.target.closest('button[data-a], .t-dots i'); if (!b) return;
    if (b.dataset.k != null) return go(+b.dataset.k);
    ({ toggle, stop, prev: () => go(T.i - 1), next: () => { if (T.i >= T.n - 1) finish(true); else go(T.i + 1); } })[b.dataset.a]();
  });
  elSpeed.onchange = () => { T.speed = +elSpeed.value; };
  T.speed = 1;
  $('#sliders').addEventListener('input', () => { if (T.state === 'play') { T.state = 'pause'; label(); } if (T.state !== 'idle' && T.state !== 'done') T.base = { ...vals }; });   // ручное изменение параметра ставит урок на паузу
  addEventListener('keydown', e => { if (!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && e.key === ' ' && visible && T.state !== 'idle' && e.target === document.body) { e.preventDefault(); toggle(); } });

  /* ---------- покадровая логика (только пока сцена на экране) ---------- */
  scene.onBeforeRenderObservable.add(() => {
    const now = performance.now(), dt = Math.min(100, now - (T.last || now)); T.last = now;
    if (T.def !== def || T.inst !== inst) {   // сцену переключили — сбрасываем урок без «возврата» параметров
      T.def = def; T.inst = inst; T.state = 'idle'; T.managed = []; T.vis = []; T.seen = new Set(); T.cur = -1; T.tw = null; T.ct = null; T.born = {};
      setPanelFx(); showIdle(); return;
    }
    if (T.state === 'idle') return;
    if (T.tw) {                                  // плавное изменение параметров
      T.tw.t += dt; const k = Math.min(1, T.tw.t / T.tw.ms), e = k * k * (3 - 2 * k), o = {};
      for (const id of Object.keys(T.tw.to)) { const a = T.tw.from[id], b = T.tw.to[id]; o[id] = a + (b - a) * e; }
      applyParams(o); if (k >= 1) { const fin = T.tw.final; T.tw = null; fin && select(-1); }
    }
    if (T.ct) {                                  // плавный поворот камеры
      T.ct.t += dt; const k = Math.min(1, T.ct.t / T.ct.ms), e = k * k * (3 - 2 * k), [a, b, c] = T.ct.from, [a2, b2, c2] = T.ct.to;
      cam.alpha = a + (a2 - a) * e; cam.beta = b + (b2 - b) * e; cam.radius = c + (c2 - c) * e; if (k >= 1) T.ct = null;
    }
    applyVis(now);
    if (T.state !== 'play') return;
    T.t += dt * T.speed;
    const s = T.steps[T.i], d = dur(s), cur = elDots.children[T.i]; cur && cur.style.setProperty('--p', Math.min(100, T.t / d * 100) + '%');
    if (T.t >= d) { if (T.i >= T.n - 1) finish(true); else enter(T.i + 1); }
  });
  label(); showIdle();
})();
