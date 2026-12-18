(() => {
  // чистая математика для панели и шагов (та же логика, что и в checkSegmentsIntersection ниже)
  const cr = (ax, ay, bx, by) => ax * by - ay * bx;
  const ov = (a, b, c, d) => Math.max(Math.min(a, b), Math.min(c, d)) <= Math.min(Math.max(a, b), Math.max(c, d));
  function calc(v) {
    const ax = v.s1x1, ay = v.s1y1, bx = v.s1x2, by = v.s1y2, cx = v.s2x1, cy = v.s2y1, dx = v.s2x2, dy = v.s2y2;
    const bbX = ov(ax, bx, cx, dx), bbY = ov(ay, by, cy, dy), bb = bbX && bbY;
    const d1 = cr(bx - ax, by - ay, cx - ax, cy - ay), d2 = cr(bx - ax, by - ay, dx - ax, dy - ay);
    const d3 = cr(dx - cx, dy - cy, ax - cx, ay - cy), d4 = cr(dx - cx, dy - cy, bx - cx, by - cy);
    const side1 = (d1 <= 0 && d2 >= 0) || (d1 >= 0 && d2 <= 0), side2 = (d3 <= 0 && d4 >= 0) || (d3 >= 0 && d4 <= 0);
    return { bbX, bbY, bb, d1, d2, d3, d4, side1, side2, hit: bb && side1 && side2 };
  }

MathSite.register({
  id: 'g251_323_segment_intersection',
  name: 'Пересечение отрезков',
  mode: '2d',
  icon: '✕',
  author: 'Группа 251-323',
  legend: [
    ['#ff00ff', 'Отрезок 1'],
    ['#ff8c00', 'Отрезок 2'],
    ['#00ff00', 'Точки A, B — концы отрезка 1'],
    ['#00ffff', 'Точки C, D — концы отрезка 2']
  ],
  camera: { zoom: 6 },
  params: [
    { id: 's1x1', label: 'Отрезок 1 · X₁', min: -5, max: 5, step: 0.1, value: 0 },
    { id: 's1y1', label: 'Отрезок 1 · Y₁', min: -5, max: 5, step: 0.1, value: 0 },
    { id: 's1x2', label: 'Отрезок 1 · X₂', min: -5, max: 5, step: 0.1, value: 3 },
    { id: 's1y2', label: 'Отрезок 1 · Y₂', min: -5, max: 5, step: 0.1, value: 3 },
    { id: 's2x1', label: 'Отрезок 2 · X₁', min: -5, max: 5, step: 0.1, value: 0 },
    { id: 's2y1', label: 'Отрезок 2 · Y₁', min: -5, max: 5, step: 0.1, value: 3 },
    { id: 's2x2', label: 'Отрезок 2 · X₂', min: -5, max: 5, step: 0.1, value: 3 },
    { id: 's2y2', label: 'Отрезок 2 · Y₂', min: -5, max: 5, step: 0.1, value: 0 }
  ],
  info: v => {
    const c = calc(v), f = x => (+x.toFixed(2)).toString().replace('-', '−');
    return [
      {
        title: 'О сцене',
        html: '<p>Два отрезка на плоскости: AB и CD. Ползунки задают координаты концов — точек A, B (отрезок 1) и C, D (отрезок 2). Буквы у точек обозначены на сцене. Сообщение под сценой показывает, пересекаются ли отрезки. <b>Нажмите «Воспроизвести»</b> — алгоритм будет показан по шагам.</p>'
      },
      {
        title: 'Алгоритм',
        html:
          '<p><b>1. Bounding box</b><br>' +
          'Проверяем, пересекаются ли проекции отрезков на оси X и Y.</p>' +
          '<p><b>2. Ориентации</b><br>' +
          'Считаем псевдоскалярные произведения. Отрезки пересекаются, если концы каждого лежат по разные стороны от прямой другого (или на ней).</p>'
      },
      {
        title: 'Формулы',
        formulas: [
          { label: '1. Bounding box: проекции на оси', tex: String.raw`\small [x_{\min},x_{\max}]_{AB}\cap[x_{\min},x_{\max}]_{CD}\neq\varnothing`, target: ['bbox1', 'bbox2'], color: '#8fb4ff',
            note: 'то же для оси $Y$. Сейчас: ' + (c.bbX ? 'по X пересекаются' : 'по X <b>не</b> пересекаются') + ', ' + (c.bbY ? 'по Y пересекаются' : 'по Y <b>не</b> пересекаются') },
          { label: '2. Псевдоскалярное произведение векторов', tex: String.raw`a\times b=a_x\,b_y-a_y\,b_x`, color: '#4d8dff',
            note: 'знак — ориентация поворота от $a$ к $b$: «+» против часовой, «−» по часовой, 0 — векторы параллельны' },
          { label: '3. Отрезок 1 · точки C и D относительно прямой AB', tex: String.raw`d_1=\overrightarrow{AB}\times\overrightarrow{AC},\quad d_2=\overrightarrow{AB}\times\overrightarrow{AD}`, target: ['seg1', 'ext1', 'pC', 'pD'], color: '#ff00ff',
            note: `$d_1 = ${f(c.d1)},\\ d_2 = ${f(c.d2)}$ — ` + (c.side1 ? 'C и D по разные стороны (или на прямой AB)' : 'C и D по одну сторону от прямой AB') },
          { label: '4. Отрезок 2 · точки A и B относительно прямой CD', tex: String.raw`d_3=\overrightarrow{CD}\times\overrightarrow{CA},\quad d_4=\overrightarrow{CD}\times\overrightarrow{CB}`, target: ['seg2', 'ext2', 'pA', 'pB'], color: '#ff8c00',
            note: `$d_3 = ${f(c.d3)},\\ d_4 = ${f(c.d4)}$ — ` + (c.side2 ? 'A и B по разные стороны (или на прямой CD)' : 'A и B по одну сторону от прямой CD') },
          { label: '5. Условие пересечения', tex: String.raw`d_1d_2\le 0\ \ \text{и}\ \ d_3d_4\le 0`, target: ['seg1', 'seg2'], color: '#00ff00',
            note: 'при $d = 0$ конец отрезка лежит на прямой другого. Вердикт: <b>' + (c.hit ? 'пересекаются' : 'не пересекаются') + '</b>' }
        ]
      },
      {
        title: 'Как пользоваться',
        html:
          '<ul>' +
          '<li>Двигайте ползунки координат концов отрезков</li>' +
          '<li>Сообщение под сценой показывает результат</li>' +
          '<li>Колесо мыши — масштаб, перетаскивание — сдвиг вида</li>' +
          '</ul>'
      }
    ];
  },
  // Пошаговое объяснение (кнопка «Воспроизвести»). fx — номер карточки формулы в панели справа.
  steps: v => {
    const c = calc(v), f = x => (+x.toFixed(2)).toString().replace('-', '−');
    const far = { s2x1: 4, s2y1: 3, s2x2: 5, s2y2: 0 }, c2 = calc({ ...v, ...far });
    return [
      { t: 'Плоскость XY', d: 'Задача: выяснить, пересекаются ли два отрезка. Сначала построим их, затем применим алгоритм из двух проверок — быструю и точную.', show: [] },
      { t: 'Отрезок AB', d: `Первый отрезок задан концами $A(${f(v.s1x1)};\\,${f(v.s1y1)})$ и $B(${f(v.s1x2)};\\,${f(v.s1y2)})$.`, show: ['seg1', 'pA', 'pB', 'lA', 'lB'] },
      { t: 'Отрезок CD', d: `Второй отрезок — $C(${f(v.s2x1)};\\,${f(v.s2y1)})$ и $D(${f(v.s2x2)};\\,${f(v.s2y2)})$. Нужно понять, есть ли у них общая точка.`, show: ['seg2', 'pC', 'pD', 'lC', 'lD'] },
      { t: 'Проверка 1: bounding box', d: 'Быстрая проверка: заключим каждый отрезок в прямоугольник со сторонами вдоль осей. Если проекции на оси не перекрываются, пересечения быть не может. ' +
          (c.bb ? '<b>Здесь прямоугольники перекрываются</b>, значит, нужна точная проверка.' : '<b>Здесь прямоугольники не перекрываются</b> — отрезки не пересекаются, дальше можно не считать.'),
        tex: String.raw`\max(\min x_{AB},\min x_{CD})\le\min(\max x_{AB},\max x_{CD})`, show: ['bbox1', 'bbox2'], fx: 0 },
      { t: 'Псевдоскалярное произведение', d: 'Для точной проверки нужен инструмент, показывающий, с какой стороны от прямой лежит точка. Это псевдоскалярное (косое) произведение: его знак — направление поворота от $a$ к $b$.',
        tex: String.raw`a\times b=a_x\,b_y-a_y\,b_x`, fx: 1 },
      { t: 'Проверка 2: C и D относительно прямой AB', d: `Продлим AB до прямой и посмотрим, где лежат C и D. $d_1 = ${f(c.d1)}$, $d_2 = ${f(c.d2)}$. ` +
          (c.side1 ? 'Знаки разные (или есть ноль): C и D по разные стороны, отрезок CD пересекает прямую AB.' : 'Знаки одинаковые: C и D по одну сторону — отрезок CD прямую AB не пересекает.'),
        tex: String.raw`d_1d_2=${f(c.d1 * c.d2)}\ ${c.d1 * c.d2 <= 0 ? '\\le' : '>'}\ 0`, show: ['ext1'], fx: 2 },
      { t: 'Проверка 2: A и B относительно прямой CD', d: `То же в обратную сторону: продлим CD и посмотрим на A и B. $d_3 = ${f(c.d3)}$, $d_4 = ${f(c.d4)}$. ` +
          (c.side2 ? 'A и B по разные стороны (или есть ноль).' : 'A и B по одну сторону от прямой CD.'),
        tex: String.raw`d_3d_4=${f(c.d3 * c.d4)}\ ${c.d3 * c.d4 <= 0 ? '\\le' : '>'}\ 0`, show: ['ext2'], fx: 3 },
      { t: 'Вывод', d: 'Отрезки пересекаются, когда выполнены обе проверки: проекции перекрываются, и концы каждого отрезка лежат по разные стороны прямой другого. Итог для текущих координат: <b>' + (c.hit ? 'пересекаются' : 'не пересекаются') + '</b>.',
        tex: String.raw`d_1d_2\le0\ \land\ d_3d_4\le0\ \Rightarrow\ \text{${c.hit ? 'пересекаются' : 'не пересекаются'}}`, hide: ['ext1', 'ext2'], fx: 4 },
      { t: 'Сдвигаем отрезок CD', d: 'Сдвинем CD вправо. ' + (c2.hit ? 'Отрезки всё ещё пересекаются.' : (c2.bb ? 'Проекции ещё перекрываются, но концы уже по одну сторону — отрезки не пересекаются.' : 'Прямоугольники перестали перекрываться — первая же проверка отвечает «не пересекаются».')),
        set: far, tween: true, dur: 5200 }
    ];
  },
  build({ B, root, mat }) {
    // --- вспомогательные функции алгоритма ---
    function Point(x, y) {
      this.x = x;
      this.y = y;
    }

    function Segment(p1, p2) {
      this.p1 = p1;
      this.p2 = p2;
    }

    function Vector(startPoint, endPoint) {
      this.xComponent = endPoint.x - startPoint.x;
      this.yComponent = endPoint.y - startPoint.y;
    }

    function crossProduct(v1, v2) {
      return v1.xComponent * v2.yComponent - v1.yComponent * v2.xComponent;
    }

    function rangeIntersection(a, b, c, d) {
      if (a > b) { const t = a; a = b; b = t; }
      if (c > d) { const t = c; c = d; d = t; }
      return Math.max(a, c) <= Math.min(b, d);
    }

    function boundingProjections(seg1, seg2) {
      return rangeIntersection(seg1.p1.x, seg1.p2.x, seg2.p1.x, seg2.p2.x) &&
        rangeIntersection(seg1.p1.y, seg1.p2.y, seg2.p1.y, seg2.p2.y);
    }

    function checkSegmentsIntersection(seg1, seg2) {
      if (!boundingProjections(seg1, seg2)) {
        return false;
      }

      const vAB = new Vector(seg1.p1, seg1.p2); // AB
      const vAC = new Vector(seg1.p1, seg2.p1); // AC
      const vAD = new Vector(seg1.p1, seg2.p2); // AD
      const vCD = new Vector(seg2.p1, seg2.p2); // CD
      const vCA = new Vector(seg2.p1, seg1.p1); // CA
      const vCB = new Vector(seg2.p1, seg1.p2); // CB

      const d1 = crossProduct(vAB, vAC);
      const d2 = crossProduct(vAB, vAD);
      const d3 = crossProduct(vCD, vCA);
      const d4 = crossProduct(vCD, vCB);

      if (((d1 <= 0 && d2 >= 0) || (d1 >= 0 && d2 <= 0)) &&
        ((d3 <= 0 && d4 >= 0) || (d3 >= 0 && d4 <= 0))) {
        return true;
      }
      return false;
    }

    // --- визуальные объекты (всё внутри root) ---
    const line1 = B.MeshBuilder.CreateLines('seg1', {
      points: [new B.Vector3(0, 0, 0), new B.Vector3(1, 0, 0)],
      updatable: true
    });
    line1.parent = root;
    line1.color = new B.Color3(1, 0, 1); // magenta

    const line2 = B.MeshBuilder.CreateLines('seg2', {
      points: [new B.Vector3(0, 0, 0), new B.Vector3(1, 0, 0)],
      updatable: true
    });
    line2.parent = root;
    line2.color = new B.Color3(1, 0.55, 0); // orange

    function makePoint(name, color) {
      const d = B.MeshBuilder.CreateDisc(name, { radius: 0.12, tessellation: 24 });
      d.parent = root;
      d.material = mat(color, 1, true);
      d.position.z = -0.05;
      return d;
    }

    const pA = makePoint('pA', '#00ff00');
    const pB = makePoint('pB', '#00ff00');
    const pC = makePoint('pC', '#00ffff');
    const pD = makePoint('pD', '#00ffff');

    // --- буквенные подписи точек A, B, C, D ---
    function makeLabel(name, text, cssColor) {
      const scene = line1.getScene();
      const tex = new B.DynamicTexture(name + '_tex', { width: 128, height: 128 }, scene, true);
      tex.hasAlpha = true;
      tex.drawText(text, null, null, 'bold 90px Arial', cssColor, null, true, true);

      const m = new B.StandardMaterial(name + '_mat', scene);
      m.emissiveTexture = tex;
      m.opacityTexture = tex;
      m.disableLighting = true;
      m.backFaceCulling = false;

      const plane = B.MeshBuilder.CreatePlane(name, { size: 0.5 });
      plane.parent = root;
      plane.material = m;
      plane.position.z = -0.1;
      return plane;
    }

    const lA = makeLabel('lA', 'A', '#00ff00');
    const lB = makeLabel('lB', 'B', '#00ff00');
    const lC = makeLabel('lC', 'C', '#00ffff');
    const lD = makeLabel('lD', 'D', '#00ffff');

    // --- вспомогательные объекты для пошагового объяснения ---
    // рамки bounding box (по одной на отрезок) и продолжения отрезков до прямых
    const mkLine = (name, color, pts) => {
      const l = B.MeshBuilder.CreateLines(name, { points: pts, updatable: true });
      l.parent = root; l.color = color; l.isPickable = false; return l;
    };
    const Z3 = () => new B.Vector3(0, 0, 0);
    const bbox1 = mkLine('bbox1', new B.Color3(1, 0, 1), [Z3(), Z3(), Z3(), Z3(), Z3()]);
    const bbox2 = mkLine('bbox2', new B.Color3(1, 0.55, 0), [Z3(), Z3(), Z3(), Z3(), Z3()]);
    const ext1 = mkLine('ext1', new B.Color3(.4, .1, .4), [Z3(), Z3()]);
    const ext2 = mkLine('ext2', new B.Color3(.45, .25, 0), [Z3(), Z3()]);
    const V = (x, y, z = 0) => new B.Vector3(x, y, z);
    function setBox(l, x1, y1, x2, y2) {
      const lx = Math.min(x1, x2), hx = Math.max(x1, x2), ly = Math.min(y1, y2), hy = Math.max(y1, y2);
      B.MeshBuilder.CreateLines(null, { points: [V(lx, ly), V(hx, ly), V(hx, hy), V(lx, hy), V(lx, ly)], instance: l });
    }
    function setExt(l, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, k = 40 / len;
      B.MeshBuilder.CreateLines(null, { points: [V(x1 - dx * k, y1 - dy * k), V(x1 + dx * k, y1 + dy * k)], instance: l });
    }

    function placeLabels(px, py, label) {
      label.position.x = px + 0.2;
      label.position.y = py + 0.35;
    }

    return {
      update(values) {
        const { s1x1, s1y1, s1x2, s1y2, s2x1, s2y1, s2x2, s2y2 } = values;

        // обновляем геометрию линий
        B.MeshBuilder.CreateLines(null, {
          points: [
            new B.Vector3(s1x1, s1y1, 0),
            new B.Vector3(s1x2, s1y2, 0)
          ],
          instance: line1
        });

        B.MeshBuilder.CreateLines(null, {
          points: [
            new B.Vector3(s2x1, s2y1, 0),
            new B.Vector3(s2x2, s2y2, 0)
          ],
          instance: line2
        });

        // точки
        pA.position.x = s1x1; pA.position.y = s1y1;
        pB.position.x = s1x2; pB.position.y = s1y2;
        pC.position.x = s2x1; pC.position.y = s2y1;
        pD.position.x = s2x2; pD.position.y = s2y2;

        // подписи A, B, C, D
        placeLabels(s1x1, s1y1, lA);
        placeLabels(s1x2, s1y2, lB);
        placeLabels(s2x1, s2y1, lC);
        placeLabels(s2x2, s2y2, lD);

        // рамки и продолжения прямых (нужны для пошагового объяснения)
        setBox(bbox1, s1x1, s1y1, s1x2, s1y2);
        setBox(bbox2, s2x1, s2y1, s2x2, s2y2);
        setExt(ext1, s1x1, s1y1, s1x2, s1y2);
        setExt(ext2, s2x1, s2y1, s2x2, s2y2);

        // алгоритм
        const seg1 = new Segment(
          new Point(s1x1, s1y1),
          new Point(s1x2, s1y2)
        );
        const seg2 = new Segment(
          new Point(s2x1, s2y1),
          new Point(s2x2, s2y2)
        );

        const intersects = checkSegmentsIntersection(seg1, seg2);

        if (intersects) {
          return ['ok', 'Отрезки пересекаются'];
        }
        return ['warn', 'Отрезки не пересекаются'];
      }
    };
  }
});
})();
