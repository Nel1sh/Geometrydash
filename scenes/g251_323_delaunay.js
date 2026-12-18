(() => {
  const example = [
    { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 3 }, { x: 4, y: 3 }, { x: 2, y: 1 }
  ];
  const pointColor = '#ff9f43';
  const edgeColor = '#5aa9ff';
  const stepColor = '#ffd54a';


  function outerEdge(points) {
    const a = points.reduce((p, q) => q.y < p.y || (q.y === p.y && q.x < p.x) ? q : p);
    let b;
    let minAngle = Infinity;
    let minDistance = Infinity;
    for (const p of points) {
      if (p === a) continue;
      const dx = p.x - a.x, dy = p.y - a.y;
      const angle = Math.atan2(dy, dx);
      const distance = Math.hypot(dx, dy);
      if (angle < minAngle - 1e-9 || (Math.abs(angle - minAngle) < 1e-9 && distance < minDistance)) {
        b = p;
        minAngle = angle;
        minDistance = distance;
      }
    }
    return [a, b];
  }

  // Для точек на одной окружности выбираем согласованные диагонали:
  // все они выходят из вершины с наименьшим номером в этом многоугольнике.
  function preferOnCircle(a, b, p, best) {
    const first = Math.min(a.id, b.id, p.id, best.id);
    if (first === p.id || first === best.id) return first === p.id;
    const turn = (p.x - a.x) * (best.y - a.y) - (p.y - a.y) * (best.x - a.x);
    return first === a.id ? turn > 0 : turn < 0;
  }

  function mate([a, b], points) {
    const dx = b.x - a.x, dy = b.y - a.y;
    let best = null;
    let minOffset = Infinity;
    for (const p of points) {
      // Координаты относительно a. Ищем вершину слева от ребра ab.
      const px = p.x - a.x, py = p.y - a.y;
      const cross = dx * py - dy * px;
      if (cross <= 1e-9) continue;
      // Центр окружности лежит на серединном перпендикуляре к ab.
      // Минимальное смещение вдоль левой нормали даёт пустую окружность.
      const offset = (px * (px - dx) + py * (py - dy)) / (2 * cross);
      const tolerance = 32 * Number.EPSILON * Math.max(1, Math.abs(offset), Math.abs(minOffset));
      if (!best || offset < minOffset - tolerance ||
          (Math.abs(offset - minOffset) <= tolerance && preferOnCircle(a, b, p, best))) {
        best = p;
        minOffset = offset;
      }
    }
    return best;
  }

  const edgeKey = (a, b) => `${a.id}->${b.id}`;

  function triangulate(points) {
    if (points.length < 3) return [];
    const [start, end] = outerEdge(points);
    const frontier = new Map([[edgeKey(start, end), [start, end]]]);
    const triangles = [];
    for (const [key, [a, b]] of frontier) {
      frontier.delete(key);
      const c = mate([a, b], points);
      if (!c) continue;
      triangles.push([a, b, c]);
      for (const [p, q] of [[c, a], [b, c]]) {
        if (!frontier.delete(edgeKey(p, q))) {
          frontier.set(edgeKey(q, p), [q, p]);
        }
      }
    }
    return triangles;
  }

  MathSite.register({
    id: 'g251_323_delaunay',
    name: 'Триангуляция Делоне',
    mode: '2d',
    icon: '△',
    camera: { zoom: 3.5, pan: [2, 1.5] },
    legend: [[pointColor, 'Исходные точки'], [edgeColor, 'Рёбра триангуляции'], [stepColor, 'Текущий треугольник']],
    params: [],
    info: [{
      title: 'Условие Делоне',
      html: '<p>Внутри описанной окружности каждого треугольника нет других исходных точек. Точки на самой окружности допустимы.</p>' +
        '<p>Щёлкните по полю, чтобы добавить точку. Для случайного набора укажите количество точек и нажмите «Создать». «Построить» покажет результат сразу. <b>«Воспроизвести»</b> проведёт по шагам: точки, начальное ребро, затем треугольники по одному — с описанной окружностью каждого.</p>',
      formulas: [{
        label: 'Проверка условия для исходных точек',
        tex: String.raw`\lVert P-O\rVert \ge R`,
        note: '$O$ и $R$ — центр и радиус описанной окружности треугольника, $P$ — любая исходная точка.',
        target: ['triangulation', 'circ'],
        color: '#92d8ff'
      }, {
        label: 'Выбор третьей вершины для ребра ab',
        tex: String.raw`h(P)=\frac{(P-a)\cdot(P-b)}{2\,\big((b-a)\times(P-a)\big)}\ \to\ \min`,
        note: 'среди точек $P$ слева от ребра $ab$ берём ту, у которой центр описанной окружности смещён по серединному перпендикуляру меньше всего — такая окружность пуста.',
        target: 'currentTriangle',
        color: '#ffd54a'
      }]
    }],
    build({ B, scene, root, cam, canvas, mat, refresh }) {
      const pointMaterial = mat(pointColor, 1, true);
      const points = [];
      const radius = .07;
      const indexCounts = [];
      let edges = null;
      let outline = null;
      let triangles = null;
      let shown = 0;
      // описанная окружность текущего треугольника и начальное ребро (для пошагового объяснения)
      const Z = () => B.Vector3.Zero();
      const circ = B.MeshBuilder.CreateLines('circ', { points: Array.from({ length: 97 }, Z), updatable: true }, scene);
      circ.parent = root; circ.color = B.Color3.FromHexString('#92d8ff'); circ.isPickable = false; circ.setEnabled(false);
      const startLine = B.MeshBuilder.CreateLines('startEdge', { points: [Z(), Z()], updatable: true }, scene);
      startLine.parent = root; startLine.color = B.Color3.FromHexString(stepColor); startLine.isPickable = false; startLine.setEnabled(false);

      function resetSteps() {
        edges?.dispose();
        outline?.dispose();
        edges = null;
        outline = null;
        indexCounts.length = 0;
        triangles = null;
        shown = 0;
        circ.setEnabled(false);
        startLine.setEnabled(false);
      }

      function addPoint({ x, y }) {
        const id = points.length;
        const marker = B.MeshBuilder.CreateDisc('point' + id, { radius }, scene);
        marker.parent = root;
        marker.material = pointMaterial;
        marker.position.set(x, y, -.05);
        points.push({ x, y, id, marker });
      }

      function replacePoints(next) {
        resetSteps();
        for (const p of points) p.marker.dispose();
        points.length = 0;
        next.forEach(addPoint);
      }

      // Доли ширины и высоты холста переводим в координаты видимой области XY.
      function pointInView(u, v) {
        return {
          x: cam.orthoLeft + u * (cam.orthoRight - cam.orthoLeft),
          y: cam.orthoTop + v * (cam.orthoBottom - cam.orthoTop)
        };
      }

      function randomPoints(total) {
        const width = cam.orthoRight - cam.orthoLeft;
        const height = cam.orthoTop - cam.orthoBottom;
        const rows = Math.max(1, Math.min(total, Math.round(Math.sqrt(total * height / width))));
        const result = [];
        // По одной точке на ячейку. Отступ внутри ячейки разделяет соседние точки.
        const offset = () => .2 + .6 * Math.random();
        for (let row = 0; row < rows; row++) {
          const columns = Math.round((row + 1) * total / rows) - result.length;
          for (let col = 0; col < columns; col++) {
            const u = (col + offset()) / columns;
            const v = (row + offset()) / rows;
            result.push(pointInView(.04 + .92 * u, .04 + .92 * v));
          }
        }
        return result;
      }

      function status() {
        if (triangles === null) return ['ok', `Точек: ${points.length}. Добавьте точки или нажмите «Построить».`];
        if (points.length < 3) return ['warn', 'Для построения нужны хотя бы три точки.'];
        if (!triangles.length) return ['warn', 'Все точки лежат на одной прямой. Добавьте точку в стороне от неё.'];
        if (shown < triangles.length) return ['ok', `Треугольник ${shown} из ${triangles.length}. Жёлтым выделен добавленный треугольник, голубым — его описанная окружность.`];
        return ['ok', `Точек: ${points.length}. Треугольников: ${shown}.`];
      }

      function prepareSteps() {
        if (triangles !== null) return;
        triangles = triangulate(points);
        const lines = new Map();
        for (const [a, b, c] of triangles) {
          for (const [p, q] of [[a, b], [b, c], [c, a]]) {
            const key = p.id < q.id ? edgeKey(p, q) : edgeKey(q, p);
            if (!lines.has(key)) lines.set(key, [new B.Vector3(p.x, p.y, 0), new B.Vector3(q.x, q.y, 0)]);
          }
          // В буфере Babylon каждое ребро занимает два индекса.
          indexCounts.push(2 * lines.size);
        }
        if (lines.size) {
          edges = B.MeshBuilder.CreateLineSystem('triangulation', { lines: [...lines.values()] }, scene);
          edges.parent = root;
          edges.color = B.Color3.FromHexString(edgeColor);
          const path = Array.from({ length: 4 }, () => B.Vector3.Zero());
          outline = B.MeshBuilder.CreateLines('currentTriangle', { points: path, updatable: true }, scene);
          outline.parent = root;
          outline.color = B.Color3.FromHexString(stepColor);
          outline.isPickable = false;
        }
      }

      function drawTriangles(highlight) {
        if (edges) {
          edges.subMeshes[0].indexCount = indexCounts[shown - 1];
          outline.setEnabled(highlight);
          if (highlight) {
            const path = triangles[shown - 1].map(p => new B.Vector3(p.x, p.y, -.02));
            B.MeshBuilder.CreateLines('currentTriangle', { points: [...path, path[0]], instance: outline }, scene);
          }
        }
        refresh();
      }

      function buildTriangles() {
        prepareSteps();
        shown = triangles.length;
        drawTriangles(false);
        return status()[1];
      }

      const tap = scene.onPointerObservable.add(({ event }) => {
        if (event.button !== 0) return;
        const rect = canvas.getBoundingClientRect();
        const u = (event.clientX - rect.left - canvas.clientLeft) / canvas.clientWidth;
        const v = (event.clientY - rect.top - canvas.clientTop) / canvas.clientHeight;
        if (u < 0 || u > 1 || v < 0 || v > 1) return;
        const p = pointInView(u, v);
        if (points.some(q => Math.hypot(p.x - q.x, p.y - q.y) <= radius)) return;
        resetSteps();
        addPoint(p);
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
      count.min = '3';
      count.step = '1';
      count.defaultValue = '12';
      count.required = true;
      count.style.cssText = 'width:4.5em;font:inherit;color:var(--tx);background:transparent;border:0;color-scheme:dark';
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
      play.before(generator);

      const buttons = [
        button('Построить', buildTriangles, true),
        button('Очистить', () => { replacePoints([]); refresh(); })
      ];


      // окружность, описанная вокруг треугольника abc
      function circumcircle([a, b, c]) {
        const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
        const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y;
        const x = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
        const y = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
        return { x, y, r: Math.hypot(a.x - x, a.y - y) };
      }
      function showCircle(tri) {
        const o = circumcircle(tri), pts = [];
        for (let i = 0; i <= 96; i++) { const t = i / 96 * 2 * Math.PI; pts.push(new B.Vector3(o.x + o.r * Math.cos(t), o.y + o.r * Math.sin(t), -.01)); }
        B.MeshBuilder.CreateLines('circ', { points: pts, instance: circ }, scene);
        circ.setEnabled(true);
        return o;
      }
      const f2 = x => (+x.toFixed(2)).toString().replace('.', ',').replace('-', '−');
      const pt = p => `(${f2(p.x)};\\,${f2(p.y)})`;

      // Пошаговое объяснение (кнопка «Воспроизвести»). fx — номер карточки формулы в панели справа.
      function steps() {
        if (points.length < 3) return [{ t: 'Мало точек', d: 'Для триангуляции нужны хотя бы три точки. Щёлкните по полю, чтобы добавить точку, или нажмите «Создать» для случайного набора.', show: ['point*'] }];
        prepareSteps();
        if (!triangles.length) return [{ t: 'Точки на одной прямой', d: 'Все точки лежат на одной прямой, треугольников не получится. Добавьте точку в стороне от неё.', show: ['point*'] }];
        const N = triangles.length, [a0, b0] = outerEdge(points), out = [];
        out.push({ t: 'Что такое триангуляция Делоне', d: 'Нужно соединить исходные точки непересекающимися отрезками так, чтобы всё разбилось на треугольники. Из всех способов нас интересует тот, где треугольники «самые правильные» — это и есть триангуляция Делоне.', show: [] });
        out.push({ t: 'Исходные точки', d: `Дано ${points.length} точек на плоскости (оранжевые). Из них мы построим треугольники.`, show: ['point*'] });
        const t0 = triangles[0], o0 = circumcircle(t0);
        out.push({ t: 'Условие Делоне: пустая окружность', d: `Через вершины любого треугольника проходит единственная окружность (голубая). Треугольник входит в триангуляцию Делоне, только если внутри его описанной окружности нет других точек. Для примера — окружность первого треугольника: центр $O${pt(o0)}$, радиус $R = ${f2(o0.r)}$.`,
          tex: String.raw`\lVert P-O\rVert \ge R\ \ \text{для всех точек } P`, show: ['circ'], fx: 0, run: () => showCircle(t0) });
        out.push({ t: 'Начальное ребро', d: `Строим по одному треугольнику, наращивая границу. Начинаем с ребра на выпуклой оболочке: берём самую нижнюю точку $a${pt(a0)}$ и соседнюю с ней по наименьшему углу $b${pt(b0)}$. Это ребро точно входит в триангуляцию.`,
          show: ['startEdge'], hide: ['circ'], run: () => {
            B.MeshBuilder.CreateLines('startEdge', { points: [new B.Vector3(a0.x, a0.y, -.02), new B.Vector3(b0.x, b0.y, -.02)], instance: startLine }, scene);
            startLine.setEnabled(true); circ.setEnabled(false); shown = 0; if (edges) outline.setEnabled(false);
          } });
        triangles.forEach((tri, i) => {
          const [a, b, c] = tri, o = circumcircle(tri), inside = points.filter(p => Math.hypot(p.x - o.x, p.y - o.y) < o.r - 1e-7).length;
          out.push({ t: `Треугольник ${i + 1} из ${N}`,
            d: (i === 0 ? `К ребру $ab$ ищем третью вершину среди точек слева от него: для каждой считаем $h(P)$ — смещение центра окружности — и берём минимум. Получилась точка $c${pt(c)}$. ` : `Берём ребро $a${pt(a)}$ — $b${pt(b)}$ с границы и достраиваем треугольник точкой $c${pt(c)}$ (минимальное $h$). `) +
              `Окружность с центром $O${pt(o)}$ и радиусом $R = ${f2(o.r)}$: внутри неё точек <b>${inside}</b> — условие Делоне выполнено.`,
            tex: String.raw`R=${f2(o.r)},\ \ \text{точек внутри: }${inside}`, show: ['triangulation', 'currentTriangle', 'circ'], hide: ['startEdge'], fx: i === 0 ? 1 : 0,
            run: () => { startLine.setEnabled(false); shown = i + 1; drawTriangles(true); showCircle(tri); }, dur: i === 0 ? 6500 : 3800 });
        });
        out.push({ t: 'Триангуляция готова', d: `Получено ${N} треугольников. Ни в одной описанной окружности нет чужих точек. Такая триангуляция избегает «тонких» треугольников — она максимизирует наименьший из всех углов.`,
          show: ['triangulation'], hide: ['currentTriangle', 'circ'], run: () => { circ.setEnabled(false); shown = N; drawTriangles(false); } });
        return out;
      }

      replacePoints(example);
      return {
        update() {
          return status();
        },
        run: buildTriangles,
        steps,
        // после «урока» показываем готовую триангуляцию без служебных объектов
        tutorialEnd() {
          circ.setEnabled(false);
          startLine.setEnabled(false);
          if (triangles && triangles.length) { shown = triangles.length; drawTriangles(false); }
        },
        reset() {
          count.value = count.defaultValue;
          replacePoints(example);
        },
        dispose() {
          scene.onPointerObservable.remove(tap);
          for (const el of [...buttons, generator]) el.remove();
          pointMaterial.dispose();
        }
      };
    }
  });
})();
