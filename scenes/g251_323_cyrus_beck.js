/* Алгоритм Кируса–Бека: отсечение отрезка выпуклым многоугольником.
   Режим 2D. Ползунок «Шаг» (и кнопка «Воспроизвести») проходит стороны многоугольника по одной.
   Замените XXX в id и имени файла на номер вашей группы. */
(() => {
  // ----- чистая математика (без глобальных переменных) -----
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1]], dot = (u, v) => u[0] * v[0] + u[1] * v[1];
  function cb(v) {
    const n = v.n, P = [], N = [], steps = [];
    for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; P.push([v.R * Math.cos(a), v.R * Math.sin(a)]); }
    for (let i = 0; i < n; i++) { // обход против часовой → внешняя нормаль (dy, -dx)
      const d = sub(P[(i + 1) % n], P[i]), l = Math.hypot(...d); N.push([d[1] / l, -d[0] / l]); }
    const A = [v.ax, v.ay], Bp = [v.bx, v.by], D = sub(Bp, A), k = Math.min(Math.floor(v.step), n);
    let t1 = 0, t2 = 1, vis = true;
    for (let i = 0; i < k && vis; i++) {
      const num = dot(N[i], sub(A, P[i])), den = dot(N[i], D);
      if (Math.abs(den) < 1e-10) { steps.push({ num, den, t: null, kind: 'параллельна' }); if (num > 0) vis = false; continue; }
      const t = -num / den;
      if (den < 0) t1 = Math.max(t1, t); else t2 = Math.min(t2, t);
      steps.push({ num, den, t, kind: den < 0 ? 'вход' : 'выход' });
      if (t1 > t2) vis = false;
    }
    const at = t => [A[0] + t * D[0], A[1] + t * D[1]];
    return { P, N, A, Bp, D, k, n, steps, t1, t2, vis, at, done: k >= n };
  }
  const f3 = x => x.toFixed(3), fp = p => `(${p[0].toFixed(2)}; ${p[1].toFixed(2)})`;

  MathSite.register({
    id: 'g251_323_cyrus_beck',
    name: 'Кирус–Бек', mode: '2d', icon: '✂',
    author: 'Барбоза Р., Федоров В., Журбенко К.',
    legend: [['#9aa3b2', 'Многоугольник'], ['#4ade80', 'Внешние нормали'], ['#cc7777', 'Исходный отрезок'],
             ['#ffd54a', 'Видимая часть'], ['#22d3ee', 'Вход t₁'], ['#ff9f43', 'Выход t₂']],
    camera: { zoom: 6 },
    params: [ // первый параметр анимирует кнопка «Воспроизвести»
      { id: 'step', label: 'Шаг (стороны)', min: 0, max: 10, step: 1, value: 10 },
      { id: 'n', label: 'Сторон', min: 3, max: 10, step: 1, value: 5 },
      { id: 'R', label: 'Радиус', min: 1, max: 5, step: .1, value: 3 },
      { id: 'ax', label: 'A: x', min: -6, max: 6, step: .1, value: -4 },
      { id: 'ay', label: 'A: y', min: -5, max: 5, step: .1, value: -1 },
      { id: 'bx', label: 'B: x', min: -6, max: 6, step: .1, value: 4 },
      { id: 'by', label: 'B: y', min: -5, max: 5, step: .1, value: 2 }
    ],
    info: v => {
      const r = cb(v), s = r.steps[r.steps.length - 1];
      return [
        { title: 'Идея алгоритма', html: '<p>Отрезок задаётся параметрически: $P(t)=A+t\\,D$, $D=B-A$, $t\\in[0,1]$. ' +
          'Точка лежит внутри выпуклого многоугольника, если для каждой стороны $N_i\\cdot(P(t)-P_i)\\le 0$. ' +
          'Каждая сторона даёт кандидата на вход или выход. <b>Нажмите на формулу или объект</b>; ' +
          'ползунок «Шаг» или кнопка «Воспроизвести» проходят стороны по одной.</p>' },
        { title: 'Формулы', formulas: [
          { label: 'Отрезок', tex: String.raw`P(t)=A+t\,(B-A)`, target: ['seg', 'A', 'B'], color: '#cc7777',
            note: `$A=${fp(r.A)},\\ B=${fp(r.Bp)}$` },
          { label: 'Условие «внутри»', tex: String.raw`N_i\cdot(P(t)-P_i)\le 0`, target: 'normal', color: '#4ade80',
            note: 'нормали $N_i$ направлены наружу' },
          { label: 'Пересечение со стороной', tex: String.raw`t_i=-\frac{N_i\cdot(A-P_i)}{N_i\cdot D}`, target: 'cur', color: '#ffb020',
            note: s ? `сторона ${r.steps.length}: $N\\cdot D=${s.den.toFixed(2)}$ → ${s.kind}` + (s.t !== null ? `, $t=${f3(s.t)}$` : '') : 'шаг 0: стороны ещё не рассмотрены' },
          { label: 'Вход (максимум)', tex: String.raw`t_1=\max\{0,\ t_i : N_i\cdot D<0\}=${f3(r.t1)}`, target: 'pin', color: '#22d3ee' },
          { label: 'Выход (минимум)', tex: String.raw`t_2=\min\{1,\ t_i : N_i\cdot D>0\}=${f3(r.t2)}`, target: 'pout', color: '#ff9f43' },
          { label: 'Видимая часть', tex: String.raw`t_1\le t_2\ \Rightarrow\ [P(t_1),\,P(t_2)]`, target: 'clip', color: '#ffd54a',
            note: r.vis ? 'отрезок виден' : '$t_1>t_2$ — отрезок не виден' }
        ] }
      ];
    },
    // Пошаговое объяснение (кнопка «Воспроизвести»): стороны многоугольника разбираются по одной.
    // fx — номер карточки формулы в панели справа.
    steps: v => {
      const n = v.n, f2 = x => x.toFixed(2).replace('-', '−'), out = [];
      const full = cb({ ...v, step: n });
      out.push({ t: 'Задача', d: 'Нужно отсечь отрезок $AB$ выпуклым многоугольником — оставить только ту часть, что лежит внутри. Алгоритм Кируса–Бека делает это без вычисления всех пересечений: для каждой стороны определяется, где отрезок «входит» и где «выходит».', show: [], set: { step: 0 } });
      out.push({ t: 'Выпуклый многоугольник', d: `Многоугольник с ${n} сторонами (вершины отмечены красным). Он выпуклый, поэтому внутри него — ровно те точки, которые лежат по внутреннюю сторону каждой стороны.`, show: ['poly', 'vertex'], set: { step: 0 } });
      out.push({ t: 'Внешние нормали', d: 'Для каждой стороны проведём нормаль $N_i$ — вектор, перпендикулярный стороне и направленный наружу (зелёные стрелки). Точка $P$ внутри, если для любой стороны $N_i\\cdot(P-P_i)\\le 0$, то есть она «не дальше» стороны.',
        tex: String.raw`N_i\cdot(P-P_i)\le 0`, show: ['normal'], fx: 1 });
      out.push({ t: 'Отрезок AB', d: `Исходный отрезок от $A(${f2(v.ax)};\\,${f2(v.ay)})$ до $B(${f2(v.bx)};\\,${f2(v.by)})$. Любая его точка задаётся параметром $t\\in[0,1]$: при $t=0$ — это $A$, при $t=1$ — $B$. Будем искать допустимый отрезок значений $[t_1,\\,t_2]$.`,
        tex: String.raw`P(t)=A+t\,(B-A),\quad t\in[0,1]`, show: ['seg', 'A', 'B'], fx: 0 });
      for (let i = 1; i <= n; i++) {
        const r = cb({ ...v, step: i }), s = r.steps[r.steps.length - 1], prev = cb({ ...v, step: i - 1 });
        let d, tx;
        if (!prev.vis) break;
        if (!s) break;
        if (s.t === null) {
          d = `Отрезок параллелен стороне ($N\\cdot D = 0$), пересечения нет. ` + (s.num > 0 ? 'Он целиком снаружи этой стороны — значит, <b>невиден</b>.' : 'Он по внутреннюю сторону — эта сторона ничего не ограничивает.');
          tx = String.raw`N_${i}\cdot D=0`;
        } else {
          const onSeg = s.t >= 0 && s.t <= 1;
          d = `Сторона ${i}` + (i < n ? ' (оранжевая)' : '') + `: $N\\cdot D = ${f2(s.den)}$. ` + (s.den < 0 ? 'Отрезок идёт навстречу нормали — значит, здесь он <b>входит</b> в многоугольник. ' : 'Отрезок идёт по направлению нормали — значит, здесь он <b>выходит</b> наружу. ') +
            `Прямая, содержащая сторону, пересекает прямую $AB$ при $t = ${f3(s.t)}$` + (onSeg && i < n ? ` — это ${s.den < 0 ? 'голубая' : 'оранжевая'} точка на сцене. ` : onSeg ? '. ' : ' — вне отрезка ($t$ не лежит в $[0,1]$), поэтому на сцене такой точки нет. ') + (s.den < 0 ? `Вход берём максимальный: $t_1 = ${f3(r.t1)}$.` : `Выход берём минимальный: $t_2 = ${f3(r.t2)}$.`) +
            (r.vis ? '' : ' Теперь $t_1 > t_2$ — отрезок <b>целиком вне</b> многоугольника, остальные стороны можно не проверять.');
          tx = String.raw`t_{${i}}=-\frac{N_{${i}}\cdot(A-P_{${i}})}{N_{${i}}\cdot D}=${f3(s.t)}`;
        }
        out.push({ t: `Сторона ${i} из ${n}`, d, tex: tx, show: ['cur', 'cand', 'clip', 'pin', 'pout'], set: { step: i }, fx: 2, dur: 4200 });
        if (!r.vis) break;
      }
      out.push({ t: 'Вход: t₁', d: `Из всех «входов» выбираем самый поздний: $t_1 = ${f3(full.t1)}$ (голубая точка). До этого параметра отрезок ещё снаружи.`,
        tex: String.raw`t_1=\max\{0,\ t_i : N_i\cdot D<0\}=${f3(full.t1)}`, show: ['cur', 'cand', 'clip', 'pin', 'pout'], set: { step: n }, fx: 3 });
      out.push({ t: 'Выход: t₂', d: `Из всех «выходов» — самый ранний: $t_2 = ${f3(full.t2)}$ (оранжевая точка). После него отрезок снова снаружи.`,
        tex: String.raw`t_2=\min\{1,\ t_i : N_i\cdot D>0\}=${f3(full.t2)}`, set: { step: n }, fx: 4 });
      out.push({ t: 'Видимая часть', d: full.vis ? (full.t2 - full.t1 < 1e-6 ? `Отрезок только касается многоугольника в точке ${fp(full.at(full.t1))}.` : `Так как $t_1 \\le t_2$, внутри многоугольника остаётся отрезок от ${fp(full.at(full.t1))} до ${fp(full.at(full.t2))} (жёлтый). Всё остальное отсечено.`) :
          'Так как $t_1 > t_2$, пересечения нет: отрезок целиком вне многоугольника.',
        tex: String.raw`t_1\le t_2\ \Rightarrow\ [P(t_1),\,P(t_2)]`, set: { step: n }, fx: 5 });
      return out;
    },
    build({ B, scene, root, mat }) {
      const M = {}, mt = c => M[c] || (M[c] = mat(c, 1, true)), dyn = [];
      const bar = (name, p, q, w, c, z = 0) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1e-3;
        const m = B.MeshBuilder.CreateBox(name, { width: L, height: w, depth: .02 }, scene);
        m.parent = root; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z); m.rotation.z = Math.atan2(dy, dx);
        m.material = mt(c); dyn.push(m); return m; };
      const disc = (name, p, r, c, z = -.08) => { const m = B.MeshBuilder.CreateDisc(name, { radius: r, tessellation: 32 }, scene);
        m.parent = root; m.position.set(p[0], p[1], z); m.material = mt(c); dyn.push(m); return m; };
      return {
        update(v) {
          dyn.forEach(m => m.dispose()); dyn.length = 0;
          const r = cb(v), { P, N, n, A, Bp } = r;
          if (Math.hypot(...r.D) < 1e-9) { disc('A', A, .17, '#5aa9ff'); return ['err', 'Точки A и B совпадают — отрезка нет']; }
          P.forEach((p, i) => { const q = P[(i + 1) % n], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], e = [mid[0] + N[i][0] * .7, mid[1] + N[i][1] * .7];
            const cur = !r.done && i === r.k - 1;
            bar(cur ? 'cur' : 'poly', p, q, cur ? .1 : .05, cur ? '#ffb020' : '#9aa3b2');
            bar('normal', mid, e, .03, '#4ade80'); disc('normal', e, .07, '#4ade80', -.02); disc('vertex', p, .09, '#ff6b6b', -.03); });
          bar('seg', A, Bp, .04, '#cc7777', -.01);
          disc('A', A, .17, '#5aa9ff'); disc('B', Bp, .17, '#4ade80');
          const s = r.steps[r.steps.length - 1];
          if (!r.done && s && s.t !== null && s.t >= 0 && s.t <= 1) disc('cand', r.at(s.t), .12, s.den < 0 ? '#22d3ee' : '#ff9f43', -.1);
          if (r.vis) { const a = r.at(r.t1), b = r.at(r.t2);
            if (r.t2 - r.t1 > 1e-6) bar('clip', a, b, .12, '#ffd54a', -.04);
            disc('pin', a, .14, '#22d3ee', -.06); disc('pout', b, .14, '#ff9f43', -.07); }
          if (!r.done) return ['ok', `Шаг ${r.k} из ${n}` + (s ? `: сторона ${r.k} — ${s.kind}` : '') + `; t₁ = ${f3(r.t1)}, t₂ = ${f3(r.t2)}`];
          if (!r.vis) return ['warn', 'Пересечения нет — отрезок полностью вне многоугольника'];
          if (r.t2 - r.t1 < 1e-6) return ['warn', `Касание в точке ${fp(r.at(r.t1))}`];
          return ['ok', `Видимая часть: вход ${fp(r.at(r.t1))}, выход ${fp(r.at(r.t2))}`];
        },
        dispose() { dyn.forEach(m => m.dispose()); Object.values(M).forEach(m => m.dispose()); }
      };
    },
    commands: { // trace — таблица всех шагов в консоли
      trace(a, ctx) { const r = cb({ ...ctx.values, step: 10 });
        r.steps.forEach((s, i) => ctx.log(`сторона ${i + 1}: num=${s.num.toFixed(2)} den=${s.den.toFixed(2)} → ${s.kind}${s.t !== null ? ' t=' + f3(s.t) : ''}`));
        return r.vis ? ['ok', `t1=${f3(r.t1)}, t2=${f3(r.t2)}`] : ['warn', 'отрезок не виден']; }
    }
  });
})();
