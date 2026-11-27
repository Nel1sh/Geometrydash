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
  info: [
    { title: 'О сцене', html: '<p>Куб, шар и конус стоят на сетке. Ползунок задаёт масштаб <code>k</code> всех трёх фигур.</p>' },
    { title: 'Формулы', html: '<ul><li>Куб: <code>V = a³</code>, <code>S = 6a²</code></li><li>Шар: <code>V = 4/3·π·r³</code></li><li>Конус: <code>V = 1/3·π·r²·h</code></li></ul><p>При увеличении в k раз площади растут в k², объёмы — в k³.</p>' }
  ],
  build({ B, root, mat }) {        // вызывается один раз при выборе сцены; всё создаём внутри root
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
