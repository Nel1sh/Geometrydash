/* Кривая Безье — метод де Кастельжо (2D и 3D).
   Одна сцена в двух режимах: 'g251_323_bezier' (плоскость XY) и 'g251_323_bezier3d' (пространство).
   Математика (lerp, deCasteljau, bezierPoint, sampleCurve, initialPoints) перенесена из исходного проекта без изменений.
   Управление: ползунки «Степень» и «Параметр t»; контрольные точки можно перетаскивать мышью или задавать числами;
   кнопка «Воспроизвести» — пошаговое объяснение (tutorial.js). */
(() => {
  /* ---------- математика (без изменений) ---------- */
  const lerp = (a, b, t) => a.map((v, i) => (1 - t) * v + t * b[i]);

  // Метод де Кастельжо: n уровней линейной интерполяции.
  function deCasteljau(points, t) {
    if (!points.length) throw new Error("Нужна хотя бы одна точка");
    const levels = [points.map(p => [...p])];
    while (levels[levels.length - 1].length > 1) {
      const previous = levels[levels.length - 1];
      levels.push(previous.slice(0, -1).map((a, i) => lerp(a, previous[i + 1], t)));
    }
    return levels;
  }

  function bezierPoint(points, t) {
    return deCasteljau(points, t).at(-1)[0];
  }

  function sampleCurve(points, steps = 160) {
    return Array.from({ length: steps + 1 }, (_, i) => bezierPoint(points, i / steps));
  }

  function initialPoints(degree, dimension) {
    const presets = {
      2: [[-5,-2,0],[0,4,3],[5,-1,-1]],
      3: [[-5,-2,-1],[-3,4,3],[2,-3,-3],[5,2,1]],
      4: [[-5,-2,-1],[-4,4,2],[-1,-3,-2],[2,4,3],[5,0,0]],
      5: [[-5,-2,-1],[-4,4,3],[-2,-3,-2],[1,4,2],[3,-3,-3],[5,2,1]]
    };
    return presets[degree].map(p => p.slice(0, dimension));
  }

  const colors = ["#6bb7ed","#67dca8","#b8a2ff","#f29483","#82d9e8","#f6cb63"];
  const LIMIT = 8;                                     // координаты точек ограничены отрезком [−8; 8]

  /* ---------- оформление текста ---------- */
  const f2 = x => { const r = +(Math.abs(x) < 0.0005 ? 0 : x).toFixed(2); return r.toString().replace('.', ',').replace('-', '−'); };
  const fT = x => f2(x).replace(',', '{,}');           // то же для TeX
  const pt = p => '(' + p.map(f2).join('; ') + ')';
  const ptT = p => '(' + p.map(fT).join(';\\ ') + ')';
  const subs = ['₀', '₁', '₂', '₃', '₄', '₅'];
  const plural = k => k === 1 ? 'точка' : k >= 2 && k <= 4 ? 'точки' : 'точек';
  const clamp = x => Math.min(LIMIT, Math.max(-LIMIT, x));
  const curveTex = (n, wrap) => n === 2 ? (wrap ? String.raw`\begin{aligned}B(t)&=(1-t)^2P_0+2(1-t)\,t\,P_1\\&\quad+t^2P_2\end{aligned}` : String.raw`B(t)=(1-t)^2P_0+2(1-t)\,t\,P_1+t^2P_2`)
    : n === 3 ? (wrap ? String.raw`\begin{aligned}B(t)&=(1-t)^3P_0+3(1-t)^2t\,P_1\\&\quad+3(1-t)t^2P_2+t^3P_3\end{aligned}` : String.raw`B(t)=(1-t)^3P_0+3(1-t)^2t\,P_1+3(1-t)t^2P_2+t^3P_3`)
    : String.raw`B(t)=\sum_{i=0}^{${n}}\binom{${n}}{i}(1-t)^{${n}-i}\,t^{i}\,P_i`;
  const levelName = (i, last) => i === 0 ? 'P' : i === last ? 'B(t)' : 'Q' + i;

  /* состояние текущей сцены (одна сцена на экране): нужно info и steps, которые вызываются из ядра */
  let S = null;

  function makeScene(dim) {
    const is3 = dim === 3;
    const legendFor = n => [[colors[0], 'Контрольные точки'], ...colors.slice(1, n).map((c, i) => [c, ['I', 'II', 'III', 'IV'][i] + ' уровень']),
      ['#a78e52', 'Кривая'], ['#f6cb63', 'Точка кривой B(t)']];

    return {
      id: is3 ? 'g251_323_bezier3d' : 'g251_323_bezier',
      name: is3 ? 'Кривая Безье в 3D' : 'Кривая Безье',
      mode: is3 ? '3d' : '2d',
      icon: '∿',
      legend: legendFor(3),
      camera: is3 ? { alpha: -0.9, beta: 1.05, radius: 20, target: [0, 0, 0] } : { zoom: 6.5 },
      params: [
        { id: 'degree', label: 'Степень кривой', min: 2, max: 5, step: 1, value: 3 },
        { id: 't', label: 'Параметр t', min: 0, max: 1, step: 0.01, value: 0.45 }
      ],

      /* ---------- панель пояснений ---------- */
      info: v => {
        const n = v.degree, pts = S && S.points.length === n + 1 ? S.points : initialPoints(n, dim), levels = deCasteljau(pts, v.t), res = levels.at(-1)[0];
        return [
          { title: 'Идея метода', html: '<p>Кривая задаётся контрольными точками. На каждом уровне мы соединяем соседние точки и вычисляем новые точки линейной интерполяцией, пока не останется одна — $B(t)$.</p>' +
            '<p><b>Перетащите контрольную точку</b> мышью' + (is3 ? ' (пустое место — вращение камеры)' : '') + ' или задайте её координаты числами под сценой. <b>«Воспроизвести»</b> проведёт по построению шаг за шагом.</p>' },
          { title: 'Формулы', formulas: [
            { label: 'Линейная интерполяция', tex: String.raw`Q=(1-t)\,A+t\,B`, target: ['lvl1'], color: colors[1],
              note: 'точка делит отрезок $AB$ в отношении $t:(1-t)$' },
            { label: 'Рекурсия де Кастельжо', tex: String.raw`P_i^{(r)}=(1-t)\,P_i^{(r-1)}+t\,P_{i+1}^{(r-1)}`, target: ['lvl1', 'lvl2', 'lvl3', 'lvl4'], color: colors[2],
              note: 'уровень $r$ строится из точек уровня $r-1$' },
            { label: n === 2 ? 'Квадратичная кривая' : n === 3 ? 'Кубическая кривая' : 'Кривая степени ' + n, tex: curveTex(n, true), target: ['curve', 'trace'], color: '#f6cb63',
              note: 'степень $n=' + n + '$, контрольных точек: ' + (n + 1) },
            { label: 'Текущая точка кривой', tex: String.raw`B(${fT(v.t)})=${ptT(res)}`, target: 'bpoint', color: '#f6cb63', note: 'при $t=' + fT(v.t) + '$' }
          ] },
          { title: 'Уровни построения', html: levels.map((L, i) => `<p><b>${levelName(i, levels.length - 1)}</b> ${L.map(pt).join('  ')}</p>`).join('') },
          { title: 'Свойства', html: '<p>При $t=0$ получаем первую точку, при $t=1$ — последнюю. Кривая лежит внутри выпуклой оболочки контрольных точек.</p>' }
        ];
      },

      build({ B, scene, root, cam, canvas, mat, refresh, values }) {
        const engine = scene.getEngine(), host = canvas.parentElement;
        const V3 = (p, dz = 0) => new B.Vector3(p[0], p[1], (p[2] || 0) + dz);
        const dz = (k) => is3 ? 0 : k;                            // в 2D слои разнесены по Z (меньше Z — ближе к камере)

        const matCache = {}, mt = (c, a = 1) => matCache[c + '|' + a] || (matCache[c + '|' + a] = mat(c, a, !is3 || a < 1));
        const pool = new Map(), used = new Set();                 // объекты создаются один раз и дальше только обновляются на месте
        const labelMats = {};
        const st = { points: [], selected: 0 }; S = st;
        let degree = 0, showCons = true, showPoly = true, drag = null, sweep = null, curveKey = '';

        /* ----- элементы управления под сценой (в том же стиле, что и ядро) ----- */
        const style = document.createElement('style');
        style.textContent = `.bz-pt select,.bz-pt input{background:var(--panel);color:var(--tx);border:1px solid var(--line);border-radius:6px;padding:3px 6px;font:inherit;font-size:13px;width:84px}html:not([data-theme=light]) .bz-pt select,html:not([data-theme=light]) .bz-pt input{color-scheme:dark}
          .bz-pt{grid-template-columns:repeat(${is3 ? 4 : 3},1fr);margin-top:10px}.bz-pt .cc{cursor:default}`;
        document.head.append(style);
        const checks = document.querySelector('.checks'), ctl = [];
        const addCheck = (text, on, fn) => { const l = document.createElement('label'); l.className = 'cc'; l.innerHTML = `${text} <input type="checkbox"${on ? ' checked' : ''}>`;
          const i = l.querySelector('input'); i.onchange = () => { fn(i.checked); refresh(); }; checks.append(l); ctl.push(l); return i; };
        const chkCons = addCheck('Построение', true, on => showCons = on), chkPoly = addCheck('Многоугольник', true, on => showPoly = on);
        const editor = document.createElement('div'); editor.className = 'checks bz-pt'; editor.setAttribute('aria-label', 'Координаты выбранной точки');
        editor.innerHTML = `<label class="cc">Точка <select></select></label>` + ['X', 'Y', 'Z'].slice(0, dim).map(a => `<label class="cc">${a} <input type="number" step="0.1" min="${-LIMIT}" max="${LIMIT}"></label>`).join('');
        checks.after(editor); ctl.push(editor);
        const selBox = editor.querySelector('select'), nums = [...editor.querySelectorAll('input')];
        selBox.onchange = () => { st.selected = +selBox.value; refresh(); };
        nums.forEach((inp, k) => inp.onchange = () => { const x = Number(inp.value); if (inp.value.trim() !== '' && Number.isFinite(x)) st.points[st.selected][k] = clamp(x); refresh(); });
        const syncEditor = () => {
          if (selBox.options.length !== st.points.length) selBox.replaceChildren(...st.points.map((_, i) => new Option('P' + i, String(i))));
          selBox.value = String(st.selected);
          nums.forEach((inp, k) => { if (document.activeElement !== inp) inp.value = (st.points[st.selected][k] ?? 0).toFixed(2); });
        };
        const toggles = on => { showCons = showPoly = on; chkCons.checked = chkPoly.checked = on; };

        /* ----- примитивы: создаются один раз (ключ key), затем обновляются на месте ----- */
        const tube = (key, name, pts, r, color, a, z) => {
          used.add(key);
          const path = pts.filter((p, i) => !i || Math.hypot(...p.map((c, k) => c - pts[i - 1][k])) > 1e-6).map(p => V3(p, dz(z)));
          let m = pool.get(key);
          if (path.length < 2) { if (m) { m.dispose(); pool.delete(key); } return; }
          if (m && m._bzN === path.length) { B.MeshBuilder.CreateTube(null, { path, radius: r, tessellation: 8, instance: m }, scene); return; }
          if (m) m.dispose();
          m = B.MeshBuilder.CreateTube(name, { path, radius: r, tessellation: 8, updatable: true }, scene);
          m._bzN = path.length; m.parent = root; m.material = mt(color, a); m.isPickable = false; pool.set(key, m);
        };
        const dot = (key, name, p, size, color, z, a = 1) => {
          used.add(key);
          let m = pool.get(key);
          if (!m) {
            m = is3 ? B.MeshBuilder.CreateSphere(name, { diameter: size, segments: 16 }, scene) : B.MeshBuilder.CreateDisc(name, { radius: size / 2, tessellation: 32 }, scene);
            m.parent = root; m.material = mt(color, a); m.isPickable = false; pool.set(key, m);
          }
          m.position.copyFrom(V3(p, dz(z)));
        };
        const labelMat = (text, color) => {
          const k = text + color; if (labelMats[k]) return labelMats[k];
          const tx = new B.DynamicTexture('bzl', { width: 192, height: 96 }, scene, true); tx.hasAlpha = true;
          tx.drawText(text, null, null, 'bold 46px Arial', color, null, true, true);
          const m = new B.StandardMaterial('bzm', scene); m.emissiveTexture = tx; m.opacityTexture = tx; m.disableLighting = true; m.backFaceCulling = false;
          return labelMats[k] = m;
        };
        const label = (key, name, text, color, p) => {
          used.add(key);
          let m = pool.get(key);
          if (!m) {
            m = B.MeshBuilder.CreatePlane(name, { width: 1, height: .5 }, scene);
            m.parent = root; m.material = labelMat(text, color); m.isPickable = false; if (is3) m.billboardMode = B.Mesh.BILLBOARDMODE_ALL; pool.set(key, m);
          }
          m.position.set(p[0] + .6, p[1] + .45, (p[2] || 0) + dz(-.12));
        };

        /* ----- перетаскивание точек (перехватываем события до ядра, чтобы не двигалась камера) ----- */
        const px = e => { const r = canvas.getBoundingClientRect(), k = engine.getRenderWidth() / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k, k]; };
        const hit = e => {
          const [x, y, k] = px(e), vp = cam.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight()), m = scene.getTransformMatrix();
          let best = -1, bd = (is3 ? 22 : 18) * k;
          st.points.forEach((p, i) => { const s = B.Vector3.Project(V3(p), B.Matrix.IdentityReadOnly, m, vp); if (s.z < 0 || s.z > 1) return;
            const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = i; } });
          return best;
        };
        // пересечение луча из курсора с плоскостью, перпендикулярной направлению камеры и проходящей через точку
        const planeHit = (e, p) => {
          const [x, y] = px(e), ray = scene.createPickingRay(x, y, B.Matrix.Identity(), cam), n = cam.getTarget().subtract(cam.position).normalize(), den = B.Vector3.Dot(n, ray.direction);
          if (Math.abs(den) < 1e-6) return null;
          return ray.origin.add(ray.direction.scale(B.Vector3.Dot(n, V3(p).subtract(ray.origin)) / den));
        };
        const onDown = e => {
          if (e.target !== canvas || e.button !== 0) return;
          const i = hit(e); if (i < 0) return;
          e.stopPropagation(); e.preventDefault();
          const h = planeHit(e, st.points[i]); st.selected = i;
          drag = { i, id: e.pointerId, off: h ? V3(st.points[i]).subtract(h) : B.Vector3.Zero() };
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
          canvas.style.cursor = 'grabbing'; refresh();
        };
        const onMove = e => {
          if (!drag) { if (e.target === canvas && !e.buttons) canvas.style.cursor = hit(e) >= 0 ? 'grab' : ''; return; }
          if (e.pointerId !== drag.id) return;
          e.stopPropagation();
          const h = planeHit(e, st.points[drag.i]);
          if (h) { const q = h.add(drag.off); st.points[drag.i] = [clamp(q.x), clamp(q.y)].concat(is3 ? [clamp(q.z)] : []); refresh(); }
        };
        const onUp = e => {
          if (!drag || e.pointerId !== drag.id) return;
          e.stopPropagation(); try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
          drag = null; canvas.style.cursor = '';
        };
        host.addEventListener('pointerdown', onDown, true);
        host.addEventListener('pointermove', onMove, true);
        ['pointerup', 'pointercancel'].forEach(t => host.addEventListener(t, onUp, true));

        /* ----- движение параметра t при пошаговом объяснении ----- */
        const setT = x => { const v = +x.toFixed(3); values.t = v; const inp = document.querySelector('input[data-id="t"]'), b = document.getElementById('v_t');
          if (inp) inp.value = v; if (b) b.textContent = v; refresh(); };

        return {
          update(v) {
            const n = v.degree;
            if (n !== degree) {                                   // сменилась степень: новый набор контрольных точек
              degree = n; st.points = initialPoints(n, dim); st.selected = 0;
              document.getElementById('legend').innerHTML = legendFor(n).map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('');
            }
            used.clear();
            const P = st.points, levels = deCasteljau(P, v.t), res = levels.at(-1)[0];

            const ck = JSON.stringify(P);                         // сама кривая зависит только от контрольных точек, а не от t
            if (ck !== curveKey || !pool.has('curve')) { tube('curve', 'curve', sampleCurve(P), .03, '#a78e52', .75, -.01); curveKey = ck; } else used.add('curve');
            if (v.t > 0) tube('trace', 'trace', Array.from({ length: 121 }, (_, i) => bezierPoint(P, v.t * i / 120)), .06, '#f6cb63', 1, -.04);
            if (showPoly) tube('polygon', 'polygon', P, .025, '#65829a', .85, 0);
            if (showCons) for (let i = 1; i < levels.length - 1; i++) {
              tube('lvl' + i, 'lvl' + i, levels[i], .035, colors[i], 1, -.02 - .005 * i);
              levels[i].forEach((p, j) => { dot('q' + i + '.' + j, 'q' + i, p, .22, colors[i], -.05); label('lq' + i + '.' + j, 'lblQ' + i, 'Q' + i + '.' + j, colors[i], p); });
            }
            dot('sel', 'sel', P[st.selected], is3 ? .75 : .7, '#eaf7ff', -.03, .3);
            P.forEach((p, i) => { dot('ctrl' + i, 'ctrl', p, .38, colors[0], -.06); label('lp' + i, 'lblP', 'P' + i, '#e2edf7', p); });
            dot('bpoint', 'bpoint', res, .46, '#f6cb63', -.08); label('lb', 'lblB', 'B(t)', '#f6cb63', res);
            for (const [k, m] of pool) if (!used.has(k)) { m.dispose(); pool.delete(k); }       // исчезнувшие объекты (меньше точек, выключено «Построение» …)
            syncEditor();
            return ['ok', 'B(t) = ' + pt(res) + ' при t = ' + f2(v.t) + '. Перетащите точки P₀–P' + subs[n] + ' мышью' + (is3 ? ' · пустое место — вращение' : '') + '.'];
          },

          tick(dt) {                                              // плавное изменение t (шаг «Кривая как след точки»)
            if (!sweep) return;
            sweep.el += dt * 1000; const k = Math.min(1, sweep.el / sweep.ms);
            setT(sweep.from + (sweep.to - sweep.from) * k * k * (3 - 2 * k)); if (k >= 1) sweep = null;
          },

          run() { const P = st.points; return 'B(' + f2(values.t) + ') = ' + pt(bezierPoint(P, values.t)); },
          reset() { degree = 0; sweep = null; toggles(true); },     // update пересоберёт исходные точки для текущей степени
          tutorialEnd() { sweep = null; toggles(true); refresh(); },

          /* ----- пошаговое объяснение (кнопка «Воспроизвести»); fx — номер карточки формулы в панели справа ----- */
          steps(v) {
            const n = v.degree, tt = v.t, T = f2(tt), TT = fT(tt), P = st.points.length === n + 1 ? st.points : initialPoints(n, dim);
            const L = deCasteljau(P, tt), res = L.at(-1)[0], keep = { set: { t: tt } };
            const out = [];
            out.push({ t: 'Что такое кривая Безье', show: [], run: () => { sweep = null; toggles(true); refresh(); }, ...keep,
              d: `Кривая Безье — гладкая кривая, форму которой задают несколько <b>контрольных точек</b>. Метод де Кастельжо строит любую её точку, используя только линейную интерполяцию — деление отрезков в одном и том же отношении. Разберём построение для кривой степени $n=${n}$.` });
            out.push({ t: 'Контрольные точки', show: ['ctrl', 'lblP', 'sel'], run: () => { sweep = null; }, ...keep,
              d: `Исходные данные — ${n + 1} ${plural(n + 1)} $P_0,\\dots,P_{${n}}$. Кривая начинается в $P_0$ и заканчивается в $P_{${n}}$, а промежуточные точки только «притягивают» её к себе. Любую точку можно перетащить мышью.`,
              tex: String.raw`P_0${ptT(P[0])},\ \dots,\ P_{${n}}${ptT(P[n])}` });
            out.push({ t: 'Контрольный многоугольник', show: ['polygon'], run: () => { sweep = null; }, ...keep,
              d: 'Соединим точки по порядку — получится <b>контрольный многоугольник</b>. Кривая повторяет его форму, но срезает углы и не проходит через внутренние вершины.' });
            out.push({ t: 'Параметр t', show: [], run: () => { sweep = null; }, ...keep,
              d: `Положение на кривой задаёт параметр $t$ от $0$ до $1$. Сейчас $t=${TT}$: мы найдём точку, до которой кривая «дошла» на ${Math.round(tt * 100)}% пути.`,
              tex: String.raw`t=${TT},\quad 0\le t\le1` });
            if (n > 1) {
              out.push({ t: 'Уровень 1: линейная интерполяция', show: ['lvl1', 'q1', 'lblQ1'], fx: 0, run: () => { sweep = null; }, ...keep,
                d: `На каждом звене многоугольника берём точку, которая делит его в отношении $t:(1-t)$ (при $t=${TT}$ — на расстоянии $${Math.round(tt * 100)}\\%$ длины от начала). Было ${n + 1} ${plural(n + 1)} — стало ${n}. Соединим новые точки — получим ломаную I уровня.`,
                tex: String.raw`Q_0^{(1)}=(1-t)P_0+tP_1=${ptT(L[1][0])}` });
            }
            for (let r = 2; r <= n - 1; r++) {
              const k = n + 1 - r;
              out.push({ t: `Уровень ${r}`, show: ['lvl' + r, 'q' + r, 'lblQ' + r], fx: 1, run: () => { sweep = null; }, ...keep,
                d: `Повторяем то же самое для точек предыдущего уровня: каждую пару соседних соединяем и делим в отношении $t:(1-t)$. Было ${k + 1} ${plural(k + 1)} — стало ${k}.`,
                tex: String.raw`Q_0^{(${r})}=(1-t)Q_0^{(${r - 1})}+tQ_1^{(${r - 1})}=${ptT(L[r][0])}` });
            }
            out.push({ t: 'Точка кривой B(t)', show: ['bpoint', 'lblB'], fx: 3, run: () => { sweep = null; }, ...keep,
              d: `Последний раз делим отрезок между двумя оставшимися точками уровня $${n - 1}$ в том же отношении. Остаётся одна точка — это и есть точка кривой $B(${TT})$.`,
              tex: String.raw`B(t)=(1-t)Q_0^{(${n - 1})}+tQ_1^{(${n - 1})}=${ptT(res)}` });
            out.push({ t: 'Кривая — след точки B(t)', show: ['curve', 'trace'], fx: 2, set: { t: 0 }, dur: 8000, run: () => { sweep = { from: 0, to: 1, el: 0, ms: 6500 }; },
              d: 'Теперь плавно меняем $t$ от $0$ до $1$. Всё построение перестраивается, а точка $B(t)$ прочерчивает кривую — жёлтый след.',
              tex: curveTex(n) });
            out.push({ t: 'Итог', show: ['curve', 'trace'], run: () => { sweep = null; }, ...keep,
              d: 'При $t=0$ точка совпадает с $P_0$, при $t=1$ — с последней точкой, а вся кривая лежит внутри выпуклой оболочки контрольных точек. Попробуйте перетащить точки или изменить степень кривой.',
              tex: String.raw`B(0)=P_0,\qquad B(1)=P_{${n}}` });
            return out;
          },

          dispose() {
            host.removeEventListener('pointerdown', onDown, true); host.removeEventListener('pointermove', onMove, true);
            ['pointerup', 'pointercancel'].forEach(t => host.removeEventListener(t, onUp, true));
            canvas.style.cursor = ''; ctl.forEach(el => el.remove()); style.remove();
            Object.values(labelMats).forEach(m => { m.emissiveTexture && m.emissiveTexture.dispose(); m.dispose(); });
            Object.values(matCache).forEach(m => m.dispose()); pool.clear(); S = null;
          }
        };
      }
    };
  }

  MathSite.register(makeScene(2));
  MathSite.register(makeScene(3));
})();
