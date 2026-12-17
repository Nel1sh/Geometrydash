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
        '<p>Щёлкните по полю, чтобы добавить точку. Для случайного набора укажите количество точек и нажмите «Создать». «Построить» покажет результат сразу. «Следующий шаг» добавит один треугольник, «Запустить по шагам» включит автоматический показ.</p>',
      formulas: [{
        label: 'Проверка условия для исходных точек',
        tex: String.raw`\lVert P-O\rVert \ge R`,
        note: '$O$ и $R$ — центр и радиус описанной окружности треугольника, $P$ — любая исходная точка.',
        target: 'triangulation',
        color: '#92d8ff'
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
      let playing = false;
      let elapsed = 0;

      function resetSteps() {
        edges?.dispose();
        outline?.dispose();
        edges = null;
        outline = null;
        indexCounts.length = 0;
        triangles = null;
        shown = 0;
        playing = false;
        elapsed = 0;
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
        if (shown < triangles.length) return ['ok', `Шаг ${shown} из ${triangles.length}. Жёлтым выделен добавленный треугольник.`];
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
        playing = false;
        shown = triangles.length;
        drawTriangles(false);
        return status()[1];
      }

      function nextStep() {
        prepareSteps();
        if (shown === triangles.length) shown = 0;
        shown = Math.min(shown + 1, triangles.length);
        if (shown === triangles.length) playing = false;
        elapsed = 0;
        drawTriangles(true);
      }

      function togglePlayback() {
        if (playing) {
          playing = false;
          refresh();
        } else {
          playing = true;
          nextStep();
        }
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
      play.hidden = true;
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

      const stepButton = button('Следующий шаг', () => {
        playing = false;
        nextStep();
      });
      const playbackButton = button('Запустить по шагам', togglePlayback);

      replacePoints(example);
      return {
        update() {
          const midway = shown > 0 && shown < triangles.length;
          stepButton.textContent = shown && !midway ? 'С первого шага' : 'Следующий шаг';
          playbackButton.textContent = playing ? 'Пауза' : midway ? 'Продолжить по шагам' : 'Запустить по шагам';
          return status();
        },
        tick(dt) {
          if (!playing) return;
          elapsed += dt;
          if (elapsed >= .7) nextStep();
        },
        run: buildTriangles,
        reset() {
          count.value = count.defaultValue;
          replacePoints(example);
        },
        dispose() {
          scene.onPointerObservable.remove(tap);
          for (const el of [...buttons, stepButton, playbackButton, generator]) el.remove();
          play.hidden = false;
          pointMaterial.dispose();
        }
      };
    }
  });
})();
