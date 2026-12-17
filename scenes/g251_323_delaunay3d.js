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
    floor: 1,
    legend: [[pointColor, 'Исходные точки'], [edgeColor, 'Рёбра'], [stepColor, 'Текущий тетраэдр']],
    params: [],
    info: [{
      title: 'Условие Делоне',
      html: '<p>Через четыре вершины тетраэдра проходит сфера. Внутри неё не должно быть других исходных точек. Точки на сфере допустимы.</p>' +
        '<p>На каждом шаге к треугольной грани подбирается четвёртая вершина. Жёлтым выделен новый тетраэдр.</p>',
      formulas: [{
        label: 'Условие пустой сферы',
        tex: String.raw`\lVert P-O\rVert \ge R`,
        note: '$O$ и $R$ — центр и радиус описанной сферы, $P$ — любая исходная точка.',
        target: 'triangulation3d', color: '#92d8ff'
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
      let playing = false;
      let elapsed = 0;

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
        playing = false;
        elapsed = 0;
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
        if (shown < cells.length) return ['ok', `Шаг ${shown} из ${cells.length}. Жёлтым выделен новый тетраэдр.`];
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
        playing = false;
        shown = cells.length;
        drawCells(false);
        return status()[1];
      }

      function nextStep() {
        prepareSteps();
        if (shown === cells.length) shown = 0;
        shown = Math.min(shown + 1, cells.length);
        if (shown === cells.length) playing = false;
        elapsed = 0;
        drawCells(true);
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

      const stepButton = button('Следующий шаг', () => {
        playing = false;
        nextStep();
      });
      const playbackButton = button('Запустить по шагам', togglePlayback);

      replacePoints(example);
      return {
        update() {
          const midway = shown > 0 && shown < cells.length;
          stepButton.textContent = shown && !midway ? 'С первого шага' : 'Следующий шаг';
          playbackButton.textContent = playing ? 'Пауза' : midway ? 'Продолжить по шагам' : 'Запустить по шагам';
          return status();
        },
        tick(dt) {
          if (!playing) return;
          elapsed += dt;
          if (elapsed >= .7) nextStep();
        },
        run: buildCells,
        reset() {
          count.value = count.defaultValue;
          height.value = height.defaultValue;
          replacePoints(example);
        },
        dispose() {
          scene.onPointerObservable.remove(tap);
          for (const el of [...buttons, stepButton, playbackButton, generator, heightLabel]) el.remove();
          play.hidden = false;
          fill.material.dispose();
          pointMaterial.dispose();
        }
      };
    }
  });
})();
