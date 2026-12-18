/* Встроенный пример 2D: две прямые, настройка угла каждой. Рабочая плоскость XY (ось Z заблокирована). */
MathSite.register({
  id: 'example2d',
  name: 'Пример 2D',
  mode: '2d',
  icon: '╱',
  author: 'Группа 251-323',
  legend: [['#5aa9ff', 'Прямая 1'], ['#ff9f43', 'Прямая 2'], ['#4ade80', 'Точка пересечения']],
  camera: { zoom: 6 },             // половина высоты видимой области в единицах сцены
  params: [
    { id: 'a1', label: 'Угол прямой 1', min: 0, max: 180, step: 1, value: 30, unit: '°' },
    { id: 'a2', label: 'Угол прямой 2', min: 0, max: 180, step: 1, value: 120, unit: '°' }
  ],
  // Панель справа: функция вызывается после каждого update, v — значения параметров.
  info: v => [
    { title: 'О сцене', html: '<p>Две прямые заданы точкой и направлением: $P + t\\,u$, $u = (\\cos\\alpha, \\sin\\alpha)$. <b>Нажмите на формулу</b> или на объект в сцене. Колесо мыши — масштаб, перетаскивание — сдвиг.</p>' },
    { title: 'Уравнения прямых', formulas: [
      { label: 'Прямая 1 · точка (−2; −1)', tex: String.raw`\sin\alpha_1\,(x+2)-\cos\alpha_1\,(y+1)=0`, target: 'line1', color: '#5aa9ff', note: '$\\alpha_1 = ' + v.a1 + '^\\circ$' },
      { label: 'Прямая 2 · точка (2; 1)', tex: String.raw`\sin\alpha_2\,(x-2)-\cos\alpha_2\,(y-1)=0`, target: 'line2', color: '#ff9f43', note: '$\\alpha_2 = ' + v.a2 + '^\\circ$' }
    ] },
    { title: 'Пересечение', formulas: [
      { label: 'Параметр точки пересечения', tex: String.raw`t=\frac{(P_2-P_1)\times u_2}{u_1\times u_2}`, target: 'point', color: '#4ade80', note: 'при $u_1\\times u_2 = 0$ прямые параллельны' }
    ] }
  ],
  // Пошаговое объяснение (кнопка «Воспроизвести»). fx — номер карточки формулы в панели справа.
  steps: v => {
    const r1 = v.a1 * Math.PI / 180, r2 = v.a2 * Math.PI / 180, c = Math.cos(r1) * Math.sin(r2) - Math.sin(r1) * Math.cos(r2);
    const par = Math.abs(c) < 1e-6, a2n = Math.min(180, v.a1 + 12);
    let x = 0, y = 0, t = 0;
    if (!par) { t = (4 * Math.sin(r2) - 2 * Math.cos(r2)) / c; x = -2 + t * Math.cos(r1); y = -1 + t * Math.sin(r1); }
    return [
      { t: 'Плоскость XY', d: 'Работаем на плоскости: видны сетка и оси. Сейчас зададим две прямые и найдём, где они пересекаются.', show: [] },
      { t: 'Прямая 1', d: `Прямая проходит через точку $P_1(-2;\\,-1)$ в направлении $u_1 = (\\cos\\alpha_1,\\ \\sin\\alpha_1)$, угол $\\alpha_1 = ${v.a1}^\\circ$. Любая её точка — это $P_1 + t\\,u_1$.`,
        tex: String.raw`\sin\alpha_1\,(x+2)-\cos\alpha_1\,(y+1)=0`, show: ['line1'], fx: 0 },
      { t: 'Прямая 2', d: `Вторая прямая — через точку $P_2(2;\\,1)$ под углом $\\alpha_2 = ${v.a2}^\\circ$.`,
        tex: String.raw`\sin\alpha_2\,(x-2)-\cos\alpha_2\,(y-1)=0`, show: ['line2'], fx: 1 },
      { t: 'Точка пересечения', d: par ? 'Направления совпали по углу: $u_1 \\times u_2 = 0$, прямые параллельны — точки пересечения нет.' :
          `Приравниваем точки обеих прямых и решаем относительно $t$ с помощью векторного (псевдоскалярного) произведения. Получаем $t = ${t.toFixed(2)}$, то есть точка $(${x.toFixed(2)};\\ ${y.toFixed(2)})$.`,
        tex: String.raw`t=\frac{(P_2-P_1)\times u_2}{u_1\times u_2}`, show: ['point'], fx: 2 },
      { t: 'Поворачиваем прямую 2', d: `Повернём вторую прямую почти до направления первой: $\\alpha_2 = ${a2n}^\\circ$ при $\\alpha_1 = ${v.a1}^\\circ$. Угол между прямыми стремится к нулю, и точка пересечения уходит далеко. При равных углах $u_1 \\times u_2 = 0$ — прямые параллельны, точки нет.`,
        set: { a2: a2n }, tween: true, dur: 5600 }
    ];
  },
  build({ B, root, mat }) {
    const line =(c, n) => { const m = B.MeshBuilder.CreateBox('line', { width: 60, height: .06, depth: .02 }); m.name = n; m.parent = root; m.material = mat(c, 1, true); return m; };
    const l1 = line('#5aa9ff', 'line1'), l2 = line('#ff9f43', 'line2'), P1 = [-2, -1], P2 = [2, 1];
    const dot = B.MeshBuilder.CreateDisc('point', { radius: .15, tessellation: 32 }); dot.parent = root; dot.material = mat('#4ade80', 1, true); dot.position.z = -.05;
    return {
      update({ a1, a2 }) {
        const r1 = a1 * Math.PI / 180, r2 = a2 * Math.PI / 180;
        l1.position.set(P1[0], P1[1], 0); l1.rotation.z = r1;
        l2.position.set(P2[0], P2[1], 0); l2.rotation.z = r2;
        const u1 = [Math.cos(r1), Math.sin(r1)], u2 = [Math.cos(r2), Math.sin(r2)], c = u1[0] * u2[1] - u1[1] * u2[0];
        if (Math.abs(c) < 1e-6) { dot.setEnabled(false); return ['warn', 'Прямые параллельны — точки пересечения нет']; }
        const t = ((P2[0] - P1[0]) * u2[1] - (P2[1] - P1[1]) * u2[0]) / c, x = P1[0] + t * u1[0], y = P1[1] + t * u1[1];
        dot.setEnabled(true); dot.position.x = x; dot.position.y = y;
        let ang = Math.abs(a1 - a2); if (ang > 90) ang = 180 - ang;
        return ['ok', `Прямые пересекаются в точке (${x.toFixed(2)}; ${y.toFixed(2)}), угол между ними ${ang.toFixed(0)}°`];
      }
    };
  }
});
