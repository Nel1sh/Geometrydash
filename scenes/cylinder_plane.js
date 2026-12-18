
MathSite.register({
    id: 'cylinder_plane',
    name: 'Пересечение цилиндра и плоскости',
    mode: '3d',
    icon: '⬭',

    legend: [
        ['#5aa9ff', 'Цилиндр'],
        ['#ff9f43', 'Плоскость'],
        ['#4ade80', 'Эллипс пересечения']
    ],

    camera: {
        alpha: -1.1,
        beta: 1.2,
        radius: 20,
        target: [0, 0, 0]
    },

    // Параметры, которыми можно управлять
    params: [
        {
            id: 'R',
            label: 'Радиус цилиндра',
            min: 0.5,
            max: 2.5,
            step: 0.1,
            value: 1.5
        },
        {
            id: 'th',
            label: 'Наклон плоскости',
            min: 0,
            max: 80,
            step: 1,
            value: 35,
            unit: '°'
        }
    ],

    // Математические пояснения
    info: v => [
        {
            title: 'Теория',
            html:
                '<p>Цилиндр задаётся уравнением ' +
                '$x^2+z^2=R^2$. Наклонная плоскость ' +
                '$y=x\\tan\\theta$ пересекает его по эллипсу.</p>' +
                '<p>Изменяйте радиус и угол наклона, ' +
                'чтобы наблюдать изменение сечения.</p>'
        },

        {
            title: 'Математические формулы',
            formulas: [
                {
                    label: 'Уравнение цилиндра',
                    tex: String.raw`x^2+z^2=R^2`,
                    target: 'cyl',
                    color: '#5aa9ff',
                    note: 'Радиус R = ' + v.R
                },
                {
                    label: 'Уравнение плоскости',
                    tex: String.raw`y=x\tan\theta`,
                    target: 'pl',
                    color: '#ff9f43',
                    note: 'Угол наклона θ = ' + v.th + '°'
                },
                {
                    label: 'Эллипс пересечения',
                    tex: String.raw`\frac{u^2}{a^2}+\frac{w^2}{b^2}=1`,
                    target: 'ring',
                    color: '#4ade80',
                    note: 'a = ' +
                        (v.R / Math.cos(v.th * Math.PI / 180)).toFixed(2) +
                        ', b = ' + v.R
                },
                {
                    label: 'Полуоси эллипса',
                    tex: String.raw`a=\frac{R}{\cos\theta},\quad b=R`,
                    target: 'ring',
                    color: '#4ade80',
                    note: 'a = ' +
                        (v.R / Math.cos(v.th * Math.PI / 180)).toFixed(2) +
                        ', b = ' + v.R
                },
                {
                    label: 'Параметрические уравнения',
                    tex: String.raw`\begin{cases}
                    x=R\cos t\\
                    y=R\tan\theta\cos t\\
                    z=R\sin t
                    \end{cases}`,
                    target: 'ring',
                    color: '#4ade80',
                    note: 'параметр t от 0 до 2π обходит всю кривую'
                }
            ]
        }
    ],

    // Пошаговое объяснение (кнопка «Воспроизвести»). fx — номер карточки формулы в панели справа.
    steps: v => {
        const t = v.th * Math.PI / 180, a = v.R / Math.cos(t), f = x => x.toFixed(2);
        return [
            { t: 'Пустое пространство', d: 'Есть только сетка и оси: X — красная, Y — зелёная (вертикаль), Z — синяя. Сейчас по очереди появятся цилиндр, плоскость и линия их пересечения.', show: [] },
            { t: 'Цилиндр', d: `Цилиндр — вертикальная труба вокруг оси Y. Каждая его точка находится на одном и том же расстоянии $R = ${v.R}$ от оси, поэтому в горизонтальном сечении получается окружность $x^2 + z^2 = R^2$.`,
              tex: String.raw`x^2+z^2=R^2`, show: ['cyl'], fx: 0, cam: { alpha: -1.1, beta: 1.2, radius: 13 } },
            { t: 'Наклонная плоскость', d: `Теперь плоскость, которая проходит через начало координат и наклонена на угол $\\theta = ${v.th}^\\circ$ к горизонту. Её уравнение связывает высоту с $x$: $y = x\\tan\\theta$.`,
              tex: String.raw`y=x\tan\theta`, show: ['pl'], fx: 1 },
            { t: 'Линия пересечения', d: 'Плоскость «разрезает» цилиндр. Точки, принадлежащие сразу обеим поверхностям, образуют замкнутую зелёную линию — это эллипс.',
              tex: String.raw`\frac{u^2}{a^2}+\frac{w^2}{b^2}=1`, show: ['ring'], fx: 2, cam: { alpha: -.8, beta: 1.05, radius: 8 } },
            { t: 'Полуоси эллипса', d: `Малая полуось равна радиусу цилиндра: $b = R = ${v.R}$. Большая лежит в наклонном направлении и длиннее в $1/\\cos\\theta$ раз: $a = ${f(a)}$.`,
              tex: String.raw`a=\frac{R}{\cos\theta}=\frac{${v.R}}{\cos ${v.th}^\circ}=${f(a)},\quad b=R=${v.R}`, fx: 3 },
            { t: 'Параметрическая запись', d: 'Чтобы построить кривую по точкам, берём точку на окружности основания $(R\\cos t,\\ R\\sin t)$ и поднимаем её на высоту плоскости $y = x\\tan\\theta$. Так программа и рисует зелёную линию.',
              tex: String.raw`\begin{cases}x=R\cos t\\y=R\tan\theta\cos t\\z=R\sin t\end{cases}`, fx: 4 },
            { t: 'Увеличиваем наклон', d: 'Поднимем наклон плоскости до $\\theta = 70^\\circ$: чем круче плоскость, тем сильнее вытягивается эллипс ($a \\to \\infty$ при $\\theta \\to 90^\\circ$). А при $\\theta = 0$ получилась бы обычная окружность радиуса $R$.',
              set: { th: 70 }, tween: true, dur: 6000 }
        ];
    },

    // Создание 3D-объектов
    build({ B, scene, root, mat }) {

        const V3 = (x, y, z) =>
            new B.Vector3(x, y, z);

        // Создаём цилиндр
        const cyl = B.MeshBuilder.CreateCylinder(
            'cyl',
            {
                diameter: 1,
                height: 30,
                tessellation: 96
            },
            scene
        );

        // Создаём плоскость
        const pl = B.MeshBuilder.CreatePlane(
            'pl',
            {
                size: 32,
                sideOrientation: B.Mesh.DOUBLESIDE
            },
            scene
        );

        // Помещаем объекты в корневой узел
        cyl.parent = root;
        pl.parent = root;

        // Назначаем цвета и прозрачность
        cyl.material = mat('#5aa9ff', 0.35);
        pl.material = mat('#ff9f43', 0.4);

        let ring = null;

        return {

            // Обновление сцены при изменении параметров
            update({ R, th }) {

                const t = th * Math.PI / 180;

                // Изменяем радиус цилиндра
                cyl.scaling.set(2 * R, 1, 2 * R);

                // Наклоняем плоскость
                pl.lookAt(
                    V3(-Math.sin(t), Math.cos(t), 0)
                );

                // Удаляем старый эллипс
                if (ring) {
                    ring.dispose();
                    ring = null;
                }

                // Строим точки линии пересечения
                const path = [];

                for (let i = 0; i <= 192; i++) {

                    const a = i / 192 * 2 * Math.PI;

                    const x = R * Math.cos(a);
                    const y = R * Math.tan(t) * Math.cos(a);
                    const z = R * Math.sin(a);

                    path.push(V3(x, y, z));
                }

                // Создаём эллипс в 3D
                ring = B.MeshBuilder.CreateTube(
                    'ring',
                    {
                        path: path,
                        radius: 0.04
                    },
                    scene
                );

                ring.parent = root;
                ring.material = mat('#4ade80', 1, true);

                return [
                    'ok',
                    'Полуоси эллипса: a = ' +
                    (R / Math.cos(t)).toFixed(2) +
                    ', b = ' + R.toFixed(2)
                ];
            },

            // Очистка объектов
            dispose() {
                if (ring) {
                    ring.dispose();
                    ring = null;
                }
            }
        };
    }
});
