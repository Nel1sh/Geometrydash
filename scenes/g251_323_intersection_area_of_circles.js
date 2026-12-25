// Площадь пересечения двух кругов. Подключается вместо исходного файла сцены.
(() => {
  const blue = '#60b5ff',
    orange = '#ffab60',
    green = '#49e3a2',
    pink = '#ff83b2',
    gold = '#ffd36a',
    violet = '#ba9aff',
    muted = '#b8c7db';
  const tau = 2 * Math.PI,
    eps = 1e-8;
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  const mix = (a, b, t) => a + (b - a) * t;
  const fmt = (n) => String(+n.toFixed(3)).replace('.', ',').replace('-', '−');
  const areaText = (s) => (s === 0 ? 'S = 0 м²' : 'S ≈ ' + fmt(s) + ' м²');
  const tex = String.raw;

  // Длины проекций могут быть отрицательными. В таком случае один из
  // центральных углов больше π, и рисовать нужно именно большую дугу.
  function geometry({ r1, r2, d }) {
    const sum = r1 + r2,
      diff = Math.abs(r1 - r2);
    const kind = d > sum + eps ? 0 : d >= sum - eps ? 1 : d <= diff + eps ? 2 : 3;
    const name = [
      'Круги не пересекаются',
      'Внешнее касание',
      d < eps && diff < eps
        ? 'Круги совпадают'
        : Math.abs(d - diff) < eps
          ? 'Внутреннее касание'
          : 'Один круг внутри другого',
      'Частичное пересечение',
    ][kind];
    const g = { r1, r2, d, sum, diff, kind, name, area: 0 };
    if (kind === 2) g.area = Math.PI * Math.min(r1, r2) ** 2;
    if (kind !== 3) return g;
    const a = (d * d + r1 * r1 - r2 * r2) / (2 * d);
    const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const t1 = Math.atan2(h, a),
      t2 = Math.atan2(h, d - a);
    const s1 = r1 * r1 * t1,
      s2 = r2 * r2 * t2;
    return { ...g, a, h, t1, t2, s1, s2, area: Math.max(0, s1 + s2 - h * d) };
  }

  function info(v) {
    const g = geometry(v);
    return [
      {
        title: 'О задаче',
        html: 'Даны радиусы r₁, r₂ и расстояние d между центрами O₁ и O₂. Найдём площадь общей части кругов. Выберите формулу, чтобы посмотреть соответствующий случай.',
      },
      {
        title: 'Взаимное положение кругов',
        formulas: [
          {
            label: 'Круги не пересекаются',
            target: 'apart',
            color: violet,
            tex: tex`d>r_1+r_2,\quad S=0`,
            note: 'Между окружностями есть зазор.',
          },
          {
            label: 'Внешнее касание',
            target: 'touch',
            color: gold,
            tex: tex`d=r_1+r_2,\quad S=0`,
            note: 'Общая точка T лежит на линии центров.',
          },
          {
            label: 'Вложение или совпадение',
            target: 'inside',
            color: green,
            tex: tex`\small d\le |r_1-r_2|,\quad S=\pi\min(r_1,r_2)^2`,
            note: 'Общая часть равна меньшему кругу.',
          },
          {
            label: 'Частичное пересечение',
            target: 'lens',
            color: green,
            tex: tex`\small\begin{gathered}|r_1-r_2|<d<r_1+r_2\\[3pt] S=\tfrac12 r_1^2\alpha_1+\tfrac12 r_2^2\alpha_2-hd\end{gathered}`,
            note: 'α₁ и α₂ — центральные углы в радианах. h — половина длины общей хорды AB.',
          },
        ].map((row, i) => ({ ...row, note: row.note + (i === g.kind ? ' ' + areaText(g.area) + '.' : '') })),
      },
    ];
  }

  function examples(v) {
    const sum = v.r1 + v.r2,
      diff = Math.abs(v.r1 - v.r2);
    return [sum + Math.min(3, sum * 0.45), sum, diff * 0.4, (sum + diff) / 2];
  }
  // Сравнительные примеры не записываются в ползунки. В конце возвращаем
  // исходное расстояние, даже если пользователь перешёл прямо к результату.
  let activate;
  function steps(v) {
    const g = geometry(v),
      { r1, r2, d, name, kind, sum, diff, h, t1, t2, s1, s2, area } = g;
    const list = [];
    function step(key, t, description, color, formula, fx, distance = d) {
      const item = { key, t, d: description, color, tex: formula, fx, distance };
      item.run = () => activate?.(item);
      list.push(item);
    }
    const [far, touch, inside] = examples(v);
    const condition = [tex`d>r_1+r_2`, tex`d=r_1+r_2`, tex`d\le |r_1-r_2|`, tex`|r_1-r_2|<d<r_1+r_2`][kind];
    step(
      'plane',
      'Плоскость XY',
      'Отметим центры O₁ и O₂ на оси X. Начало координат находится посередине между ними.',
      muted,
      tex`O_1(-${fmt(d / 2)};0),\quad O_2(${fmt(d / 2)};0)`.replace('(-0;', '(0;'),
    );
    step(
      'first',
      'Первый круг',
      'Из центра O₁ проведём радиус и опишем окружность.',
      blue,
      tex`r_1=${fmt(r1)}\,\text{м}`,
    );
    step(
      'second',
      'Второй круг',
      'Построим круг с центром O₂. Соединим центры отрезком длины d.',
      orange,
      tex`r_2=${fmt(r2)}\,\text{м},\quad d=${fmt(d)}\,\text{м}`,
    );
    step(
      'case',
      name,
      'Сравним d = ' +
        fmt(d) +
        ' м с суммой радиусов ' +
        fmt(sum) +
        ' м и модулем их разности ' +
        fmt(diff) +
        ' м.',
      [violet, gold, green, pink][kind],
      condition,
      kind,
    );
    if (kind === 3) {
      step(
        'points',
        'Точки пересечения A и B',
        'Отметим обе точки, через которые проходят окружности.',
        pink,
        tex`A(${fmt(g.a - d / 2)};${fmt(h)}),\quad B(${fmt(g.a - d / 2)};-${fmt(h)})`,
        3,
      );
      step(
        'chord',
        'Общая хорда AB',
        'Соединим A и B. Прямая O₁O₂ делит хорду пополам в точке H.',
        pink,
        tex`h=AH\approx ${fmt(h)},\quad AB=2h\approx ${fmt(2 * h)}`,
        3,
      );
      step(
        'triangle',
        'Радиусы и линия центров',
        'Проведём к точке A радиусы обоих кругов. Теперь известны все стороны треугольника O₁AO₂.',
        gold,
        tex`r_1=${fmt(r1)},\quad r_2=${fmt(r2)},\quad d=${fmt(d)}`,
        3,
      );
      for (const i of [1, 2]) {
        const angle = 2 * (i === 1 ? t1 : t2);
        step(
          'angle' + i,
          i === 1 ? 'Центральный угол α₁' : 'Центральный угол α₂',
          i === 1
            ? 'По теореме косинусов найдём угол AO₁O₂. Он равен половине угла сектора первого круга.'
            : 'Повторим расчёт для второго круга. Дуга от A до B проходит внутри первого круга.',
          i === 1 ? blue : orange,
          tex`\cos\frac{\alpha_${i}}2=\frac{d^2+r_${i}^2-r_${3 - i}^2}{2dr_${i}},\quad\alpha_${i}\approx ${fmt(angle)}`,
          3,
        );
      }
      step(
        'sector1',
        'Сектор первого круга',
        'Умножим квадрат первого радиуса на половину угла α₁ в радианах.',
        blue,
        tex`S_1=\tfrac12r_1^2\alpha_1\approx ${fmt(s1)}\,\text{м}^2`,
        3,
      );
      step(
        'sector2',
        'Сектор второго круга',
        'Так же вычислим площадь второго сектора. Границы обоих секторов проходят через A и B.',
        orange,
        tex`S_2=\tfrac12r_2^2\alpha_2\approx ${fmt(s2)}\,\text{м}^2`,
        3,
      );
      step(
        'quad',
        'Четырёхугольник O₁AO₂B',
        'В сумме площадей секторов получилась лишняя площадь. Её дают две равные треугольные части с основанием d и высотой h.',
        violet,
        tex`S_{O_1AO_2B}=2\cdot\tfrac12dh\approx ${fmt(d * h)}\,\text{м}^2`,
        3,
      );
      step(
        'lens',
        'Площадь общей части',
        'Из суммы площадей секторов вычтем площадь четырёхугольника. Зелёным выделена общая часть.',
        green,
        tex`S=S_1+S_2-hd\approx ${fmt(area)}\,\text{м}^2`,
        3,
      );
    } else {
      step(
        'lens',
        'Площадь общей части',
        kind === 2
          ? 'Весь меньший круг принадлежит обоим кругам.'
          : kind === 1
            ? 'Круги имеют только одну общую точку T. Площадь точки равна нулю.'
            : 'Общих точек нет. Площадь пересечения равна нулю.',
        kind === 2 ? green : gold,
        kind === 2 ? tex`S=\pi\min(r_1,r_2)^2\approx ${fmt(area)}` : 'S=0',
        kind,
      );
    }
    step(
      'touch',
      'Сравнение · касание',
      'Установим расстояние, равное сумме радиусов. В точке T проведём общую касательную.',
      gold,
      tex`d=r_1+r_2=${fmt(touch)},\quad S=0`,
      1,
      touch,
    );
    step(
      'apart',
      'Сравнение · круги раздельны',
      'Увеличим расстояние. Между кругами появился зазор длиной ' + fmt(far - touch) + ' м.',
      violet,
      tex`d=${fmt(far)}>${fmt(sum)},\quad S=0`,
      0,
      far,
    );
    step(
      'inside',
      diff < eps ? 'Сравнение · совпадение' : 'Сравнение · вложение',
      diff < eps
        ? 'Совместим центры. При равных радиусах круги совпадают.'
        : 'Сблизим центры. Теперь меньший круг целиком внутри большего.',
      green,
      tex`d=${fmt(inside)},\quad S=\pi\min(r_1,r_2)^2\approx ${fmt(Math.PI * Math.min(r1, r2) ** 2)}`,
      2,
      inside,
    );
    step(
      'result',
      'Результат',
      'При заданном d = ' + fmt(d) + ' м — ' + name.toLowerCase() + '. ' + areaText(area) + '.',
      green,
      null,
      kind,
    );
    return list;
  }

  // Рисуем поверх сетки Babylon в проекции той же ортографической камеры.
  // Все размеры фигур — в метрах, толщина линий и текст — в пикселях.
  function painter(layer, cam) {
    const c = layer.getContext('2d');
    let w, h, scale, boxes, small;
    const X = (x) => (x - cam.orthoLeft) * scale;
    const Y = (y) => (cam.orthoTop - y) * scale;
    function stroke(path, color, width = 2, glow = 0, alpha = 1, dash = []) {
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.setLineDash(dash);
      if (glow) {
        c.shadowColor = color;
        c.shadowBlur = (glow * layer.width) / w;
      }
      c.stroke(path);
      c.restore();
    }
    function fill(path, color, alpha) {
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.fill(path);
      c.restore();
    }
    function arc(p, r, a = 0, b = tau, slice = false) {
      const path = new Path2D();
      if (slice) path.moveTo(...p);
      path.arc(...p, r, a, b);
      if (slice) path.closePath();
      return path;
    }
    function line(p, q, color, progress = 1, width = 2, glow = 0, dash = []) {
      if (progress <= 0) return;
      const path = new Path2D();
      path.moveTo(...p);
      path.lineTo(mix(p[0], q[0], progress), mix(p[1], q[1], progress));
      stroke(path, color, width, glow, 1, dash);
    }
    function dot(p, color, k = 1) {
      if (k <= 0) return;
      fill(arc(p, 9 * k), color, 0.2);
      fill(arc(p, 4.2 * k), color, 1);
      fill(arc(p, 1.8 * k), '#fff', 1);
    }
    function label(p, text, color, dx = 0, dy = 0, strong = false) {
      if (p[0] < -5 || p[0] > w + 5 || p[1] < -5 || p[1] > h + 5) return;
      c.font = '600 ' + (small ? 12 : strong ? 16 : 14) + 'px "Segoe UI", Arial, sans-serif';
      const bw = c.measureText(text).width + (strong ? 22 : 12),
        bh = small ? 20 : strong ? 32 : 23;
      const x = clamp(p[0] + dx - bw / 2, 4, w - bw - 4),
        y0 = p[1] + dy - bh / 2;
      let y;
      for (const offset of [0, -1, 1, -2, 2, -3, 3]) {
        y = clamp(y0 + offset * (bh + 4), 4, h - bh - 4);
        if (!boxes.some(([l, t, r, b]) => x < r + 2 && x + bw > l - 2 && y < b + 2 && y + bh > t - 2)) break;
      }
      boxes.push([x, y, x + bw, y + bh]);
      const bg = new Path2D();
      bg.roundRect(x, y, bw, bh, strong ? 9 : 6);
      fill(bg, '#0d1421', 0.95);
      stroke(bg, color, 1, 0, strong ? 0.48 : 0.18);
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.fillStyle = color;
      c.fillText(text, x + bw / 2, y + bh / 2 + 0.5);
    }
    function disc(p, r, color, k, focus) {
      if (k <= 0) return;
      const path = arc(p, r);
      const wash = c.createRadialGradient(...p, r * 0.18, ...p, r);
      wash.addColorStop(0, color + '16');
      wash.addColorStop(1, color + '52');
      fill(path, wash, k * (focus ? 1 : 0.68));
      stroke(
        arc(p, r, -Math.PI / 2, -Math.PI / 2 + tau * k),
        color,
        focus ? 2.5 : 1.5,
        focus ? 9 : 0,
        focus ? 1 : 0.82,
      );
    }

    return function paint(g, key, t, distanceMoving, axes) {
      w = layer.clientWidth;
      h = layer.clientHeight;
      if (!w || !h || !(cam.orthoRight > cam.orthoLeft)) return;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      if (layer.width !== Math.round(w * ratio)) layer.width = Math.round(w * ratio);
      if (layer.height !== Math.round(h * ratio)) layer.height = Math.round(h * ratio);
      c.setTransform(layer.width / w, 0, 0, layer.height / h, 0, 0);
      c.clearRect(0, 0, w, h);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      boxes = [];
      small = w < 460;
      scale = w / (cam.orthoRight - cam.orthoLeft);
      const { kind, d, a, h: height, t1, t2 } = g;
      const u = [X(-d / 2), Y(0)],
        v = [X(d / 2), Y(0)],
        o = [X(0), Y(0)];
      const r = g.r1 * scale,
        s = g.r2 * scale;
      const focus = (...keys) => keys.includes(key);
      const k = smooth(t / 0.83),
        late = smooth((t - 0.24) / 0.65);
      const glow = 6 + 6 * Math.sin(Math.PI * clamp(t / 1.35));
      const moving = distanceMoving && t < 1.22;
      const summary = focus('idle', 'lens', 'inside', 'result', 'touch', 'apart', 'case');
      const second = !focus('plane', 'first');
      const part = kind === 3;
      const alpha = focus('angle1', 'angle2', 'sector1', 'sector2');
      const A = part ? [X(a - d / 2), Y(height)] : null;
      const B = part ? [A[0], Y(-height)] : null;
      const H = part ? [A[0], o[1]] : null;
      if (!focus('plane')) disc(u, r, blue, focus('first') ? k : 1, focus('first', 'angle1', 'sector1'));
      if (second) disc(v, s, orange, focus('second') ? k : 1, focus('second', 'angle2', 'sector2'));

      if (summary && (kind === 2 || part)) {
        const lens = new Path2D();
        if (kind === 2) lens.arc(...(r <= s ? u : v), Math.min(r, s), 0, tau);
        else {
          lens.arc(...u, r, -t1, t1);
          lens.arc(...v, s, Math.PI - t2, Math.PI + t2);
          lens.closePath();
        }
        const f = moving ? 0.65 : focus('idle') ? 1 : focus('case') ? 0.43 : k;
        fill(lens, green, f * 0.48);
        stroke(lens, green, 2.2, focus('idle') ? 4 : glow, f);
      }
      if (part && alpha) {
        const left = focus('angle1', 'sector1'),
          sector = focus('sector1', 'sector2');
        const center = left ? u : v,
          rad = left ? r : s,
          angle = left ? t1 : t2,
          color = left ? blue : orange;
        const start = (left ? 0 : Math.PI) - angle,
          end = start + 2 * angle * k;
        const inner = Math.min(rad * 0.41, 55);
        fill(arc(center, sector ? rad : inner, start, end, true), color, sector ? 0.42 : 0.25);
        stroke(arc(center, rad, start, end), color, 3.2, glow);
        stroke(arc(center, inner, start, end), color, 2, 4);
        line(center, A, color, k, 2, 4);
        line(center, B, color, k, 2, 4);
        if (!sector) line(center, left ? v : u, muted, 1, 1.2, 0, [4, 6]);
        if (k > 0.25)
          label([center[0] + (left ? 1 : -1) * inner * 0.65, center[1]], left ? 'α₁' : 'α₂', color, 0, -13);
      }
      if (part && focus('quad')) {
        const shape = new Path2D();
        shape.moveTo(...u);
        for (const p of [A, v, B]) shape.lineTo(...p);
        shape.closePath();
        fill(shape, violet, 0.37 * k);
        stroke(shape, violet, 2.4, glow, k);
      }
      if (
        second &&
        (g.demo ||
          focus('second', 'case', 'triangle', 'chord', 'quad', 'touch', 'apart', 'inside', 'plane', 'idle'))
      ) {
        const hot = focus('triangle', 'second', 'case', 'touch', 'apart', 'inside');
        line(
          u,
          v,
          hot ? gold : muted,
          focus('second', 'triangle') ? k : 1,
          hot ? 2 : 1.15,
          hot ? 4 : 0,
          hot ? [] : [4, 5],
        );
        if (!focus('chord', 'quad', 'plane') && d * scale > 58)
          label(
            o,
            'd = ' + fmt(+d.toFixed(2)),
            hot ? gold : muted,
            kind === 1 && Math.abs(g.r1 - g.r2) * scale < 100 ? -40 : 0,
            21,
          );
      }
      if (focus('first', 'second', 'idle', 'case')) {
        const p = [u[0] - r * 0.8, u[1] - r * 0.6],
          q = [v[0] + s * 0.8, v[1] - s * 0.6];
        line(u, p, blue, focus('first') ? k : 1, 2, 4);
        label([(u[0] + p[0]) / 2, (u[1] + p[1]) / 2], 'r₁ = ' + fmt(g.r1), blue, -7, -16);
        if (second) {
          line(v, q, orange, focus('second') ? k : 1, 2, 4);
          label([(v[0] + q[0]) / 2, (v[1] + q[1]) / 2], 'r₂ = ' + fmt(g.r2), orange, 7, -16);
        }
      }
      if (part && focus('triangle')) {
        line(u, A, blue, k, 2.4, glow);
        line(v, A, orange, late, 2.4, glow);
        label([(u[0] + A[0]) / 2, (u[1] + A[1]) / 2], 'r₁', blue, -10, -10);
        label([(v[0] + A[0]) / 2, (v[1] + A[1]) / 2], 'r₂', orange, 10, -10);
      }
      if (part && focus('chord', 'quad')) {
        line(A, B, pink, k, 1.7, 4);
        line(H, A, pink, late, 3.5, glow);
        dot(H, pink, late);
        label(H, 'H', pink, 17, 16);
        label([H[0], (A[1] + H[1]) / 2], 'h', pink, 16, 0);
      }
      if (part && (alpha || focus('points', 'chord', 'triangle', 'quad', 'idle', 'case'))) {
        dot(A, pink, focus('points') ? k : 1);
        dot(B, pink, focus('points') ? late : 1);
        label(A, 'A', pink, 0, -20);
        label(B, 'B', pink, 0, 20);
      }
      if (summary && kind === 1) {
        const T = [u[0] + r, o[1]],
          len = Math.min(h * 0.4, Math.max(50, Math.min(r, s) * 1.15));
        line(
          [T[0], T[1] - len],
          [T[0], T[1] + len],
          gold,
          smooth((t - (distanceMoving ? 1.15 : 0)) / 0.6),
          2,
          glow,
        );
        dot(T, gold);
        label(T, 'T', gold, 17, -20);
      } else if (summary && kind === 0) {
        const l = [u[0] + r, o[1]],
          b = [v[0] - s, o[1]];
        line(l, b, violet, 1, 3, glow);
        dot(l, violet);
        dot(b, violet);
      }
      if (d * scale < 12 && second) {
        dot(o, green);
        label(o, 'O₁ = O₂', green, 0, -22);
      } else {
        dot(u, blue);
        label(u, 'O₁', blue, -17, 19);
        if (second) {
          dot(v, orange);
          label(v, 'O₂', orange, 17, 19);
        }
      }
      if (summary && !focus('case')) {
        const color = kind === 1 ? gold : kind === 0 ? violet : green;
        label([w / 2, small ? 20 : 27], (g.demo ? 'Пример · ' : '') + areaText(g.area), color, 0, 0, true);
      } else if (focus('sector1', 'sector2', 'quad')) {
        const i = focus('sector1'),
          q = focus('quad');
        label(
          [w / 2, small ? 20 : 27],
          (q ? 'hd' : i ? 'S₁' : 'S₂') + ' ≈ ' + fmt(q ? height * d : i ? g.s1 : g.s2) + ' м²',
          q ? violet : i ? blue : orange,
          0,
          0,
          true,
        );
      }
      if (axes) {
        label([clamp(X(5), 6, w - 15), Y(0)], 'X', '#ff9292', 12, -18);
        label([X(0), clamp(Y(5), 10, h - 5)], 'Y', '#84df99', small ? -20 : 17, 4);
        if (focus('plane') && d * scale > 75) label(o, 'O', muted, 0, 17);
      }
    };
  }

  function build({ B, scene, root, cam, canvas, mat }) {
    canvas ||= scene.getEngine().getRenderingCanvas();
    cam ||= scene.activeCamera;
    const $ = (s) => document.querySelector(s);
    const panel = $('#pbody'),
      play = $('#play'),
      ui = $('#steps');
    const shared = !!(ui && MathSite.walkthrough);
    const oldPlay = play.onclick,
      oldLabel = play.textContent;
    const holder = canvas.parentElement,
      oldPosition = holder.style.position;
    if (getComputedStyle(holder).position === 'static') holder.style.position = 'relative';
    const layer = document.createElement('canvas');
    layer.className = 'circles-plot';
    layer.setAttribute('aria-hidden', 'true');
    holder.append(layer);
    const paint = painter(layer, cam);
    const style = document.createElement('style');
    style.textContent = `
      .circles-plot{position:absolute;pointer-events:none;z-index:1;background:transparent;border:none;border-radius:10px}
      .circles-live #steps{transition:border-color .35s;border-color:color-mix(in srgb,var(--focus) 36%,#363940)}
      .circles-live #steps[data-state="idle"]{border-color:var(--line)}
      .circles-live #steps:is([data-state="playing"],[data-state="paused"]) #stepBadge{background:var(--focus);color:#101824;transition:background .24s}
      .circles-live .t-progress{gap:3px;flex-basis:340px}
      .circles-live .t-progress button::after{background:var(--focus);transition:background .3s}
      .circles-live .t-fm{font-size:clamp(13px,1.1vw,16px);color:var(--focus)}
      .circles-live .legend{gap:8px 15px;color:#ccd3dc}
      .circles-live .legend i{border-radius:50%;width:8px;height:8px}
      .circles-live #pbody .fx{padding:10px 12px}
      .circles-live #pbody .fx.on{--c:var(--focus)!important;box-shadow:0 0 0 1px var(--focus),0 0 16px color-mix(in srgb,var(--focus) 20%,transparent)}
      .circles-live #pbody .fx .lab{font-size:13px;letter-spacing:0;color:#e3e8f0}
      .circles-live #pbody .fx small{font-size:12px;line-height:1.5;color:#bdc5d1}
      .circles-live #pbody .tex{font-size:13px}
      .circles-live #pbody .fx[hidden]{display:none}
      .circles-mini{background:var(--deep);border:1px solid var(--line);border-radius:10px;padding:13px;margin-top:10px;min-width:0}
      .circles-mini strong{color:var(--focus)}
      .circles-mini p{margin:6px 0;color:#d0d5de}
      .circles-mini .math{overflow-x:auto;min-height:40px}
      .circles-mini footer{display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:9px}
      .circles-mini button,.circles-mini select{font:inherit;color:var(--tx);background:var(--panel);border:1px solid var(--line);border-radius:6px;cursor:pointer;padding:4px 10px}
      .circles-mini button:disabled{opacity:.45}
      .circles-mini progress{flex:1;min-width:45px;accent-color:var(--focus);height:8px}
      @container (max-width:465px){.circles-live .t-progress{flex-basis:100%}}
    `;
    document.head.append(style);
    const host = canvas.closest('.layout') || document.body;
    host.classList.add('circles-live');
    let data,
      current = null,
      time = 2,
      distance = 0,
      from = 0,
      selected = -1;
    let autoplay = false,
      paused = false,
      localSteps = [],
      pos = 0,
      elapsed = 0,
      mini;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const setColor = (color) => host.style.setProperty('--focus', color);
    function begin(item) {
      from = distance;
      current = item;
      time = motion.matches ? 3 : 0;
      setColor(item.color);
    }
    activate = begin;
    function clear() {
      current = null;
      time = 3;
      from = distance = data.d;
      setColor(green);
    }
    // Прозрачные диски сохраняют выбор объекта мышью в Babylon.
    const picks = ['leftCircle', 'rightCircle'].map((name) => {
      const mesh = B.MeshBuilder.CreateDisc(name, { radius: 1, tessellation: 96 }, scene);
      mesh.parent = root;
      mesh.material = mat(blue, 0, true);
      return mesh;
    });
    function onFormula(e) {
      if (!e.target.closest('.fx')) return;
      const row = panel.querySelector('.fx.on');
      highlight(row ? +row.dataset.i : -1);
      if (row) row.classList.add('on');
    }
    if (!shared) panel.addEventListener('click', onFormula);
    function pick(event) {
      if (event.type !== B.PointerEventTypes.POINTERTAP || !data || (current?.key && !current.manual)) return;
      if (!picks.includes(event.pickInfo?.pickedMesh)) {
        if (!shared && current?.manual) clear();
        return;
      }
      const row = panel.querySelector('[data-i="' + geometry(data).kind + '"]');
      if (row && !row.classList.contains('on')) row.click();
    }
    const pointer = scene.onPointerObservable.add(pick);

    // Резервное управление для исходной версии сайта без общего проигрывателя.
    function miniControls() {
      const last = pos === localSteps.length - 1;
      const label = autoplay
        ? 'Пауза'
        : paused
          ? 'Продолжить'
          : current && last
            ? 'Повторить'
            : 'Воспроизвести';
      play.textContent = mini.querySelector('[data-c=go]').textContent = label;
      mini.querySelector('[data-c=prev]').disabled = !current || pos === 0;
      mini.querySelector('[data-c=next]').disabled = !!current && last;
      mini.querySelector('strong').textContent =
        current && !current.manual
          ? (last && !autoplay && !paused ? 'Готово ✓' : 'Шаг ' + (pos + 1) + ' / ' + localSteps.length) +
            ' · ' +
            current.t
          : 'Пошаговое объяснение';
      mini.querySelector('p').textContent =
        current && !current.manual
          ? current.d
          : 'Нажмите «Воспроизвести», чтобы увидеть построение и расчёт площади.';
      const eq = mini.querySelector('.math');
      eq.innerHTML =
        current?.tex && window.katex
          ? katex.renderToString(current.tex.replace(/(\d),(?=\d)/g, '$1{,}'), {
              displayMode: true,
              throwOnError: false,
            })
          : '';
      mini.querySelector('progress').value =
        current && !current.manual
          ? (pos + (last && !autoplay && !paused ? 1 : elapsed / 4)) / localSteps.length
          : 0;
    }
    function localGo(i, run) {
      if (!localSteps.length) localSteps = steps(data);
      pos = clamp(i, 0, localSteps.length - 1);
      elapsed = 0;
      autoplay = run;
      paused = !run && pos < localSteps.length - 1;
      localSteps[pos].run();
      if (!run) time = 3;
      panel.querySelectorAll('.fx').forEach((row) => row.classList.toggle('on', +row.dataset.i === current.fx));
      miniControls();
    }
    function toggle() {
      if (autoplay || paused) {
        autoplay = !autoplay;
        paused = !autoplay;
        miniControls();
      } else localGo(0, true);
    }
    function localStop() {
      localSteps = [];
      pos = 0;
      autoplay = paused = false;
      clear();
      panel.querySelectorAll('.fx').forEach((row) => row.classList.remove('on'));
      miniControls();
    }
    if (!shared) {
      mini = document.createElement('section');
      mini.className = 'circles-mini';
      mini.innerHTML = `<strong aria-live="polite"></strong><p></p><div class="math"></div>
        <footer><button data-c="prev" aria-label="Назад">‹</button><button data-c="go"></button>
        <button data-c="next" aria-label="Вперёд">›</button><progress max="1" value="0"></progress>
        <button data-c="stop" aria-label="Остановить">■</button><select aria-label="Скорость">
        <option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option>
        <option value="2">2×</option><option value="2.5">2.5×</option></select></footer>`;
      canvas.after(mini);
      play.onclick = toggle;
      mini.onclick = (e) => {
        const cmd = e.target.dataset.c;
        if (cmd === 'go') toggle();
        if (cmd === 'stop') localStop();
        if (cmd === 'prev') localGo(pos - 1, false);
        if (cmd === 'next') localGo(current ? pos + 1 : 0, false);
      };
    }
    const random = document.createElement('button');
    random.type = 'button';
    random.className = 'btn primary';
    random.textContent = 'Случайный пример';
    $('#sliders').append(random);
    random.onclick = () => {
      const r1 = 2 + Math.floor(Math.random() * 4),
        r2 = 1 + Math.floor(Math.random() * 4);
      const k = geometry(data).kind;
      const d = [r1 + r2, Math.abs(r1 - r2) / 2, Math.max(r1, r2), r1 + r2 + 1][k];
      for (const [key, value] of Object.entries({ r1, r2, d: Math.floor(d * 2) / 2 })) {
        const input = $('input[data-id="' + key + '"]');
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };

    let previousRect = '',
      zoomGoal = 6,
      autoZoom = true,
      lastZoom;
    function manualCamera() {
      autoZoom = false;
    }
    canvas.addEventListener('wheel', manualCamera, { passive: true });
    function fit(dt) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const rect = [canvas.offsetLeft, canvas.offsetTop, w, h].join(',');
      if (rect !== previousRect) {
        layer.style.left = canvas.offsetLeft + canvas.clientLeft + 'px';
        layer.style.top = canvas.offsetTop + canvas.clientTop + 'px';
        layer.style.width = w + 'px';
        layer.style.height = h + 'px';
        previousRect = rect;
      }
      if (!autoZoom || !w || !h || typeof core === 'undefined' || !core.zoom) return;
      const r = Math.max(data.r1, data.r2);
      const wide = shared ? Math.max(w / h, 1.23) : w / h;
      const required = Math.max(
        r / 0.72,
        (r + Math.max(distance, current?.distance ?? 0) * 0.5) / (0.91 * wide),
      );
      zoomGoal = clamp(required, Math.min(6, Math.max(2, r * 1.5)), 40);
      if (lastZoom == null || motion.matches) lastZoom = zoomGoal;
      const z = mix(lastZoom, zoomGoal, 1 - Math.exp(-dt * 7));
      lastZoom = Math.abs(z - zoomGoal) < 0.002 ? zoomGoal : z;
      if (typeof zoom2 === 'undefined' || Math.abs(zoom2 - lastZoom) > 0.001) core.zoom([lastZoom]);
    }
    function tick(dt) {
      if (!data) return;
      const playing = shared ? ui.dataset.state === 'playing' : autoplay;
      const speed = +(shared ? $('#stepSpeed') : mini.querySelector('select')).value;
      const delta = Math.min(0.5, Math.max(0, dt)) * speed;
      if (shared && current && !current.manual && !panel.classList.contains('tut-on')) clear();
      if (!shared && autoplay) {
        elapsed += delta;
        if (elapsed >= 4) {
          if (pos < localSteps.length - 1) localGo(pos + 1, true);
          else {
            autoplay = paused = false;
            elapsed = 4;
            miniControls();
          }
        }
        mini.querySelector('progress').value = (pos + elapsed / 4) / localSteps.length;
      }
      if (current) {
        if (current.manual || playing) time += delta;
        else if (time === 0 || (shared && ui.dataset.state === 'done')) time = 3;
        distance = mix(from, current.distance, smooth(time / 1.22));
      }
      fit(dt);
      for (let i = 0; i < 2; i++) {
        picks[i].position.x = (i - 0.5) * distance;
        picks[i].scaling.setAll(i === 0 ? data.r1 : data.r2);
      }
      const g = geometry({ ...data, d: distance });
      if (current?.manual && Math.abs(current.distance - data.d) > eps) g.demo = true;
      paint(
        g,
        current?.key || 'idle',
        time,
        Math.abs(from - (current?.distance ?? data.d)) > eps,
        $('#chkAxes')?.checked,
      );
    }
    function highlight(i) {
      if (!data || (shared && panel.classList.contains('tut-on'))) return;
      if (!shared && current && !current.manual) localStop();
      if (i < 0) {
        selected = -1;
        clear();
        return;
      }
      if (selected === i && current?.manual) return;
      selected = i;
      const g = geometry(data);
      begin({
        manual: true,
        key: ['apart', 'touch', 'inside', 'lens'][i],
        color: [violet, gold, green, green][i],
        distance: i === g.kind ? data.d : examples(data)[i],
      });
    }
    return {
      update(v) {
        data = { r1: +v.r1, r2: +v.r2, d: Math.max(0, +v.d) };
        if (shared) clear();
        else localStop();
        selected = -1;
        const g = geometry(data);
        return ['ok', g.name + '. ' + areaText(g.area) + '.'];
      },
      highlight,
      tick,
      run: (v) => areaText(geometry(v).area),
      applyStep(step) {
        step?.run?.();
      },
      reset() {
        autoZoom = true;
        lastZoom = null;
      },
      dispose() {
        activate = null;
        panel.removeEventListener('click', onFormula);
        scene.onPointerObservable.remove(pointer);
        picks.forEach((m) => m.material.dispose());
        canvas.removeEventListener('wheel', manualCamera);
        if (mini) {
          play.onclick = oldPlay;
          play.textContent = oldLabel;
          mini.remove();
        }
        layer.remove();
        style.remove();
        random.remove();
        host.classList.remove('circles-live');
        host.style.removeProperty('--focus');
        holder.style.position = oldPosition;
      },
    };
  }

  MathSite.register({
    id: 'g251_323_intersection_area_of_circles',
    name: 'Площадь пересечения двух кругов',
    mode: '2d',
    icon: '◯',
    author: 'USMM',
    legend: [
      [blue, 'Круг O₁'],
      [orange, 'Круг O₂'],
      [pink, 'Хорда AB'],
      [green, 'Общая часть'],
    ],
    params: [
      { id: 'r1', label: 'Радиус круга 1', min: 0.5, max: 15, step: 0.5, value: 4, unit: ' м' },
      { id: 'r2', label: 'Радиус круга 2', min: 0.5, max: 15, step: 0.5, value: 3, unit: ' м' },
      { id: 'd', label: 'Расстояние между центрами', min: 0, max: 30, step: 0.5, value: 5, unit: ' м' },
    ],
    info,
    steps,
    build,
  });
})();
