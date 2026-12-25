(() => {
  const params = [
    { id: 'px', label: 'X точки P', min: -10, max: 10, step: 0.01, value: -2 },
    { id: 'py', label: 'Y точки P', min: -10, max: 10, step: 0.01, value: 2 },
    { id: 'pz', label: 'Z точки P', min: -10, max: 10, step: 0.01, value: -2 },
    { id: 'plx', label: 'X точки P₀', min: -10, max: 10, step: 0.01, value: 1 },
    { id: 'ply', label: 'Y точки P₀', min: -10, max: 10, step: 0.01, value: -1 },
    { id: 'plz', label: 'Z точки P₀', min: -10, max: 10, step: 0.01, value: 0 },
    {
      id: 'tiltX',
      label: 'Наклон α вокруг X (°)',
      min: -85,
      max: 85,
      step: 1,
      value: 25,
    },
    {
      id: 'tiltZ',
      label: 'Наклон α вокруг Z (°)',
      min: -85,
      max: 85,
      step: 1,
      value: -15,
    },
    {
      id: 'randomPlanePointExample',
      type: 'button',
      label: 'Случайный пример',
    },
  ];

  const coordinateParams = params.filter((p) => p.type !== 'button');
  const randomParam = params.find((p) => p.type === 'button');
  const TOLERANCE = 0.08;

  function getPlaneTransform(tiltXDeg, tiltZDeg) {
    const B = BABYLON;
    const rx = B.Tools.ToRadians(tiltXDeg);
    const rz = B.Tools.ToRadians(tiltZDeg);

    const rotMatrix = B.Matrix.RotationX(rx).multiply(B.Matrix.RotationZ(rz));
    const normal = B.Vector3.TransformNormal(new B.Vector3(0, 0, 1), rotMatrix).normalize();
    const uAxis = B.Vector3.TransformNormal(new B.Vector3(1, 0, 0), rotMatrix).normalize();
    const vAxis = B.Vector3.Cross(normal, uAxis).normalize();

    return { normal, uAxis, vAxis, rotMatrix };
  }

  const num = (n) => String(+n.toFixed(3)).replace('.', ',');
  const coord = (p) => '(' + p.asArray().map(num).join('; ') + ')';
  const green = '#4ade80',
    blue = '#5aa9ff',
    yellow = '#ffcc33',
    orange = '#ff9f43';
  function calculate(v) {
    const V = BABYLON.Vector3;
    const base = new V(v.plx, v.ply, v.plz),
      p = new V(v.px, v.py, v.pz);
    const { normal: n, rotMatrix } = getPlaneTransform(v.tiltX, v.tiltZ);
    const a = p.subtract(base),
      s = V.Dot(n, a),
      h = p.subtract(n.scale(s));
    const d = Math.abs(s),
      hit = d <= TOLERANCE;
    const result = hit
      ? 'Точка P принадлежит плоскости α с заданной точностью.'
      : 'Точка P не принадлежит плоскости α.';
    const comparison =
      !hit && +d.toFixed(3) === TOLERANCE
        ? 'd > 0,08'
        : 'd ≈ ' + num(d) + ' ' + (hit ? '≤' : '>') + ' ' + num(TOLERANCE);
    return { base, p, n, rotMatrix, a, s, h, d, hit, result, comparison, color: hit ? green : orange };
  }
  function info(v) {
    const c = calculate(v);
    return [
      {
        title: 'О задаче',
        html: 'Плоскость α проходит через P₀. Проверим, лежит ли точка P на α. Измените координаты или наклон ползунками либо нажмите «Случайный пример».',
      },
      {
        title: 'Формулы',
        formulas: [
          {
            label: '1. Нормаль плоскости α',
            target: ['normal', 'basePoint'],
            color: orange,
            tex: '\\small \\vec n\\perp\\alpha,\\quad |\\vec n|=1',
            badge: '|n| = 1',
            note: 'n ≈ ' + coord(c.n) + '.',
          },
          {
            label: '2. Вектор от P₀ к P',
            target: ['basePoint', 'direction'],
            color: '#ff6347',
            tex: '\\small \\vec a=P-P_0',
            badge: 'a = ' + coord(c.a),
            note: 'a = ' + coord(c.p) + ' − ' + coord(c.base) + ' = ' + coord(c.a) + '.',
          },
          {
            label: '3. Проекция на плоскость',
            target: ['pointP', 'footPoint', 'distance'],
            color: '#c4a2ff',
            tex: '\\small s=\\vec n\\cdot\\vec a,\\quad H=P-s\\vec n',
            badge: 's ≈ ' + num(c.s),
            note: 's ≈ ' + num(c.s) + ', H ≈ ' + coord(c.h) + '.',
          },
          {
            label: '4. Расстояние до плоскости',
            target: ['distance', 'footPoint', 'pointP'],
            color: yellow,
            tex: '\\small d=|s|=PH',
            badge: 'PH ≈ ' + num(c.d),
            note: 'd ≈ |' + num(c.s) + '| ≈ ' + num(c.d) + '.',
          },
          {
            label: '5. Проверка принадлежности',
            target: ['pointP', 'basePoint'],
            color: c.color,
            tex: '\\small d\\le\\varepsilon,\\quad \\varepsilon=0{,}08',
            badge: c.comparison,
            note: c.comparison + '. ' + c.result + ' Сравниваем до округления.',
          },
        ],
      },
    ];
  }
  function describe(v) {
    const c = calculate(v);
    return [
      {
        t: 'Плоскость α',
        d: 'Плоскость α проходит через точку P₀' + coord(c.base) + '. На рисунке показана её часть.',
        target: ['squarePlane', 'basePoint'],
        color: green,
      },
      {
        t: 'Точка P',
        d: 'Дана точка P' + coord(c.p) + '. Найдём её расстояние до α.',
        target: 'pointP',
        color: yellow,
      },
      {
        t: 'Нормаль',
        d: 'Строим перпендикулярный плоскости единичный вектор. Стрелка увеличена для наглядности.',
        fx: 0,
        tex: '\\vec n\\approx ' + coord(c.n),
      },
      {
        t: 'Вектор P₀P',
        d:
          'Вычитаем координаты P₀ из координат P.' +
          (c.a.length() === 0 ? ' Точки совпадают, поэтому вектор нулевой.' : ''),
        fx: 1,
        tex: '\\vec a=' + coord(c.a),
      },
      {
        t: 'Проекция H',
        d: 'Скалярное произведение даёт смещение вдоль нормали. Проекция H ≈ ' + coord(c.h) + '.',
        fx: 2,
        tex: 's=\\vec n\\cdot\\vec a\\approx ' + num(c.s),
      },
      {
        t: 'Длина PH',
        d: c.d === 0 ? 'Точки P и H совпадают.' : 'Берём модуль смещения вдоль нормали.',
        fx: 3,
        tex: 'PH=|s|\\approx ' + num(c.d),
        badge: 'PH ≈ ' + num(c.d),
        anchor: 'pointP',
      },
      {
        t: 'Результат',
        d: c.result,
        fx: 4,
        badge: c.comparison,
        anchor: 'pointP',
      },
    ];
  }

  const definition = {
    id: 'isPointBelongsPlane',
    name: 'Принадлежность точки к плоскости',
    mode: '3d',
    icon: '◪',
    params: coordinateParams,
    randomId: randomParam.id,
    camera: { alpha: -1.1, beta: 1.05, radius: 21, target: [0, 0, 0] },
    legend: [
      [blue, 'P₀'],
      [yellow, 'P'],
      ['#55dacf', 'H'],
      ['#fff', 'Центры'],
      [green, 'Плоскость α'],
      [orange, 'Нормаль n'],
      ['#ff6347', 'P₀P'],
      ['#c4a2ff', 'PH'],
    ],
  };
  function randomExample(v, c) {
    // Смещение по направлению в плоскости либо вдоль нормали.
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const tiltX = pick([-35, -25, 20, 30, 45]),
      tiltZ = pick([-30, -15, 0, 20, 35]);
    const { normal, uAxis, vAxis } = getPlaneTransform(tiltX, tiltZ);
    const b = new BABYLON.Vector3(pick([-1, 0, 1]), pick([-1, 0, 1]), pick([-1, 0, 1]));
    const p = b
      .add(uAxis.scale(pick([-3, -2, 2, 3])))
      .add(vAxis.scale(pick([-2, -1, 1, 2])))
      .add(normal.scale(c.hit ? pick([-3, -2, 2, 3]) : 0));
    return {
      px: +p.x.toFixed(2),
      py: +p.y.toFixed(2),
      pz: +p.z.toFixed(2),
      plx: b.x,
      ply: b.y,
      plz: b.z,
      tiltX,
      tiltZ,
    };
  }
  // Сцена автономна. Для показа шагов используется интерфейс steps(v) и run() группы ЮСММ.
  let stage = -1;
  function steps(v) {
    return describe(v).map((s, i) => ({
      ...s,
      run() {
        stage = i;
      },
    }));
  }

  function build({ B, scene, root, mat, cam }) {
    stage = -1;
    const V = B.Vector3,
      M = B.MeshBuilder,
      rgb = (c) => B.Color3.FromHexString(c);
    const panel = document.getElementById('pbody');
    const canvas = scene.getEngine().getRenderingCanvas();
    const holder = canvas.parentElement;
    const before = holder.style.position;
    if (getComputedStyle(holder).position === 'static') holder.style.position = 'relative';
    const meshes = [];
    function add(m, material, group = 0) {
      m.parent = root;
      m.material = material;
      m.renderingGroupId = group;
      if (group) m.isPickable = false;
      meshes.push(m);
      return m;
    }
    const colors = {
      blue: '#5aa9ff',
      cyan: '#55dacf',
      gold: '#ffcc33',
      red: '#ff6347',
      green: '#4ade80',
      orange: '#ff9f43',
    };
    const scale = () =>
      cam.mode === B.Camera.ORTHOGRAPHIC_CAMERA
        ? Math.max(0.8, (cam.orthoTop - cam.orthoBottom) / 12)
        : Math.max(0.85, cam.radius / 16);
    function marker(name, color, size = 0.42) {
      const ball = add(M.CreateSphere(name, { diameter: size, segments: 24 }, scene), mat(color, 0.29));
      const dot = add(
        M.CreateSphere('center' + name, { diameter: 0.1, segments: 12 }, scene),
        mat('#ffffff', 1, true),
        2,
      );
      return (p, active = false, visible = true, result = null) => {
        ball.setEnabled(visible);
        dot.setEnabled(visible);
        if (!visible) return;
        ball.position.copyFrom(p);
        dot.position.copyFrom(p);
        dot.scaling.setAll(scale() * (active ? 1.7 : 1.2));
        dot.material.emissiveColor = rgb(result || (active ? '#ffeb64' : '#ffffff'));
      };
    }
    // Стержни растут от начальной точки за 0,5 с. Вырожденные отрезки скрываем.
    function segment(name, color, arrow = false) {
      const rod = add(
        M.CreateCylinder(name, { height: 1, diameter: 0.045, tessellation: 16 }, scene),
        mat(color, 1, true),
        1,
      );
      const tip =
        arrow &&
        add(
          M.CreateCylinder(
            name + 'Tip',
            { height: 1, diameterTop: 0, diameterBottom: 0.21, tessellation: 16 },
            scene,
          ),
          mat(color, 1, true),
          1,
        );
      return (a, b, show, portion = 1) => {
        const delta = b.subtract(a),
          length = delta.length() * portion;
        const visible = !!show && length > 1e-6;
        rod.setEnabled(visible);
        if (tip) tip.setEnabled(visible);
        if (!visible) return;
        const dir = delta.normalize(),
          head = tip ? Math.min(0.32 * scale(), length * 0.3) : 0;
        const axis = V.Cross(V.Up(), dir);
        const rot = B.Quaternion.RotationAxis(
          axis.length() < 1e-10 ? V.Right() : axis.normalize(),
          Math.acos(Math.max(-1, Math.min(1, dir.y))),
        );
        const size = scale() * 1.65;
        rod.scaling.set(size, length - head, size);
        rod.rotationQuaternion = rot;
        rod.position.copyFrom(a.add(dir.scale((length - head) / 2)));
        if (tip) {
          tip.scaling.set(scale(), head, scale());
          tip.rotationQuaternion = rot;
          tip.position.copyFrom(a.add(dir.scale(length - head / 2)));
        }
      };
    }
    const style = document.createElement('style');
    style.textContent = `
        .side:has(#pbody){max-height:none;position:relative;top:0}
        #pbody{overflow:visible;gap:10px;font-size:13px;line-height:1.4;padding:12px}
        #pbody .fx{padding:8px;margin-bottom:6px;overflow-wrap:anywhere}
        #pbody .fx .lab,#pbody .fx small{font-size:13px;color:var(--tx)}
        #pbody .tex,.anim-card .t,.tut .t-fm{overflow:visible;min-width:0}
        .anim-card .t{font-size:13px;padding:3px 0}.anim-card{min-width:245px}
        .tut .t-body,.tut .t-fm{min-width:0;grid-template-columns:minmax(0,1fr)}
        .tut .t-txt{font-size:15px}
        .tut .t-fm{font-size:clamp(12px,1.3vw,17px)}
        .anim-card .katex-display,#pbody .katex-display{margin:.45em 0}
      `;
    document.head.append(style);
    const labels = new Map();
    let items = [];
    function tag(id, p, text, color, dx, dy, big = false) {
      items.push({ id, p, text, color, dx, dy, big });
    }
    const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
    // Координаты центра проецируются в текущем кадре. Сглаживается только относительный отступ.
    let lastFrame = performance.now();
    function captions() {
      const now = performance.now();
      const dt = Math.min(60, now - lastFrame);
      lastFrame = now;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const vp = cam.viewport.toGlobal(w, h),
        matrix = scene.getTransformMatrix();
      const project = (p) => V.Project(p, B.Matrix.IdentityReadOnly, matrix, vp);
      const within = (p) => p.z >= 0 && p.z <= 1 && p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h;
      const all = items.slice();
      if (document.getElementById('chkAxes')?.checked) {
        const origin = V.Zero();
        all.push({ id: 'origin', p: origin, text: 'O', color: '#c0c9d5', dx: -22, dy: 25 });
        const count = cam.mode === B.Camera.ORTHOGRAPHIC_CAMERA ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const k = 'xyz'[i],
            p = V.Zero();
          p[k] = 5;
          if (!within(project(p)) && within(project(origin))) {
            let lo = 0,
              hi = 5;
            for (let j = 0; j < 10; j++) {
              p[k] = (lo + hi) / 2;
              if (within(project(p))) lo = p[k];
              else hi = p[k];
            }
            p[k] = lo * 0.94;
          }
          all.push({
            id: 'axis' + i,
            p,
            text: 'XYZ'[i],
            color: ['#ff8383', '#79ed8b', '#8abaff'][i],
            dx: i === 2 ? -21 : 20,
            dy: i === 1 ? 18 : -20,
          });
        }
      }
      // Сначала размещаем обозначения, затем подбираем место для длинного значения.
      all.sort((a, b) => Number(!!a.big) - Number(!!b.big));
      const placed = all.map((a) => ({ ...a, q: project(a.p) })).filter((a) => within(a.q));
      const used = placed.filter((a) => !a.big).map(({ q }) => [q.x - 10, q.y - 10, q.x + 10, q.y + 10]);
      for (const [id, state] of labels) if (!placed.some((a) => a.id === id)) state.el.hidden = true;
      for (const { id, text, color, dx, dy, big, q } of placed) {
        let state = labels.get(id);
        if (!state) {
          const el = document.createElement('span');
          el.style.cssText =
            'position:absolute;pointer-events:none;z-index:9;background:#101521;white-space:nowrap;line-height:1.25;border-radius:6px;box-shadow:0 1px 5px #0008;font:bold ' +
            (big ? 19 : 17) +
            'px Arial;padding:' +
            (big ? '6px 11px' : '2px 6px') +
            ';left:0;top:0';
          holder.append(el);
          state = { el, u: dx, v: dy };
          labels.set(id, state);
        }
        const { el } = state;
        if (el.hidden) {
          el.hidden = false;
          state.seen = false;
        }
        if (el.textContent !== text || state.width !== w) {
          if (big) state.seen = false;
          el.textContent = text;
          el.style.fontSize = (big ? (w < 430 ? 15 : 19) : w < 430 ? 14 : 17) + 'px';
          el.style.maxWidth = Math.max(1, w - 8) + 'px';
          if (el.scrollWidth > el.clientWidth)
            el.style.fontSize =
              Math.max(10, Math.floor((parseFloat(el.style.fontSize) * el.clientWidth) / el.scrollWidth)) +
              'px';
          state.a = el.offsetWidth;
          state.b = el.offsetHeight;
          state.width = w;
        }
        if (state.color !== color) {
          el.style.color = color;
          state.color = color;
        }
        const { a, b } = state;
        let best = Infinity,
          tx = dx,
          ty = dy;
        for (const extra of [0, 12, -12, 24, -24, 36, -36, 48, -48]) {
          for (const lift of [0, 12, 24, 36, 48, 60]) {
            const u = dx + extra,
              v = dy + (dy < 0 ? -lift : lift);
            const x = clamp(q.x + u - a / 2, 4, w - a - 4),
              y = clamp(q.y + v - b / 2, 4, h - b - 4);
            let score = extra ** 2 + lift ** 2 + 0.65 * ((u - state.u) ** 2 + (v - state.v) ** 2);
            for (const [l, t, r, d] of used) {
              const ox = Math.max(0, Math.min(x + a, r + 4) - Math.max(x, l - 4));
              const oy = Math.max(0, Math.min(y + b, d + 4) - Math.max(y, t - 4));
              score += 18 * ox * oy;
            }
            if (score < best) {
              best = score;
              tx = u;
              ty = v;
            }
          }
        }
        const k = state.seen
          ? Math.min(1 - Math.exp(-dt / 62), (0.24 * dt) / Math.max(1, Math.hypot(tx - state.u, ty - state.v)))
          : 1;
        state.seen = true;
        state.u += k * (tx - state.u);
        state.v += k * (ty - state.v);
        const x = clamp(q.x + state.u - a / 2, 4, w - a - 4),
          y = clamp(q.y + state.v - b / 2, 4, h - b - 4);
        el.style.transform =
          'translate3d(' +
          (canvas.offsetLeft + canvas.clientLeft + x) +
          'px,' +
          (canvas.offsetTop + canvas.clientTop + y) +
          'px,0)';
        used.push([x, y, x + a, y + b]);
      }
    }
    const observer = scene.onAfterRenderObservable.add(captions);
    let c,
      values,
      lesson,
      formulas,
      previous = '',
      start = 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn primary';
    button.textContent = 'Случайный пример';
    button.id = definition.randomId;
    document.getElementById('sliders').append(button);
    button.onclick = () => {
      document.querySelector('.tut [data-a=stop]')?.click();
      panel.querySelector('.fx.on')?.click();
      const play = document.getElementById('play');
      if (play?.textContent.trim() === 'Пауза') play.click();
      const example = randomExample(values, c);
      for (const [key, value] of Object.entries(example)) {
        const el = document.querySelector('input[data-id="' + key + '"]');
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (definition.mode === '3d') {
        cam.setTarget(new V(...definition.camera.target));
        cam.radius = definition.camera.radius;
      }
    };
    const plane = add(M.CreatePlane('squarePlane', { size: 1 }, scene), mat(green, 0.3));
    const P = marker('pointP', yellow, 0.54),
      base = marker('basePoint', blue),
      H = marker('footPoint', colors.cyan);
    const normal = segment('normal', orange, true),
      a = segment('direction', colors.red, true),
      ph = segment('distance', '#c4a2ff');
    let nEnd, corner;
    function position() {
      const { uAxis: u, vAxis: w } = getPlaneTransform(values.tiltX, values.tiltZ);
      const du = V.Dot(c.a, u),
        dw = V.Dot(c.a, w);
      const width = Math.max(12, Math.abs(du) + 3),
        height = Math.max(12, Math.abs(dw) + 3);
      plane.scaling.set(width, height, 1);
      plane.position.copyFrom(c.base.add(u.scale(du / 2)).add(w.scale(dw / 2)));
      plane.rotationQuaternion = B.Quaternion.FromRotationMatrix(c.rotMatrix);
      nEnd = c.base.add(c.n.scale(3));
      corner = plane.position.add(u.scale(-width * 0.36)).add(w.scale(height * 0.36));
    }
    function anchor(fx) {
      return fx === 0 ? c.base : fx === 1 ? V.Center(c.base, c.p) : V.Center(c.p, c.h);
    }
    function present(fx, k, i) {
      const verdict = fx === 4;
      base(c.base, i === 0 || fx === 1);
      P(c.p, i === 1 || fx >= 1, i !== 0, verdict ? c.color : null);
      H(c.h, fx === 2 || fx === 3, fx >= 2);
      normal(c.base, nEnd, fx === 0 || fx === 2, fx === 0 ? k : 1);
      a(c.base, c.p, fx === 1 || fx === 2, fx === 1 ? k : 1);
      ph(c.p, c.h, fx >= 2, fx === 2 || fx === 3 ? k : 1);
      tag('plane', corner, 'α', green, -15, -18);
      tag('base', c.base, 'P₀', '#76bcff', -26, 22);
      if (i !== 0) tag('point', c.p, 'P', verdict ? c.color : '#ffda56', 24, -26);
      if (fx === 0 || fx === 2) tag('normal', nEnd, 'n', orange, 18, -20);
      if (fx >= 2) tag('foot', c.h, 'H', '#69f5e5', 26, 24);
    }

    function draw() {
      if (!c) return;
      const tutorial = panel.classList.contains('tut-on') && stage >= 0;
      const index = Number(panel.querySelector('.fx.on')?.dataset.i ?? -1);
      const item = tutorial ? lesson[stage] : null;
      const fx = item ? (item.fx ?? -1) : index;
      const key = tutorial ? 'step' + stage : 'fx' + fx;
      if (key !== previous) {
        start = performance.now();
        previous = key;
      }
      const progress = tutorial ? Math.min(1, (performance.now() - start) / 500) : 1;
      items = [];
      present(fx, progress, tutorial ? stage : -1, item);
      const text = item?.badge ?? (fx >= 0 ? formulas[fx]?.badge : null);
      if (text)
        tag('value', anchor(fx), text, item?.color || formulas[fx]?.color || colors.gold, 0, -80, true);
    }
    return {
      update(v) {
        values = { ...v };
        c = calculate(values);
        lesson = describe(values);
        formulas = info(values)[1].formulas;
        position();
        draw();
        return [c.hit === false ? 'warn' : 'ok', c.result];
      },
      tick: draw,
      run: (v) => calculate(v).result,
      reset() {
        stage = -1;
        previous = '';
      },
      dispose() {
        scene.onAfterRenderObservable.remove(observer);
        button.remove();
        style.remove();
        labels.forEach(({ el }) => el.remove());
        holder.style.position = before;
        meshes.forEach((m) => m.material.dispose());
      },
    };
  }
  MathSite.register({ ...definition, info, steps, build });
})();
