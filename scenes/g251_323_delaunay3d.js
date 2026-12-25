(() => {
  const example = [
    { x: -2.6, y: 0, z: -1.6 }, { x: 2.4, y: 0, z: -1.8 },
    { x: .3, y: 0, z: 2.6 }, { x: -.4, y: 4.5, z: 0 },
    { x: .2, y: 1.4, z: -.3 }
  ];
  const pointColor = '#ff9f43';
  const edgeColor = '#5aa9ff';
  const stepColor = '#ffd54a';

  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  });
  const norm2 = v => dot(v, v);
  const tolerance = (a, b) => 128 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));

  function startFace(points) {
    const a = points[0];
    let b;
    let length2 = Infinity;
    for (const p of points) {
      const d = norm2(sub(p, a));
      if (d > 0 && d < length2) {
        b = p;
        length2 = d;
      }
    }
    if (!b) return null;
    const u = sub(b, a);
    let c;
    let minOffset = Infinity;
    let priority = -Infinity;
    for (const p of points) {
      if (p === a || p === b) continue;
      const v = sub(p, a);
      const h = Math.sqrt(norm2(cross(u, v)) / length2);
      if (!h) continue;
      const t = dot(u, v) / length2;
      const offset = (norm2(v) - dot(u, v)) / (2 * h);
      const eps = tolerance(offset, minOffset);
      if (!c || offset < minOffset - eps ||
          (Math.abs(offset - minOffset) <= eps && (t - 1) / h > priority)) {
        c = p;
        minOffset = offset;
        priority = (t - 1) / h;
      }
    }
    return c ? [a, b, c] : null;
  }

  function preferOnSphere(a, b, c, best, p) {
    const u = sub(b, a), v = sub(c, a), w = sub(best, a), q = sub(p, a);
    const volume = dot(cross(u, v), w);
    const x = dot(cross(q, v), w);
    const y = dot(cross(u, q), w);
    const z = dot(cross(u, v), q);
    const weights = [[a, volume - x - y - z], [b, x], [c, y], [best, z], [p, -volume]];
    weights.sort(([i], [j]) => i.id - j.id);
    return weights.find(([, value]) => Math.abs(value) > volume * 1e-12)[1] < 0;
  }

  function mate([a, b, c], points) {
    const u = sub(b, a), v = sub(c, a);
    const n = cross(u, v);
    const uu = norm2(u), vv = norm2(v), uv = dot(u, v);
    const alpha = vv * (uu - uv) / (2 * norm2(n));
    const beta = uu * (vv - uv) / (2 * norm2(n));
    const center = {
      x: alpha * u.x + beta * v.x,
      y: alpha * u.y + beta * v.y,
      z: alpha * u.z + beta * v.z
    };
    let best = null;
    let minOffset = Infinity;
    for (const p of points) {
      if (p === a || p === b || p === c) continue;
      const q = sub(p, a);
      const side = dot(n, q);
      if (side <= 1e-12 * Math.sqrt(norm2(n) * norm2(q))) continue;
      const offset = (norm2(q) - 2 * dot(center, q)) / (2 * side);
      const eps = tolerance(offset, minOffset);
      if (!best || offset < minOffset - eps ||
          (Math.abs(offset - minOffset) <= eps && preferOnSphere(a, b, c, best, p))) {
        best = p;
        minOffset = offset;
      }
    }
    return best;
  }

  function triangulate(points) {
    if (points.length < 4) return [];
    const start = startFace(points);
    if (!start) return [];
    const [a, b, c] = start;
    const frontier = new Map();
    const cells = [];
    const seen = new Set();

    function addFace(i, j, k) {
      const key = [i.id, j.id, k.id].sort((x, y) => x - y).join(',');
      if (seen.has(key)) {
        frontier.delete(key);
        return;
      }
      seen.add(key);
      frontier.set(key, [i, j, k]);
    }

    function extend(face) {
      const d = mate(face, points);
      if (!d) return;
      const [i, j, k] = face;
      cells.push([i, j, k, d]);
      addFace(i, j, d);
      addFace(j, k, d);
      addFace(k, i, d);
    }

    extend(start);
    extend([a, c, b]);
    for (const [key, face] of frontier) {
      frontier.delete(key);
      extend(face);
    }
    return cells;
  }

  MathSite.register({
    id: 'g251_323_delaunay3d',
    name: 'Триангуляция Делоне в 3D',
    mode: '3d',
    icon: '△',
    camera: { alpha: -1.15, beta: 1.12, radius: 11, target: [0, 2, 0] },
    legend: [[pointColor, 'Исходные точки'], [edgeColor, 'Рёбра'], [stepColor, 'Текущий тетраэдр']],
    params: [],
    info: [{
      title: 'Условие Делоне',
      html: '<p>Через четыре вершины тетраэдра проходит сфера. Внутри неё не должно быть других исходных точек. Точки на сфере допустимы.</p>' +
        '<p>На каждом шаге к треугольной грани подбирается четвёртая вершина. Жёлтым выделен новый тетраэдр.</p>' +
        '<p><b>Нажмите «Воспроизвести»</b> — построение пройдёт по шагам: точки, начальная грань, затем тетраэдры по одному с их описанными сферами.</p>',
      formulas: [{
        label: 'Условие пустой сферы',
        tex: String.raw`\lVert P-O\rVert \ge R`,
        note: '$O$ и $R$ — центр и радиус описанной сферы, $P$ — любая исходная точка.',
        target: 'triangulation3d', color: '#92d8ff'
      }, {
        label: 'Выбор четвёртой вершины для грани abc',
        tex: String.raw`h(P)=\frac{\lVert q\rVert^2-2\,\vec c\cdot q}{2\,(\vec n\cdot q)}\ \to\ \min`,
        note: '$q=P-a$; $\\vec n$ — нормаль грани, $\\vec c$ — центр описанной окружности грани (от точки $a$). Среди точек с $\\vec n\\cdot q>0$ (по одну сторону грани) берём ту, у которой центр сферы смещается меньше всего, — такая сфера пуста.',
        target: 'currentCell', color: '#ffd54a'
      }]
    }, {
      title: 'Управление',
      html: '<p>Укажите высоту Y и щёлкните по полю, чтобы добавить точку на этой высоте. Для объёма нужны хотя бы четыре точки, которые не лежат в одной плоскости.</p>' +
        '<p>Перетаскивание вращает камеру. Колесо меняет масштаб. «Построить» показывает все тетраэдры сразу.</p>'
    }],
    build({ B, scene, root, cam, canvas, mat, refresh }) {
      const pointMaterial = mat(pointColor, 1, true);
      const points = [];
      const indexCounts = [];
      const pairs = [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]];
      const vector = p => new B.Vector3(p.x, p.y, p.z);
      let edges = null;
      let cells = null;
      let shown = 0;
      // описанная сфера текущего тетраэдра и начальная грань (для пошагового объяснения)
      const sphere = B.MeshBuilder.CreateSphere('circ3d', { diameter: 2, segments: 14 }, scene);
      sphere.parent = root; sphere.isPickable = false; sphere.setEnabled(false);
      const sphereMat = mat('#92d8ff', .14, true);
      sphereMat.wireframe = true;
      sphereMat.transparencyMode = B.Material.MATERIAL_ALPHABLEND;
      sphereMat.disableDepthWrite = true;
      sphere.material = sphereMat;
      const startTri = B.MeshBuilder.CreateLines('startFace', { points: Array.from({ length: 4 }, () => B.Vector3.Zero()), updatable: true }, scene);
      startTri.parent = root; startTri.color = B.Color3.FromHexString(stepColor); startTri.isPickable = false; startTri.setEnabled(false);

      const outline = B.MeshBuilder.CreateLineSystem('currentCell', {
        lines: pairs.map(() => [B.Vector3.Zero(), B.Vector3.Zero()]), updatable: true
      }, scene);
      outline.parent = root;
      outline.color = B.Color3.FromHexString(stepColor);
      outline.isPickable = false;
      outline.renderingGroupId = 1;

      const fill = new B.Mesh('cellFaces', scene);
      fill.parent = root;
      fill.material = mat(stepColor, .18, true);
      fill.isPickable = false;
      fill.setVerticesData(B.VertexBuffer.PositionKind, new Float32Array(12), true);
      fill.setIndices([0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3]);

      function resetSteps() {
        edges?.dispose();
        edges = null;
        outline.setEnabled(false);
        fill.setEnabled(false);
        indexCounts.length = 0;
        cells = null;
        shown = 0;
        sphere.setEnabled(false);
        startTri.setEnabled(false);
      }

      function addPoint({ x, y, z }) {
        const id = points.length;
        const marker = B.MeshBuilder.CreateSphere('point' + id, { diameter: .16, segments: 8 }, scene);
        marker.parent = root;
        marker.material = pointMaterial;
        marker.position.set(x, y, z);
        points.push({ x, y, z, id, marker });
      }

      function replacePoints(next) {
        resetSteps();
        for (const p of points) p.marker.dispose();
        points.length = 0;
        next.forEach(addPoint);
      }

      function randomPoints(total) {
        return Array.from({ length: total }, () => ({
          x: Math.random() * 5 - 2.5,
          y: Math.random() * 4.2 + .1,
          z: Math.random() * 5 - 2.5
        }));
      }

      function status() {
        if (!cells) return ['ok', `Точек: ${points.length}. Добавьте точки или нажмите «Построить».`];
        if (points.length < 4) return ['warn', 'Для построения нужны хотя бы четыре точки.'];
        if (!cells.length) return ['warn', 'Все точки лежат в одной плоскости. Измените высоту и добавьте точку.'];
        if (shown < cells.length) return ['ok', `Тетраэдр ${shown} из ${cells.length}. Жёлтым выделен новый тетраэдр, голубой сеткой — его описанная сфера.`];
        return ['ok', `Точек: ${points.length}. Тетраэдров: ${shown}.`];
      }

      function prepareSteps() {
        if (cells) return;
        cells = triangulate(points);
        const lines = new Map();
        for (const cell of cells) {
          for (const [i, j] of pairs) {
            const p = cell[i], q = cell[j];
            const key = p.id < q.id ? p.id + ':' + q.id : q.id + ':' + p.id;
            if (!lines.has(key)) lines.set(key, [vector(p), vector(q)]);
          }
          indexCounts.push(2 * lines.size);
        }
        if (lines.size) {
          edges = B.MeshBuilder.CreateLineSystem('triangulation3d', { lines: [...lines.values()] }, scene);
          edges.parent = root;
          edges.color = B.Color3.FromHexString(edgeColor);
        }
      }

      function drawCells(highlight) {
        if (edges) {
          edges.subMeshes[0].indexCount = indexCounts[shown - 1];
          fill.setEnabled(highlight);
          outline.setEnabled(highlight);
          if (highlight) {
            const cell = cells[shown - 1];
            const lines = pairs.map(([i, j]) => [vector(cell[i]), vector(cell[j])]);
            B.MeshBuilder.CreateLineSystem('currentCell', { lines, instance: outline }, scene);
            fill.updateVerticesData(B.VertexBuffer.PositionKind, cell.flatMap(p => [p.x, p.y, p.z]), true);
          }
        }
        refresh();
      }

      function buildCells() {
        prepareSteps();
        shown = cells.length;
        drawCells(false);
        return status()[1];
      }

      // сфера, описанная вокруг тетраэдра abcd
      function circumsphere([a, b, c, d]) {
        const u = sub(b, a), v = sub(c, a), w = sub(d, a);
        const vw = cross(v, w), wu = cross(w, u), uv = cross(u, v), den = 2 * dot(u, vw);
        const k = [norm2(u) / den, norm2(v) / den, norm2(w) / den];
        const o = { x: a.x + k[0] * vw.x + k[1] * wu.x + k[2] * uv.x, y: a.y + k[0] * vw.y + k[1] * wu.y + k[2] * uv.y, z: a.z + k[0] * vw.z + k[1] * wu.z + k[2] * uv.z };
        return { ...o, r: Math.sqrt(norm2(sub(o, a))) };
      }
      function showSphere(cell) {
        const o = circumsphere(cell);
        sphere.position.set(o.x, o.y, o.z); sphere.scaling.setAll(o.r); sphere.setEnabled(true);
        return o;
      }
      const f2 = x => (+x.toFixed(2)).toString().replace('.', ',').replace('-', '−');
      const pt = p => `(${f2(p.x)};\\,${f2(p.y)};\\,${f2(p.z)})`;

      // Пошаговое объяснение (кнопка «Воспроизвести»). fx — номер карточки формулы в панели справа.
      function steps() {
        if (points.length < 4) return [{ t: 'Мало точек', d: 'Для объёмной триангуляции нужны хотя бы четыре точки, не лежащие в одной плоскости. Щёлкните по полю (на выбранной высоте Y) или нажмите «Создать».', show: ['point*'] }];
        prepareSteps();
        if (!cells.length) return [{ t: 'Точки в одной плоскости', d: 'Все точки лежат в одной плоскости, объёма нет. Измените высоту Y и добавьте точку.', show: ['point*'] }];
        const N = cells.length, out = [], c0 = cells[0], o0 = circumsphere(c0), face = c0.slice(0, 3);
        out.push({ t: 'Что такое триангуляция Делоне в 3D', d: 'Облако точек нужно разбить на тетраэдры (треугольные пирамиды) без пересечений. Из всех разбиений триангуляция Делоне — та, в которой тетраэдры «самые правильные».', show: [] });
        out.push({ t: 'Исходные точки', d: `Дано ${points.length} точек в пространстве (оранжевые). Из них построим тетраэдры.`, show: ['point*'] });
        out.push({ t: 'Условие Делоне: пустая сфера', d: `Через четыре вершины тетраэдра проходит единственная сфера (голубая сетка). Тетраэдр входит в триангуляцию Делоне, только если внутри его описанной сферы нет других точек. Например, для первого тетраэдра: центр $O${pt(o0)}$, радиус $R = ${f2(o0.r)}$.`,
          tex: String.raw`\lVert P-O\rVert \ge R\ \ \text{для всех точек } P`, show: ['circ3d'], fx: 0, run: () => showSphere(c0), cam: { alpha: cam.alpha + .4 } });
        out.push({ t: 'Начальная грань', d: 'Строим тетраэдры по одному, наращивая границу из треугольных граней. Начинаем с грани $abc$: берём точку $a$, ближайшую к ней точку $b$ и третью $c$, для которой окружность через $a$, $b$, $c$ получается наименьшей.',
          show: ['startFace'], hide: ['circ3d'], run: () => {
            B.MeshBuilder.CreateLines('startFace', { points: [...face, face[0]].map(vector), instance: startTri }, scene);
            startTri.setEnabled(true); sphere.setEnabled(false); shown = 0; if (edges) { fill.setEnabled(false); outline.setEnabled(false); }
          } });
        cells.forEach((cell, i) => {
          const o = circumsphere(cell), inside = points.filter(p => Math.sqrt(norm2(sub(p, o))) < o.r - 1e-7).length;
          out.push({ t: `Тетраэдр ${i + 1} из ${N}`,
            d: (i === 0 ? 'К грани $abc$ ищем четвёртую вершину $d$ по одну сторону от неё: для каждой точки считаем $h(P)$ — смещение центра сферы — и берём минимум. ' : 'К грани на границе достраиваем тетраэдр: четвёртая вершина — точка с минимальным $h(P)$ (жёлтый тетраэдр). ') +
              `Описанная сфера: центр $O${pt(o)}$, $R = ${f2(o.r)}$. Внутри неё точек <b>${inside}</b> — условие Делоне выполнено.`,
            tex: String.raw`R=${f2(o.r)},\ \ \text{точек внутри: }${inside}`, show: ['triangulation3d', 'currentCell', 'cellFaces', 'circ3d'], hide: ['startFace'], fx: i === 0 ? 1 : 0,
            run: () => { startTri.setEnabled(false); shown = i + 1; drawCells(true); showSphere(cell); }, cam: i % 2 ? { alpha: cam.alpha + .35 } : undefined, dur: i === 0 ? 6500 : 3800 });
        });
        out.push({ t: 'Триангуляция готова', d: `Получено ${N} тетраэдров. Ни в одной описанной сфере нет чужих точек. Вращайте сцену мышью, чтобы рассмотреть результат.`,
          show: ['triangulation3d'], hide: ['currentCell', 'cellFaces', 'circ3d'], run: () => { sphere.setEnabled(false); shown = N; drawCells(false); } });
        return out;
      }

      const heightLabel = document.createElement('label');
      heightLabel.textContent = 'Высота Y ';
      const height = document.createElement('input');
      height.type = 'number';
      height.step = '0.1';
      height.defaultValue = '0';
      heightLabel.append(height);

      const tap = scene.onPointerObservable.add(({ event, pickInfo }) => {
        if (event.button !== 0 || pickInfo?.hit || !Number.isFinite(height.valueAsNumber)) return;
        const ray = scene.createPickingRay(scene.pointerX, scene.pointerY, B.Matrix.Identity(), cam);
        const y = height.valueAsNumber;
        const distance = ray.intersectsPlane(new B.Plane(0, 1, 0, -y));
        if (distance === null || distance <= 0 || distance > cam.maxZ) return;
        const p = ray.origin.add(ray.direction.scale(distance));
        if (points.some(q => norm2(sub(p, q)) < .000001)) return;
        resetSteps();
        addPoint({ x: p.x, y, z: p.z });
        refresh();
      }, B.PointerEventTypes.POINTERTAP | B.PointerEventTypes.POINTERDOUBLETAP);

      const play = document.getElementById('play');
      function button(label, action, primary = false) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = primary ? 'btn primary' : 'btn';
        el.textContent = label;
        el.onclick = action;
        play.before(el);
        return el;
      }
      const generator = document.createElement('form');
      generator.setAttribute('aria-label', 'Генерация случайных точек');
      generator.style.cssText = 'display:inline-flex;align-items:stretch;max-width:100%;border:1px solid var(--line);border-radius:7px;background:var(--deep)';
      const countLabel = document.createElement('label');
      countLabel.textContent = 'Случайные точки';
      countLabel.style.cssText = 'display:flex;align-items:center;gap:.5em;padding-left:.7em';
      const count = document.createElement('input');
      count.type = 'number';
      count.min = '4';
      count.step = '1';
      count.defaultValue = '12';
      count.required = true;
      count.style.cssText = 'width:4.5em;font:inherit;color:var(--tx);background:transparent;border:0;color-scheme:dark';
      height.style.cssText = count.style.cssText;
      countLabel.append(count);

      const generate = document.createElement('button');
      generate.type = 'submit';
      generate.className = 'btn';
      generate.textContent = 'Создать';
      generate.style.cssText = 'border:0;border-left:1px solid var(--line);border-radius:0 6px 6px 0';
      generator.append(countLabel, generate);
      generator.onsubmit = event => {
        event.preventDefault();
        replacePoints(randomPoints(count.valueAsNumber));
        refresh();
      };
      play.before(generator, heightLabel);

      const buttons = [
        button('Построить', buildCells, true),
        button('Очистить', () => { replacePoints([]); refresh(); })
      ];

      replacePoints(example);
      return {
        update() {
          return status();
        },
        run: buildCells,
        steps,
        // после «урока» показываем готовую триангуляцию без служебных объектов
        tutorialEnd() {
          sphere.setEnabled(false);
          startTri.setEnabled(false);
          if (cells && cells.length) { shown = cells.length; drawCells(false); }
        },
        reset() {
          count.value = count.defaultValue;
          height.value = height.defaultValue;
          replacePoints(example);
        },
        dispose() {
          scene.onPointerObservable.remove(tap);
          for (const el of [...buttons, generator, heightLabel]) el.remove();
          fill.material.dispose();
          sphere.material.dispose();
          pointMaterial.dispose();
        }
      };
    }
  });
})();
