
MathSite.register({
  id: 'cylinder_plane',
  name: 'Пересечение цилиндра и конуса плоскостью',
  mode: '3d',
  icon: '⬭',

  legend: [
    ['#5aa9ff', 'Цилиндр / конус'],
    ['#ff9f43', 'Секущая плоскость'],
    ['#4ade80', 'Линия пересечения']
  ],

  camera: {
    alpha: -1.1,
    beta: 1.15,
    radius: 13,
    target: [0, 0, 0]
  },

  // Первый параметр — радиус.
  // Именно его анимирует кнопка «Воспроизвести» в app.js.
  params: [
    {
      id: 'R',
      label: 'Радиус / размер основания',
      min: 0.6,
      max: 2.2,
      step: 0.05,
      value: 1.4
    },
    {
      id: 'shape',
      label: 'Фигура: 0 — цилиндр, 1 — конус',
      min: 0,
      max: 1,
      step: 1,
      value: 0
    },
    {
      id: 'section',
      label: 'Сечение конуса: 0 — окружность, 1 — эллипс, 2 — парабола, 3 — гипербола',
      min: 0,
      max: 3,
      step: 1,
      value: 1
    },
    {
      id: 'th',
      label: 'Наклон плоскости цилиндра',
      min: 0,
      max: 75,
      step: 1,
      value: 30,
      unit: '°'
    }
  ],

  info: v => {
    if (v.shape < 0.5) {
      const angle = v.th * Math.PI / 180;

      return [
        {
          title: 'Режим: цилиндр',
          html: '<p>Цилиндр пересекается наклонной плоскостью. Результатом является эллипс. При угле 0° получается окружность.</p>'
        },
        {
          title: 'Формулы цилиндра',
          formulas: [
            {
              label: 'Цилиндр',
              tex: String.raw`x^2+z^2=R^2`,
              target: 'cylinder',
              color: '#5aa9ff',
              note: 'R = ' + v.R.toFixed(2)
            },
            {
              label: 'Секущая плоскость',
              tex: String.raw`y=x\tan\theta`,
              target: 'plane',
              color: '#ff9f43',
              note: 'θ = ' + v.th + '°'
            },
            {
              label: 'Эллипс пересечения',
              tex: String.raw`\frac{u^2}{a^2}+\frac{w^2}{b^2}=1`,
              target: 'sectionCurve',
              color: '#4ade80'
            },
            {
              label: 'Полуоси',
              tex: String.raw`a=\frac{R}{\cos\theta},\quad b=R`,
              note: 'a = ' +
                (v.R / Math.cos(angle)).toFixed(2) +
                ', b = ' + v.R.toFixed(2)
            },
            {
              label: 'Параметрические уравнения',
              tex: String.raw`x=R\cos t,\quad y=R\tan\theta\cos t,\quad z=R\sin t`
            }
          ]
        }
      ];
    }

    const names = [
      'Окружность',
      'Эллипс',
      'Парабола',
      'Гипербола'
    ];

    const eqs = [
      String.raw`(x-h)^2+(y-k)^2=r^2`,
      String.raw`\frac{(x-h)^2}{a^2}+\frac{(y-k)^2}{b^2}=1`,
      String.raw`(x-h)^2=4p(y-k)`,
      String.raw`\frac{(x-h)^2}{a^2}-\frac{(y-k)^2}{b^2}=1`
    ];

    const explain = [
      'Плоскость параллельна основанию конуса.',
      'Плоскость наклонена к основанию и пересекает одну половину конуса.',
      'Плоскость параллельна образующей конуса.',
      'Плоскость пересекает обе половины двойного конуса.'
    ];

    return [
      {
        title: 'Режим: конус',
        html:
          '<p>Показан один цельный двойной круговой конус. Он необходим для правильного построения гиперболы.</p>' +
          '<p><b>Выбрано сечение:</b> ' +
          names[v.section] + '. ' + explain[v.section] + '</p>'
      },
      {
        title: 'Уравнения конуса и плоскости',
        formulas: [
          {
            label: 'Двойной круговой конус',
            tex: String.raw`x^2+z^2=y^2`,
            target: 'cone',
            color: '#5aa9ff'
          },
          {
            label: 'Секущая плоскость',
            tex: String.raw`y=mx+c`,
            target: 'plane',
            color: '#ff9f43'
          }
        ]
      },
      {
        title: 'Конические сечения',
        formulas: [
          {
            label: '1. Окружность',
            tex: eqs[0],
            target: 'sectionCurve',
            color: '#facc15'
          },
          {
            label: '2. Эллипс',
            tex: eqs[1],
            target: 'sectionCurve',
            color: '#4ade80'
          },
          {
            label: '3. Парабола',
            tex: eqs[2],
            target: 'sectionCurve',
            color: '#ff9f43'
          },
          {
            label: '4. Гипербола',
            tex: eqs[3],
            target: ['sectionCurve', 'sectionCurve2'],
            color: '#4ade80'
          }
        ]
      }
    ];
  },

  build({ B, scene, root, mat }) {

    const V = (x, y, z) => new B.Vector3(x, y, z);

    // =====================================
    // 1. ЦИЛИНДР
    // =====================================

    const cylinder = B.MeshBuilder.CreateCylinder(
      'cylinder',
      {
        height: 6,
        diameter: 2,
        tessellation: 96
      },
      scene
    );

    cylinder.parent = root;
    cylinder.material = mat('#5aa9ff', 0.32);

    // =====================================
    // 2. ОДИН ЦЕЛЬНЫЙ ДВОЙНОЙ КОНУС
    // =====================================

    function makeDoubleCone() {

      const mesh = new B.Mesh('cone', scene);

      const positions = [];
      const indices = [];
      const normals = [];
      const uvs = [];

      const rows = 50;
      const sides = 96;
      const halfHeight = 3;
      const slope = 0.85;

      for (let j = 0; j <= rows; j++) {

        const y = -halfHeight +
          (2 * halfHeight * j / rows);

        const r = Math.abs(y) * slope;

        for (let i = 0; i <= sides; i++) {

          const t = 2 * Math.PI * i / sides;

          positions.push(
            r * Math.cos(t),
            y,
            r * Math.sin(t)
          );

          uvs.push(i / sides, j / rows);
        }
      }

      for (let j = 0; j < rows; j++) {

        for (let i = 0; i < sides; i++) {

          const a = j * (sides + 1) + i;
          const b = a + sides + 1;

          indices.push(
            a, b, a + 1,
            a + 1, b, b + 1
          );
        }
      }

      B.VertexData.ComputeNormals(
        positions,
        indices,
        normals
      );

      const data = new B.VertexData();

      data.positions = positions;
      data.indices = indices;
      data.normals = normals;
      data.uvs = uvs;

      data.applyToMesh(mesh, true);

      mesh.parent = root;
      mesh.material = mat('#5aa9ff', 0.32);
      mesh.isPickable = true;

      return mesh;
    }

    const cone = makeDoubleCone();

    // =====================================
    // 3. СЕКУЩАЯ ПЛОСКОСТЬ
    // =====================================

    const plane = B.MeshBuilder.CreatePlane(
      'plane',
      {
        size: 16,
        sideOrientation: B.Mesh.DOUBLESIDE
      },
      scene
    );

    plane.parent = root;
    plane.material = mat('#ff9f43', 0.28);

    // =====================================
    // 4. ЛИНИИ ПЕРЕСЕЧЕНИЯ
    // =====================================

    let curve = null;
    let curve2 = null;

    function clearCurves() {

      if (curve) {
        curve.dispose();
        curve = null;
      }

      if (curve2) {
        curve2.dispose();
        curve2 = null;
      }
    }

    function makeCurve(name, points, color) {

      if (!points || points.length < 2) {
        return null;
      }

      const m = B.MeshBuilder.CreateTube(
        name,
        {
          path: points,
          radius: 0.035,
          updatable: false
        },
        scene
      );

      m.parent = root;
      m.material = mat(color, 1, true);
      m.isPickable = true;

      return m;
    }

    // =====================================
    // 6. ОБНОВЛЕНИЕ СЦЕНЫ
    // =====================================

    return {

      update({ R, shape, section, th }) {

        clearCurves();

        const isCylinder = shape < 0.5;

        cylinder.setEnabled(isCylinder);
        cone.setEnabled(!isCylinder);

        // =================================
        // РЕЖИМ ЦИЛИНДРА
        // =================================

        if (isCylinder) {

          const radius = R;

          cylinder.scaling.x = radius;
          cylinder.scaling.z = radius;
          cylinder.scaling.y = 1;

          const angle = th * Math.PI / 180;

          const normal = V(
            -Math.sin(angle),
            Math.cos(angle),
            0
          );

          plane.position.set(0, 0, 0);
          plane.lookAt(plane.position.add(normal));

          const pts = [];

          for (let i = 0; i <= 240; i++) {

            const t = 2 * Math.PI * i / 240;

            const x = radius * Math.cos(t);
            const z = radius * Math.sin(t);
            const y = x * Math.tan(angle);

            pts.push(V(x, y, z));
          }

          curve = makeCurve(
            'sectionCurve',
            pts,
            '#4ade80'
          );

          return [
            'ok',
            'Цилиндр: построено эллиптическое сечение. Радиус = ' +
            radius.toFixed(2) +
            ', угол = ' + th + '°'
          ];
        }

        // =================================
        // РЕЖИМ КОНУСА
        // =================================

        // Уравнение конуса:
        // x² + z² = (k*y)²
        //
        // Уравнение плоскости:
        // y = m*x + c

        const coneScale = R / 1.4;

        cone.scaling.set(
          coneScale,
          1,
          coneScale
        );

        const slope = 0.85 * coneScale;
        const c = 1.25;

        // 0 — окружность
        // 1 — эллипс
        // 2 — парабола
        // 3 — гипербола

        const mValues = [
          0,
          0.65 / slope,
          1 / slope,
          1.45 / slope
        ];

        const m = mValues[Math.round(section)];

        const normal = V(-m, 1, 0);

        plane.position.set(0, c, 0);
        plane.lookAt(plane.position.add(normal));

        const A = 1 - slope * slope * m * m;

        const x0 = slope * slope * m * c / A;

        const points1 = [];
        const points2 = [];

        // =================================
        // ОКРУЖНОСТЬ И ЭЛЛИПС
        // =================================

        if (section === 0 || section === 1) {

          const semiX = Math.abs(slope * c / A);

          const semiZ = Math.abs(
            slope * c / Math.sqrt(A)
          );

          for (let i = 0; i <= 240; i++) {

            const t = 2 * Math.PI * i / 240;

            const x = x0 + semiX * Math.cos(t);
            const z = semiZ * Math.sin(t);
            const y = m * x + c;

            points1.push(V(x, y, z));
          }

          curve = makeCurve(
            'sectionCurve',
            points1,
            section === 0 ? '#facc15' : '#4ade80'
          );
        }

        // =================================
        // ПАРАБОЛА
        // =================================

        else if (section === 2) {

          for (let i = 0; i <= 240; i++) {

            const z = -3.2 + 6.4 * i / 240;

            const x = (
              z * z - slope * slope * c * c
            ) / (
              2 * slope * slope * m * c
            );

            const y = m * x + c;

            points1.push(V(x, y, z));
          }

          curve = makeCurve(
            'sectionCurve',
            points1,
            '#ff9f43'
          );
        }

        // =================================
        // ГИПЕРБОЛА
        // =================================

        else {

          const D = -A;

          const semiX = Math.abs(slope * c / D);

          const semiZ = Math.abs(
            slope * c / Math.sqrt(D)
          );

          for (let i = 0; i <= 180; i++) {

            const t = -1.35 + 2.7 * i / 180;

            const z = semiZ * Math.sinh(t);
            const dx = semiX * Math.cosh(t);

            const x1 = x0 + dx;
            const x2 = x0 - dx;

            points1.push(
              V(x1, m * x1 + c, z)
            );

            points2.push(
              V(x2, m * x2 + c, z)
            );
          }

          curve = makeCurve(
            'sectionCurve',
            points1,
            '#4ade80'
          );

          curve2 = makeCurve(
            'sectionCurve2',
            points2,
            '#4ade80'
          );
        }

        const names = [
          'окружность',
          'эллипс',
          'парабола',
          'гипербола'
        ];

        return [
          'ok',
          'Конус: построено сечение «' +
          names[Math.round(section)] + '»'
        ];
      },

      dispose() {
        clearCurves();
      }
    };
  }
});
