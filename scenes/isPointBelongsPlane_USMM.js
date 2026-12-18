(() => {
  const params = [
    { id: "px", label: "X точки P", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "py", label: "Y точки P", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "pz", label: "Z точки P", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "plx", label: "X плоскости", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "ply", label: "Y плоскости", min: -10, max: 10, step: 0.1, value: 0 },
    { id: "plz", label: "Z плоскости", min: -10, max: 10, step: 0.1, value: 0 },
    {
      id: "tiltX",
      label: "Наклон плоскости X (°)",
      min: -85,
      max: 85,
      step: 1,
      value: 25,
    },
    {
      id: "tiltZ",
      label: "Наклон плоскости Z (°)",
      min: -85,
      max: 85,
      step: 1,
      value: -15,
    },
    {
      id: "randomPlanePointExample",
      type: "button",
      label: "Случайный пример",
    },
  ];

  const coordinateParams = params.filter((p) => p.type !== "button");
  const randomParam = params.find((p) => p.type === "button");
  const TOLERANCE = 0.08;

  // нормаль плоскости по углам наклона (та же формула, что и getPlaneTransform в build)
  function planeNormal(tiltXDeg, tiltZDeg) {
    const B = BABYLON, m = B.Matrix.RotationX(B.Tools.ToRadians(tiltXDeg)).multiply(B.Matrix.RotationZ(B.Tools.ToRadians(tiltZDeg)));
    return B.Vector3.TransformNormal(new B.Vector3(0, 0, 1), m).normalize();
  }
  // всё, что нужно показать в формулах и шагах
  function calc(v) {
    const n = planeNormal(v.tiltX, v.tiltZ), p = [v.px, v.py, v.pz], p0 = [v.plx, v.ply, v.plz];
    const s = n.x * (p[0] - p0[0]) + n.y * (p[1] - p0[1]) + n.z * (p[2] - p0[2]);
    return { n, p, p0, s, belongs: Math.abs(s) <= TOLERANCE };
  }
  const f2 = x => (+x.toFixed(2)).toString().replace('.', ',').replace('-', '−');
  const f3 = x => (+x.toFixed(3)).toString().replace('.', ',').replace('-', '−');
  const pt = a => '(' + a.map(f2).join('; ') + ')';
  const vec = n => '(' + [n.x, n.y, n.z].map(f2).join('; ') + ')';

  MathSite.register({
    id: "isPointBelongsPlane",
    name: "Принадлежность точки к плоскости",
    mode: "3d",
    icon: "◪",
    legend: [
      ["#ffcc33", "Точка P"],
      ["#4ade80", "Квадратная плоскость"],
      ["#f472b6", "Нормаль плоскости"],
      ["#ffe08a", "Расстояние от P до плоскости"],
    ],
    camera: { alpha: -1.1, beta: 1.05, radius: 18, target: [0, 0, 0] },
    params: coordinateParams,
    info: v => {
      const c = calc(v);
      return [
        {
          title: "Как пользоваться",
          html: "Нажмите «Воспроизвести» — проверка будет показана по шагам. Нажмите «Случайный пример», чтобы задать случайное положение центра плоскости (X, Y, Z), углы наклона и точку P (случаи принадлежности и непринадлежности чередуются). Все параметры можно менять ползунками.",
        },
        {
          title: "Условие принадлежности",
          formulas: [
            { label: "1. Уравнение плоскости", tex: String.raw`\vec n\cdot(X-P_0)=0`, target: "squarePlane", color: "#4ade80",
              note: "плоскость проходит через точку $P_0" + pt(c.p0) + "$ перпендикулярно вектору $\\vec n$" },
            { label: "2. Нормаль по углам наклона", tex: String.raw`\vec n=(\sin\alpha\sin\beta,\ -\sin\alpha\cos\beta,\ \cos\alpha)`, target: ["squarePlane", "normalArrow"], color: "#f472b6",
              note: "$\\alpha = " + v.tiltX + "^\\circ,\\ \\beta = " + v.tiltZ + "^\\circ$ → $\\vec n \\approx " + vec(c.n) + "$" },
            { label: "3. Отклонение точки от плоскости", tex: String.raw`s=\vec n\cdot(P-P_0)`, target: ["pointP", "dist"], color: "#ffcc33",
              note: "$P" + pt(c.p) + "$, расстояние со знаком $s \\approx " + f3(c.s) + "$" },
            { label: "4. Условие принадлежности", tex: String.raw`|s|\le\varepsilon`, target: "pointP", color: c.belongs ? "#4ade80" : "#ff9f43",
              note: "$\\varepsilon = 0{,}08$. Сейчас $|s| \\approx " + f3(Math.abs(c.s)) + "$ — <b>" + (c.belongs ? "точка лежит на плоскости" : "точка не лежит на плоскости") + "</b>" },
          ],
        },
      ];
    },
    // Пошаговое объяснение (кнопка «Воспроизвести»). fx — номер карточки формулы в панели справа.
    steps: v => {
      const c = calc(v), cl = x => Math.min(10, Math.max(-10, +x.toFixed(2)));
      // демонстрация: лежащую точку уводим по нормали на 3, нележащую опускаем на плоскость
      const k = c.belongs ? 3 : -c.s;
      const away = { px: cl(v.px + k * c.n.x), py: cl(v.py + k * c.n.y), pz: cl(v.pz + k * c.n.z) };
      const c2 = calc({ ...v, ...away });
      return [
        { t: "Пустое пространство", d: "Задача: проверить, лежит ли точка $P$ на плоскости. Сначала построим плоскость и точку, затем посчитаем, на каком расстоянии от плоскости находится точка.", show: [] },
        { t: "Плоскость", d: "Плоскость задаётся точкой $P_0$ (её центр) и вектором нормали $\\vec n$ — перпендикуляром к плоскости. Точка $X$ лежит на плоскости, если вектор $P_0X$ перпендикулярен $\\vec n$, то есть их скалярное произведение равно нулю.",
          tex: String.raw`\vec n\cdot(X-P_0)=0`, show: ["squarePlane"], fx: 0 },
        { t: "Нормаль", d: `Нормаль получается поворотом вектора $(0,0,1)$ на углы наклона $\\alpha = ${v.tiltX}^\\circ$ вокруг оси X и $\\beta = ${v.tiltZ}^\\circ$ вокруг оси Z. Розовая стрелка — единичный вектор $\\vec n \\approx ${vec(c.n)}$.`,
          tex: String.raw`\vec n=(\sin\alpha\sin\beta,\ -\sin\alpha\cos\beta,\ \cos\alpha)`, show: ["normalArrow"], fx: 1 },
        { t: "Точка P", d: `Жёлтая точка $P${pt(c.p)}$. Нужно узнать, лежит ли она в плоскости.`, show: ["pointP"] },
        { t: "Отклонение s", d: `Подставляем точку в левую часть уравнения плоскости. Число $s = \\vec n\\cdot(P-P_0) \\approx ${f3(c.s)}$ — это расстояние от $P$ до плоскости со знаком: «плюс» — со стороны нормали, «минус» — с противоположной (жёлтый отрезок).`,
          tex: String.raw`s=\vec n\cdot(P-P_0)\approx ${f3(c.s)}`, show: ["dist"], fx: 2 },
        { t: c.belongs ? "Вывод: точка лежит на плоскости" : "Вывод: точка не лежит на плоскости", d: `Из-за ошибок округления сравниваем с малым допуском $\\varepsilon = 0{,}08$: $|s| \\approx ${f3(Math.abs(c.s))}$ ` + (c.belongs ? 'не больше $\\varepsilon$ — точка принадлежит плоскости.' : 'больше $\\varepsilon$ — точка не принадлежит плоскости.'),
          tex: String.raw`|s|\le\varepsilon\ \Rightarrow\ \text{${c.belongs ? 'лежит' : 'не лежит'}}`, fx: 3 },
        { t: c.belongs ? "Уводим точку от плоскости" : "Опускаем точку на плоскость", d: (c.belongs ? 'Сдвинем $P$ вдоль нормали на $3$ единицы. ' : 'Сдвинем $P$ вдоль нормали на $-s$. ') + `Теперь $s \\approx ${f3(c2.s)}$ — точка ` + (c2.belongs ? 'лежит на плоскости.' : 'не лежит на плоскости.'),
          set: away, tween: true, dur: 5400 }
      ];
    },
    build({ B, scene, root, mat }) {
      const pointP = B.MeshBuilder.CreateSphere(
        "pointP",
        { diameter: 0.48, segments: 20 },
        scene,
      );
      pointP.parent = root;
      pointP.material = mat("#ffcc33");

      // нормаль плоскости и отрезок от точки P до плоскости (для пошагового объяснения)
      // отрезок-трубка p→q: обновляется на месте (толще, чем линия в 1 пиксель)
      const tubePath = (p, q) => q.subtract(p).lengthSquared() < 1e-8 ? [p, p.add(new B.Vector3(0, 1e-3, 0))] : [p, q];
      const tube = (name, color, r) => {
        const m = B.MeshBuilder.CreateTube(name, { path: [B.Vector3.Zero(), new B.Vector3(0, 1, 0)], radius: r, updatable: true }, scene);
        m.parent = root; m.material = mat(color, 1, true); m.isPickable = false; return m;
      };
      const setTube = (m, r, p, q) => B.MeshBuilder.CreateTube(null, { path: tubePath(p, q), radius: r, instance: m }, scene);
      const normalArrow = tube("normalArrow", "#f472b6", 0.04);
      const dist = tube("dist", "#ffe08a", 0.04);

      const planeSize = 12;
      const squarePlane = B.MeshBuilder.CreatePlane(
        "squarePlane",
        { size: planeSize },
        scene,
      );
      squarePlane.parent = root;
      const planeMat = new B.StandardMaterial("squarePlaneMat", scene);
      planeMat.diffuseColor = B.Color3.FromHexString("#4ade80");
      planeMat.emissiveColor = B.Color3.FromHexString("#166534");
      planeMat.alpha = 0.35;
      planeMat.backFaceCulling = false;
      squarePlane.material = planeMat;

      function getPlaneTransform(tiltXDeg, tiltZDeg) {
        const rx = B.Tools.ToRadians(tiltXDeg);
        const rz = B.Tools.ToRadians(tiltZDeg);

        const rotMatrix = B.Matrix.RotationX(rx).multiply(
          B.Matrix.RotationZ(rz),
        );
        const normal = B.Vector3.TransformNormal(
          new B.Vector3(0, 0, 1),
          rotMatrix,
        ).normalize();
        const uAxis = B.Vector3.TransformNormal(
          new B.Vector3(1, 0, 0),
          rotMatrix,
        ).normalize();
        const vAxis = B.Vector3.Cross(normal, uAxis).normalize();

        return { normal, uAxis, vAxis, rotMatrix };
      }

      function evaluate(values) {
        const p = new B.Vector3(values.px, values.py, values.pz);
        const p0 = new B.Vector3(values.plx, values.ply, values.plz);

        pointP.position.copyFrom(p);

        const { normal, rotMatrix } = getPlaneTransform(
          values.tiltX,
          values.tiltZ,
        );
        squarePlane.position.copyFrom(p0);
        squarePlane.rotationQuaternion =
          B.Quaternion.FromRotationMatrix(rotMatrix);

        const signedValue = B.Vector3.Dot(normal, p.subtract(p0));
        setTube(normalArrow, 0.04, p0.clone(), p0.add(normal.scale(3)));
        setTube(dist, 0.04, p.clone(), p.subtract(normal.scale(signedValue)));
        const dCoeff = -B.Vector3.Dot(normal, p0);
        const belongs = Math.abs(signedValue) <= TOLERANCE;

        const eq =
          `${normal.x.toFixed(2)}x + ` +
          `${normal.y.toFixed(2)}y + ` +
          `${normal.z.toFixed(2)}z + ` +
          `${dCoeff.toFixed(2)} = 0`;

        if (belongs) {
          return [
            "ok",
            `Точка P лежит на плоскости (${eq}; отклонение ${Math.abs(signedValue).toFixed(3)}).`,
          ];
        }
        return [
          "warn",
          `Точка P не лежит на плоскости (${eq}; отклонение ${Math.abs(signedValue).toFixed(3)}).`,
        ];
      }

      let nextOnPlane = true;

      function randStep(min, max, step) {
        const steps = Math.round((max - min) / step);
        const val = min + Math.floor(Math.random() * (steps + 1)) * step;
        return Math.max(min, Math.min(max, Number(val.toFixed(2))));
      }

      function generateRandomCase() {
        const plx = randStep(-4, 4, 0.5);
        const ply = randStep(-4, 4, 0.5);
        const plz = randStep(-4, 4, 0.5);
        const tiltX = randStep(-65, 65, 5);
        const tiltZ = randStep(-65, 65, 5);

        const p0 = new B.Vector3(plx, ply, plz);
        const { normal, uAxis, vAxis } = getPlaneTransform(tiltX, tiltZ);

        const u = randStep(-4, 4, 0.5);
        const v = randStep(-4, 4, 0.5);
        const offset = nextOnPlane
          ? 0
          : (Math.random() < 0.5 ? -1 : 1) * randStep(1.5, 4.5, 0.5);

        let p = p0
          .add(uAxis.scale(u))
          .add(vAxis.scale(v))
          .add(normal.scale(offset));

        p = new B.Vector3(
          Math.max(-10, Math.min(10, Number(p.x.toFixed(2)))),
          Math.max(-10, Math.min(10, Number(p.y.toFixed(2)))),
          Math.max(-10, Math.min(10, Number(p.z.toFixed(2)))),
        );

        const nextValues = {
          px: p.x,
          py: p.y,
          pz: p.z,
          plx,
          ply,
          plz,
          tiltX,
          tiltZ,
        };

        for (const { id } of coordinateParams) {
          const input = document.querySelector(`input[data-id="${id}"]`);
          if (input) {
            input.value = String(nextValues[id]);
            input.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }

        nextOnPlane = !nextOnPlane;
      }

      const randomBtn = document.createElement("button");
      randomBtn.id = randomParam.id;
      randomBtn.type = "button";
      randomBtn.textContent = randomParam.label;
      randomBtn.className = "btn primary";
      randomBtn.onclick = generateRandomCase;
      const slidersContainer = document.getElementById("sliders");
      if (slidersContainer) slidersContainer.append(randomBtn);

      return {
        update(values) {
          return evaluate(values);
        },
        run(values) {
          return evaluate(values)[1];
        },
        reset() {
          nextOnPlane = true;
        },
        dispose() {
          randomBtn.onclick = null;
          randomBtn.remove();
          planeMat.dispose();
          normalArrow.dispose();
          dist.dispose();
          if (pointP.material) pointP.material.dispose();
          squarePlane.dispose();
          pointP.dispose();
        },
      };
    },
  });
})();
