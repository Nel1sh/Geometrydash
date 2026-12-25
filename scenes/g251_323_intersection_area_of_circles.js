(() => {
  const num = (n) => String(+n.toFixed(3)).replace('.', ',');
  const blue = '#5aa9ff',
    orange = '#ff9f43',
    gold = '#ffcc33',
    green = '#4ade80';
  const areaText = c => c.area === 0 ? 'S = 0 м²' : 'S ≈ ' + num(c.area) + ' м²';
  function calculate(v) {
    const c = geometry(v);
    return { ...c, result: c.kind + '. ' + areaText(c) + '.' };
  }
  function geometry({ r1, r2, d }) {
    const sum = r1 + r2,
      diff = Math.abs(r1 - r2);
    if (d >= sum)
      return {
        area: 0,
        kind: d === sum ? 'Внешнее касание' : 'Круги не пересекаются',
        condition: d === sum ? 'd=r_1+r_2' : 'd>r_1+r_2',
        target: ['c1', 'c2'],
        tex: 'S=0',
      };
    if (d <= diff)
      return {
        area: Math.PI * Math.min(r1, r2) ** 2,
        kind:
          d === 0 && r1 === r2
            ? 'Круги совпадают'
            : d === diff
              ? 'Внутреннее касание'
              : 'Один круг внутри другого',
        condition: 'd\\le|r_1-r_2|',
        target: r1 <= r2 ? 'c1' : 'c2',
        tex: 'S=\\pi\\min(r_1,r_2)^2',
      };
    const clip = (x) => Math.max(-1, Math.min(1, x));
    const a = Math.acos(clip((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)));
    const b = Math.acos(clip((d * d + r2 * r2 - r1 * r1) / (2 * d * r2)));
    const rad = Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
    const area = r1 * r1 * a + r2 * r2 * b - 0.5 * rad;
    return {
      a,
      b,
      area,
      kind: 'Частичное пересечение',
      condition: '|r_1-r_2|<d<r_1+r_2',
      target: 'lens',
      tex: 'S=S_1+S_2',
      s1: r1 * r1 * (a - 0.5 * Math.sin(2 * a)),
      s2: r2 * r2 * (b - 0.5 * Math.sin(2 * b)),
    };
  }
  function info(v) {
    const { r1, r2, d } = v,
      c = calculate(v);
    const formulas = [
      {
        label: '1. Радиусы кругов',
        target: ['c1', 'c2'],
        color: blue,
        tex: 'r_1,\\quad r_2',
        badge: 'r₁ = ' + num(r1) + ' м, r₂ = ' + num(r2) + ' м',
        note: 'r₁ = ' + num(r1) + ' м, r₂ = ' + num(r2) + ' м.',
      },
      {
        label: '2. Расстояние между центрами',
        target: ['O1', 'O2', 'dist'],
        color: gold,
        tex: 'd=O_1O_2',
        badge: 'd = ' + num(d) + ' м',
        note: 'd = ' + num(d) + ' м.',
      },
      {
        label: '3. Взаимное положение',
        target: ['c1', 'c2'],
        color: orange,
        tex: c.condition,
        badge: c.kind,
        note:
          '|r₁ − r₂| = ' + num(Math.abs(r1 - r2)) + ' м, r₁ + r₂ = ' + num(r1 + r2) + ' м. ' + c.kind + '.',
      },
    ];
    if (c.target === 'lens')
      formulas.push(
        {
          label: '4. Половины центральных углов',
          target: ['arm1', 'arm2', 'O1', 'O2'],
          color: blue,
          tex: '\\small \\cos\\theta_i=\\frac{d^2+r_i^2-r_j^2}{2dr_i}',
          badge: 'θ₁ ≈ ' + num(c.a) + ', θ₂ ≈ ' + num(c.b),
          note: 'θ₁ ≈ ' + num(c.a) + ' рад, θ₂ ≈ ' + num(c.b) + ' рад.',
        },
        {
          label: '5. Площади сегментов',
          target: ['lens', 'KL'],
          color: '#55dacf',
          tex: '\\small S_i=r_i^2(\\theta_i-\\tfrac12\\sin 2\\theta_i)',
          badge: 'S₁ ≈ ' + num(c.s1) + ', S₂ ≈ ' + num(c.s2),
          note: 'S₁ ≈ ' + num(c.s1) + ' м², S₂ ≈ ' + num(c.s2) + ' м².',
        },
      );
    formulas.push({
      label: formulas.length + 1 + '. Площадь пересечения',
      target: c.target,
      color: green,
      tex: c.tex,
      badge: areaText(c),
      note: areaText(c) + '.',
    });
    return [
      {
        title: 'О задаче',
        html: 'Даны два круга с центрами O₁ и O₂. Найдём площадь их общей части по радиусам и расстоянию между центрами.',
      },
      { title: 'Формулы', formulas },
    ];
  }
  function describe(v) {
    const c = calculate(v),
      { r1, r2, d } = v;
    const list = [
      {
        t: 'Центры кругов',
        d: 'Даны центры O₁(' + num(-d / 2) + '; 0) и O₂(' + num(d / 2) + '; 0).',
        target: ['O1', 'O2'],
        color: blue,
      },
      {
        t: 'Радиусы',
        d: 'Проведём радиус каждого круга.',
        fx: 0,
        tex: 'r_1=' + num(r1) + ',\\quad r_2=' + num(r2),
      },
      {
        t: 'Отрезок O₁O₂',
        d: 'Соединим центры. Расстояние между ними равно ' + num(d) + ' м.',
        fx: 1,
        tex: 'd=' + num(d),
      },
      {
        t: 'Взаимное положение',
        d: c.kind + '. Сравниваем расстояние с суммой радиусов и модулем их разности.',
        fx: 2,
        tex: c.condition,
      },
    ];
    if (c.target === 'lens')
      list.push(
        {
          t: 'Центральные углы',
          d: 'Соединим центры с точкой пересечения окружностей. По теореме косинусов найдём половины углов в радианах.',
          fx: 3,
          tex: '\\theta_1\\approx ' + num(c.a) + ',\\quad\\theta_2\\approx ' + num(c.b),
        },
        {
          t: 'Сегменты',
          d: 'Общая хорда делит область пересечения на два сегмента.',
          fx: 4,
          tex: 'S_1\\approx ' + num(c.s1) + ',\\quad S_2\\approx ' + num(c.s2),
        },
      );
    list.push({
      t: 'Результат',
      d: c.kind + (c.area === 0 ? '. Площадь общей части равна нулю.' : '. Площадь общей части ≈ ' + num(c.area) + ' м².'),
      fx: list.length - 1,
      badge: areaText(c),
    });
    return list;
  }

  const definition = {
    id: 'g251_323_intersection_area_of_circles',
    name: 'Площадь пересечения двух кругов',
    mode: '2d',
    icon: '◯',
    author: 'USMM',
    legend: [
      [blue, 'Круг O₁'],
      [orange, 'Круг O₂'],
      ['#ffffff', 'Центры'],
      ['#4ade80', 'Область пересечения'],
    ],

    params: [
      { id: 'r1', label: 'Радиус круга 1', min: 0.5, max: 15, step: 0.5, value: 4, unit: 'м' },
      { id: 'r2', label: 'Радиус круга 2', min: 0.5, max: 15, step: 0.5, value: 3, unit: 'м' },
      { id: 'd', label: 'Расстояние между центрами', min: 0, max: 30, step: 0.5, value: 5, unit: 'м' },
    ],

    randomId: 'randomCircleExample',
  };
  function randomExample(v) {
    const r1 = 2 + Math.floor(Math.random() * 3),
      r2 = 1 + Math.floor(Math.random() * 3);
    const current = calculate(v);
    const d =
      current.target === 'lens'
        ? r1 + r2
        : v.d === v.r1 + v.r2
          ? Math.abs(r1 - r2)
          : v.d <= Math.abs(v.r1 - v.r2)
            ? r1 + r2 + 1
            : Math.max(r1, r2);
    return { r1, r2, d };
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
    const c1 = add(M.CreateDisc('c1', { radius: 1, tessellation: 96 }, scene), mat(blue, 0.25, true));
    const c2 = add(M.CreateDisc('c2', { radius: 1, tessellation: 96 }, scene), mat(orange, 0.25, true));
    const lens = add(new B.Mesh('lens', scene), mat(green, 0.75, true));
    lens.alwaysSelectAsActiveMesh = true;
    function rebuildLens(r1, r2, d) {
      const a = (d * d + r1 * r1 - r2 * r2) / (2 * d);
      const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
      const ax = -d / 2 + a;
      const ang2A = Math.atan2(h, ax - d / 2);
      let ang2B = Math.atan2(-h, ax - d / 2);
      if (ang2B < ang2A) ang2B += 2 * Math.PI;

      const ang1B = Math.atan2(-h, a);
      let ang1A = Math.atan2(h, a);
      if (ang1A < ang1B) ang1A += 2 * Math.PI;

      const N = 48,
        pts = [];

      for (let i = 0; i <= N; i++) {
        const t = ang2A + ((ang2B - ang2A) * i) / N;
        pts.push([d / 2 + r2 * Math.cos(t), r2 * Math.sin(t)]);
      }

      for (let i = 1; i <= N; i++) {
        const t = ang1B + ((ang1A - ang1B) * i) / N;
        pts.push([-d / 2 + r1 * Math.cos(t), r1 * Math.sin(t)]);
      }

      const Np = pts.length;
      const positions = [ax, 0, 0],
        normals = [0, 0, 1];
      for (const p of pts) {
        positions.push(p[0], p[1], 0);
        normals.push(0, 0, 1);
      }

      const indices = [];
      for (let i = 0; i < Np; i++) indices.push(0, i + 1, ((i + 1) % Np) + 1);

      const vd = new B.VertexData();
      vd.positions = positions;
      vd.indices = indices;
      vd.normals = normals;
      vd.applyToMesh(lens, true);
    }

    const O1 = marker('O1', blue, 0.32),
      O2 = marker('O2', orange, 0.32);
    const R1 = segment('r1', blue),
      R2 = segment('r2', orange),
      D = segment('dist', gold);
    const ray1 = segment('arm1', blue),
      ray2 = segment('arm2', orange),
      chord = segment('KL', colors.cyan);
    let a, b, u, w, top, bottom;
    function position() {
      const { r1, r2, d } = values;
      a = new V(-d / 2, 0, 0);
      b = new V(d / 2, 0, 0);
      c1.position.copyFrom(a);
      c2.position.copyFrom(b);
      c1.scaling.set(r1, r1, 1);
      c2.scaling.set(r2, r2, 1);
      u = a.add(new V(0, r1, 0));
      w = b.subtract(new V(0, r2, 0));
      if (c.target === 'lens') {
        rebuildLens(r1, r2, d);
        top = a.add(new V(r1 * Math.cos(c.a), r1 * Math.sin(c.a), 0));
        bottom = new V(top.x, -top.y, 0);
      } else top = bottom = a;
    }
    function anchor(fx) {
      return fx === 3 && c.target === 'lens' ? top : V.Center(a, b);
    }
    function present(fx, k, i) {
      const partial = c.target === 'lens',
        final = fx === formulas.length - 1;
      c1.setEnabled(i !== 0);
      c2.setEnabled(i !== 0);
      O1(a, i === 0 || fx === 1);
      O2(b, i === 0 || fx === 1);
      c1.material.alpha = final && c.target === 'c1' ? 0.72 : 0.25;
      c2.material.alpha = final && c.target === 'c2' ? 0.72 : 0.25;
      lens.setEnabled(partial && (i < 0 || fx >= 2));
      lens.material.alpha = fx >= 4 ? 0.78 : 0.5;
      R1(a, u, fx === 0, k);
      R2(b, w, fx === 0, k);
      D(a, b, fx === 1 || fx === 2 || (partial && fx === 3), fx === 1 ? k : 1);
      ray1(a, top, partial && fx === 3, k);
      ray2(b, top, partial && fx === 3, k);
      chord(top, bottom, partial && fx === 4, k);
      tag('a', a, 'O₁', '#76bcff', -26, -22);
      tag('b', b, 'O₂', '#ffb865', 26, -22);
      if (fx === 0) {
        tag('r1', V.Center(a, u), 'r₁', blue, -22, -8);
        tag('r2', V.Center(b, w), 'r₂', orange, 22, 8);
      }
      if (partial && (fx === 3 || fx === 4)) tag('top', top, 'K', colors.cyan, 18, -18);
      if (partial && fx === 4) tag('bottom', bottom, 'L', colors.cyan, 18, 18);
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
