/* ===== АНИМАЦИИ ВЗАИМОДЕЙСТВИЯ (группа «Анимации») =====
   Подключается в index.html ПОСЛЕ app.js. app.js и styles.css не меняются.
   Работает сразу для всех сцен: щелчок по объекту или по формуле → объект «подпрыгивает»,
   рядом появляется карточка-описание (подпись, формула, пояснение), в точке щелчка расходится волна;
   при наведении на объект курсор становится рукой. */
(() => {
  const css = `.anim-card{position:absolute;z-index:15;max-width:280px;padding:10px 30px 10px 12px;background:rgba(22,23,27,.95);
border:1px solid var(--line);border-left:3px solid var(--c);border-radius:10px;box-shadow:0 12px 32px #0009;color:var(--tx);font-size:13px;
opacity:0;transform:translateY(6px) scale(.96);transition:opacity .2s,transform .2s;pointer-events:none}
.anim-card.show{opacity:1;transform:none;pointer-events:auto}
.anim-card b{display:block;margin-bottom:4px;color:var(--c)}
.anim-card .t{overflow-x:auto}.anim-card .t:empty{display:none}
.anim-card small{display:block;margin-top:4px;color:var(--mut)}
.anim-card .x{position:absolute;top:4px;right:6px;font-size:16px}
.anim-ring{position:absolute;z-index:14;width:12px;height:12px;margin:-6px 0 0 -6px;border:2px solid var(--acc);border-radius:50%;
pointer-events:none;animation:animRing .55s ease-out forwards}
@keyframes animRing{to{transform:scale(5);opacity:0}}
@media(prefers-reduced-motion:reduce){.anim-card{transition:none}.anim-ring{display:none}}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrap = canvas.parentElement; if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
  const card = document.createElement('div'); card.className = 'anim-card';
  card.innerHTML = '<button class="x" aria-label="Закрыть">×</button><b></b><div class="t"></div><small></small>';
  wrap.append(card);
  let target = null;
  const off = () => { const a = canvas.getBoundingClientRect(), b = wrap.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top }; };
  const meshesOf = f => f && f.target && root ? root.getChildMeshes().filter(m => [].concat(f.target).includes(m.name)) : [];

  // «подпрыгивание» объекта: масштаб ×1.3 и обратно с отскоком
  const pop = m => { if (reduce || !m) return; scene.stopAnimation(m);
    const s = m._s0 || m.scaling.clone(); m._s0 = s;
    const a = new B.Animation('pop', 'scaling', 60, B.Animation.ANIMATIONTYPE_VECTOR3);
    a.setKeys([{ frame: 0, value: s }, { frame: 7, value: s.scale(1.3) }, { frame: 20, value: s }]);
    const e = new B.BackEase(.6); e.setEasingMode(B.EasingFunction.EASINGMODE_EASEOUT); a.setEasingFunction(e);
    scene.beginDirectAnimation(m, [a], 0, 20, false, 1, () => { delete m._s0; }); };

  const hide = () => { target = null; card.classList.remove('show'); };
  const show = (f, m) => { if (!f || !m) return hide(); target = m;
    card.style.setProperty('--c', f.color || '#ffd54a');
    card.querySelector('b').textContent = f.label || 'Объект';
    card.querySelector('.t').innerHTML = f.tex ? texS(f.tex, false) : '';
    card.querySelector('small').innerHTML = f.note ? tex(f.note) : '';
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show'); place(); };
  // карточка следует за объектом; если сцена пересоздала меш — ищем новый с тем же именем
  function place() { if (!target) return;
    if (sel < 0) return hide();
    if (target.isDisposed()) { target = meshesOf(fl[sel])[0]; if (!target) return hide(); }
    const w = engine.getRenderWidth(), h = engine.getRenderHeight(), k = canvas.clientWidth / w, o = off();
    const p = B.Vector3.Project(target.getBoundingInfo().boundingSphere.centerWorld, B.Matrix.Identity(), scene.getTransformMatrix(), cam.viewport.toGlobal(w, h));
    card.style.left = Math.max(0, Math.min(o.x + p.x * k + 18, wrap.clientWidth - card.offsetWidth - 8)) + 'px';
    card.style.top = Math.max(0, o.y + p.y * k - 24) + 'px'; }
  const ripple = (x, y) => { if (reduce) return; const r = document.createElement('span'); r.className = 'anim-ring';
    r.style.left = x + 'px'; r.style.top = y + 'px'; wrap.append(r); setTimeout(() => r.remove(), 600); };

  // щелчок по сцене: ядро уже выбрало формулу (sel), мы добавляем отклик
  scene.onPointerObservable.add(pi => { if (pi.type !== B.PointerEventTypes.POINTERTAP || !def) return;
    const o = off(); ripple(o.x + pi.event.offsetX, o.y + pi.event.offsetY);
    const m = pi.pickInfo && pi.pickInfo.hit ? pi.pickInfo.pickedMesh : null;
    if (m) pop(m); sel >= 0 && m ? show(fl[sel], m) : hide(); });
  // щелчок по формуле в панели: подпрыгивают все связанные объекты
  $('#pbody').addEventListener('click', e => { if (!e.target.closest('button.fx')) return;
    if (sel < 0) return hide(); const ms = meshesOf(fl[sel]); ms.forEach(pop); show(fl[sel], ms[0]); });
  card.querySelector('.x').onclick = () => select(-1);
  addEventListener('keydown', e => { if (e.key === 'Escape' && target) select(-1); });
  // курсор-рука над объектами (ядро отключает picking при движении, поэтому проверяем сами, не чаще 20 раз/с)
  let t0 = 0;
  canvas.addEventListener('pointermove', e => { if (e.buttons || !root || performance.now() - t0 < 50) return; t0 = performance.now();
    const r = scene.pick(e.offsetX, e.offsetY, m => m.isPickable && m.isDescendantOf(root)); canvas.style.cursor = r.hit ? 'pointer' : ''; });
  engine.onEndFrameObservable.add(place);
})();
