/* Встроенный пример 3D: куб, шар и конус. Из настроек — только размер. */
MathSite.register({
  id: 'example3d',                 // уникальный идентификатор (латиница, без пробелов)
  name: 'Пример 3D',               // название в меню
  mode: '3d',                      // '2d' или '3d'
  icon: '◆',
  author: 'Группа 251-323',
  legend: [['#ff9f43', 'Куб'], ['#5aa9ff', 'Шар'], ['#4ade80', 'Конус']],
  camera: { alpha: -1.1, beta: 1.1, radius: 12, target: [0, .8, 0] },
  params: [{ id: 'size', label: 'Размер фигур', min: .5, max: 2, step: .05, value: 1 }],
  // Панель справа. Функция вызывается после каждого update, v — значения параметров.
  info: v => [
    { title: 'О сцене', html: '<p>Куб, шар и конус стоят на сетке. Ползунок задаёт масштаб $k$ всех трёх фигур. <b>Нажмите на формулу</b> — фигура подсветится; можно и наоборот: щёлкнуть по фигуре.</p>' },
    { title: 'Объёмы', formulas: [
      { label: 'Куб', tex: String.raw`V = a^3 = ${(v.size ** 3).toFixed(2)}`, target: 'cube', color: '#ff9f43', note: 'ребро $a = ' + v.size + '$' },
      { label: 'Шар', tex: String.raw`V = \tfrac{4}{3}\pi r^3 = ${(Math.PI / 6 * v.size ** 3).toFixed(2)}`, target: 'ball', color: '#5aa9ff', note: 'радиус $r = ' + (v.size / 2) + '$' },
      { label: 'Конус', tex: String.raw`V = \tfrac{1}{3}\pi r^2 h = ${(Math.PI / 12 * v.size ** 3).toFixed(2)}`, target: 'cone', color: '#4ade80', note: '$r = ' + (v.size / 2) + ',\\ h = ' + v.size + '$' }
    ] },
    { title: 'Подобие', html: '<p>При увеличении в $k$ раз площади растут в $k^2$, объёмы — в $k^3$.</p>' }
  ],
  // Пошаговое объяснение (кнопка «Воспроизвести»). fx — номер карточки формулы в панели справа.
  steps: v => {
    const k = v.size, f = x => x.toFixed(2);
    return [
      { t: 'Пустая сцена', d: 'Есть только сетка и оси координат. Сейчас по очереди появятся три фигуры, и для каждой мы посчитаем объём.', show: [] },
      { t: 'Куб', d: `Куб — самая простая фигура: все рёбра равны. Ребро $a = ${k}$, поэтому объём — это ребро в третьей степени.`,
        tex: String.raw`V = a^3 = ${k}^3 = ${f(k ** 3)}`, show: ['cube'], fx: 0 },
      { t: 'Шар', d: `Появляется шар. Его размер задаёт радиус $r = ${k / 2}$ (диаметр равен размеру сцены).`,
        tex: String.raw`V = \tfrac{4}{3}\pi r^3 = ${f(Math.PI / 6 * k ** 3)}`, show: ['ball'], fx: 1 },
      { t: 'Конус', d: `Конус с радиусом основания $r = ${k / 2}$ и высотой $h = ${k}$. Объём конуса втрое меньше объёма цилиндра с тем же основанием и высотой.`,
        tex: String.raw`V = \tfrac{1}{3}\pi r^2 h = ${f(Math.PI / 12 * k ** 3)}`, show: ['cone'], fx: 2 },
      { t: 'Подобие: увеличиваем в 1,6 раза', d: 'Увеличим все фигуры в $k = 1{,}6$ раза. Линейные размеры выросли в $k$ раз, площади — в $k^2$, а объёмы — в $k^3 \\approx 4{,}1$ раза.',
        tex: String.raw`\frac{V_2}{V_1} = k^3 = 1{,}6^3 \approx 4{,}1`, set: { size: 1.6 }, tween: true, dur: 5200 }
    ];
  },
  build({ B, root, mat }) {        // вызывается один раз при выборе сцены; всё создаём внутри root
    // имя меша ('cube', 'ball', 'cone') — то, что указывается в target формулы
    const mk = (m, x, c) => { m.parent = root; m.position.x = x; m.material = mat(c); return m; }, mb = B.MeshBuilder;
    const cube = mk(mb.CreateBox('cube', { size: 1 }), -2.5, '#ff9f43');
    const ball = mk(mb.CreateSphere('ball', { diameter: 1, segments: 32 }), 0, '#5aa9ff');
    const cone = mk(mb.CreateCylinder('cone', { diameterTop: 0, diameterBottom: 1, height: 1, tessellation: 48 }), 2.5, '#4ade80');
    return {
      update({ size }) {           // вызывается при каждом изменении параметров
        [cube, ball, cone].forEach(m => { m.scaling.setAll(size); m.position.y = size / 2; });
        return ['ok', `Размер ${size}: объём куба ${(size ** 3).toFixed(2)}, шара ${(Math.PI / 6 * size ** 3).toFixed(2)}, конуса ${(Math.PI / 12 * size ** 3).toFixed(2)}`];
      }
    };
  }
});
