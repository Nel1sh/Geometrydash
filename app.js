/* ===== ЯДРО САЙТА =====
   Группам менять этот файл не нужно: свою сцену добавляйте файлом в scenes/ (см. документацию).
   Один Engine / Scene / камера / сетка на весь сайт; при смене сцены удаляется только её root. */
const B = BABYLON, $ = s => document.querySelector(s), V3 = (x, y, z) => new B.Vector3(x, y, z), rad = Math.PI / 180;

/* ---------- общая 3D-сцена ---------- */
const canvas = $('#c'), engine = new B.Engine(canvas, true, { stencil: true }), scene = new B.Scene(engine);
scene.clearColor = new B.Color4(.03, .03, .04, 1); scene.skipPointerMovePicking = true;
const cam = new B.ArcRotateCamera('cam', -1.1, 1.1, 12, V3(0, 0, 0), scene);
cam.lowerRadiusLimit = 1.5; cam.upperRadiusLimit = 40; cam.minZ = .1;
cam.wheelDeltaPercentage = .01; // зум пропорционален расстоянию: плавно и вблизи, и вдали
new B.HemisphericLight('h', V3(.3, 1, -.5), scene).intensity = .8;
new B.DirectionalLight('d', V3(-1, -2, 1), scene).intensity = .5;

const GRID_DROP = 1; // сетка чуть ниже плоскости осей, чтобы линии не мерцали (z-fighting)
const G = []; for (let i = -20; i <= 20; i++) G.push([V3(i, 0, -20), V3(i, 0, 20)], [V3(-20, 0, i), V3(20, 0, i)]);
const grid = B.MeshBuilder.CreateLineSystem('grid', { lines: G }, scene); grid.color = new B.Color3(.3, .3, .34); grid.alpha = .6;
const axes = [[V3(5, 0, 0), '#ff4d4d'], [V3(0, 5, 0), '#4dff66'], [V3(0, 0, 5), '#66a3ff']].map(([p, c]) => {
  const l = B.MeshBuilder.CreateLines('ax', { points: [V3(0, 0, 0), p] }, scene); l.color = B.Color3.FromHexString(c); return l; });

/* Подписи осей X, Y, Z и начала координат O — общие для всех сцен (в файлах сцен их рисовать не нужно).
   Буквы с тёмной обводкой читаются и на тёмном, и на светлом фоне; всегда повёрнуты к камере. */
const axLabels = [['X', '#ff4d4d', V3(5.5, 0, 0)], ['Y', '#4dff66', V3(0, 5.5, 0)], ['Z', '#66a3ff', V3(0, 0, 5.5)], ['O', '#ffffff', V3(-.3, -.3, 0)]].map(([t, c, p]) => {
  const tx = new B.DynamicTexture('axt' + t, { width: 128, height: 128 }, scene, true), g = tx.getContext();
  tx.hasAlpha = true; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(t, 64, 70); g.fillStyle = c; g.fillText(t, 64, 70); tx.update();
  const m = new B.StandardMaterial('axm' + t, scene); m.emissiveTexture = tx; m.opacityTexture = tx; m.disableLighting = true; m.backFaceCulling = false;
  const pl = B.MeshBuilder.CreatePlane('axlbl', { size: .8 }, scene); pl.material = m; pl.position = p; pl.billboardMode = B.Mesh.BILLBOARDMODE_ALL; pl.isPickable = false; return pl; });

grid.isPickable = false; axes.forEach(a => a.isPickable = false);

/** Материал для сцен: mat('#ff9f43'), mat(цвет, прозрачность), mat(цвет, 1, true) — плоский без освещения */
const mat = (c, a = 1, flat = false) => {
  const col = typeof c === 'string' ? B.Color3.FromHexString(c) : c, m = new B.StandardMaterial('m', scene);
  m.diffuseColor = col; m.specularColor = new B.Color3(.4, .4, .4); m.alpha = a; m.backFaceCulling = false;
  if (flat) { m.disableLighting = true; m.emissiveColor = col; } else m.emissiveColor = col.scale(.2);
  return m;
};

/* ---------- консоль ---------- */
const logEl = $('#clog'), hist = []; let hi = 0;
const log = (t, k = '') => { const d = document.createElement('div'); d.className = 'ln ' + k; d.textContent = t; logEl.append(d); logEl.scrollTop = logEl.scrollHeight;
  if ((k === 'warn' || k === 'err') && !$('#console').classList.contains('open')) $('#conBtn').classList.add('dot'); };

/* ---------- состояние ---------- */
const scenes = MathSite.scenes.filter((s, i, a) => s.id && s.name && /^[23]d$/.test(s.mode) && typeof s.build === 'function' && a.findIndex(x => x.id === s.id) === i);
let def, inst = {}, root, ctx, mode = '3d', vals = {}, zoom2 = 6, pan = [0, 0], visible = false, playing = false, lastKind = '', sel = -1, fl = [], lit = [];

/* ---------- камера: 3D — орбитальная, 2D — ортографическая (двигается только по XY, ось Z заблокирована) ---------- */
const ortho = () => { if (mode !== '2d') return; const a = canvas.clientWidth / canvas.clientHeight;
  cam.orthoLeft = pan[0] - zoom2 * a; cam.orthoRight = pan[0] + zoom2 * a; cam.orthoTop = pan[1] + zoom2; cam.orthoBottom = pan[1] - zoom2; };
const applyVis = () => { const is2 = mode === '2d';
  grid.setEnabled($('#chkGrid').checked); axes.forEach((a, i) => a.setEnabled($('#chkAxes').checked && !(is2 && i === 2)));
  axLabels.forEach((l, i) => l.setEnabled($('#chkAxes').checked && !(is2 && i === 2)));
  cam.useAutoRotationBehavior = $('#chkRot').checked && !is2; if (cam.autoRotationBehavior) cam.autoRotationBehavior.idleRotationSpeed = .4;
};
const resetCam = () => { const v = def.camera || {}; cam.target = V3(0, 0, 0);
  if (mode === '2d') { cam.alpha = -Math.PI / 2; cam.beta = Math.PI / 2; cam.radius = 10; zoom2 = v.zoom || 6; pan = [...(v.pan || [0, 0])]; ortho(); }
  else { cam.target = V3(...(v.target || [0, 0, 0])); cam.alpha = v.alpha ?? -1.1; cam.beta = v.beta ?? 1.1; cam.radius = v.radius ?? 12; }
  return ['ok', 'камера сброшена']; };
function setMode(m) { mode = m; $('#seg').dataset.m = m; document.body.dataset.mode = m; // элементы с data-only="2d|3d" показываются только в своём режиме
  document.querySelectorAll('#seg button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  cam.detachControl(); cam.mode = m === '2d' ? B.Camera.ORTHOGRAPHIC_CAMERA : B.Camera.PERSPECTIVE_CAMERA;
  if (m === '3d') cam.attachControl(canvas, true);
  grid.rotation.x = m === '2d' ? Math.PI / 2 : 0; grid.position.set(0, m === '2d' ? 0 : (def.floor || 0) - GRID_DROP, m === '2d' ? .05 : 0); applyVis(); }
canvas.addEventListener('pointermove', e => { if (mode !== '2d' || !e.buttons) return; const k = 2 * zoom2 / canvas.clientHeight; pan[0] -= e.movementX * k; pan[1] += e.movementY * k; ortho(); });
canvas.addEventListener('wheel', e => { e.preventDefault(); /* колесо над сценой не прокручивает страницу */ if (mode !== '2d') return; zoom2 = Math.min(40, Math.max(1, zoom2 * (e.deltaY > 0 ? 1.1 : .9))); ortho(); }, { passive: false });

/* ---------- загрузка сцены ---------- */
function show(r) { const m = $('#msg');
  if (!r) { m.hidden = true; lastKind = ''; return; }
  m.hidden = false; m.className = 'callout ' + r[0]; m.innerHTML = `<i>${r[0] === 'ok' ? 'ⓘ' : '⚠'}</i> ${r[1]}`;
  if (r[0] !== lastKind && r[0] !== 'ok') log(r[1], r[0]); lastKind = r[0]; }
const update = () => { try { show(inst.update && inst.update(vals)); } catch (e) { show(['err', 'Ошибка update: ' + e.message]); log('update: ' + e.message, 'err'); }
  if (typeof def.info === 'function') renderPanel(); applyHl(); };
const buildSliders = () => { $('#sliders').innerHTML = (def.params || []).map(p => `<label>${p.label} <b id="v_${p.id}">${vals[p.id]}${p.unit || ''}</b><input type="range" min="${p.min}" max="${p.max}" step="${p.step || 1}" value="${vals[p.id]}" data-id="${p.id}"></label>`).join(''); };
const setP = (id, v, quiet) => { const p = def.params.find(q => q.id === id), b = $('#v_' + id); vals[id] = +v; $(`input[data-id="${id}"]`).value = v; b.textContent = (+v) + (p.unit || '');
  if (!quiet) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } };
const renderMenu = () => { $('#menu').innerHTML = scenes.filter(s => s.mode === mode).map(s => `<li data-id="${s.id}"${s === def ? ' class="active"' : ''}><span class="ic">${s.icon || '◇'}</span>${s.name}</li>`).join(''); };

function load(id) {
  const next = scenes.find(s => s.id === id); if (!next) return;
  try { inst.dispose && inst.dispose(); } catch (e) { log('dispose: ' + e.message, 'err'); }
  sel = -1; clearHl(); def = next; root && root.dispose(); root = new B.TransformNode('root', scene);
  vals = {}; (def.params || []).forEach(p => vals[p.id] = p.value);
  ctx = { B, scene, root, cam, canvas, mat, log, values: vals, refresh: update };
  setMode(def.mode); resetCam();
  canvas.classList.remove('swap'); void canvas.offsetWidth; canvas.classList.add('swap');
  $('#title').textContent = def.name + (def.author ? ' · ' + def.author : '');
  $('#legend').innerHTML = (def.legend || []).map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('');
  buildSliders(); renderMenu(); renderPanel(); show(null);
  try { inst = def.build(ctx) || {}; } catch (e) { inst = {}; show(['err', 'Ошибка сцены: ' + e.message]); return; }
  update();
}
const switchMode = m => { const s = scenes.find(x => x.mode === m); return s ? (load(s.id), ['ok', 'режим: ' + m]) : ['warn', 'нет сцен в режиме ' + m]; };

/* ---------- команды консоли (сцена может добавлять свои через def.commands) ---------- */
const core = {
  help: () => 'ядро: help, cls, mode [2d|3d], scenes, scene <id>, params, set <параметр> <значение>, reset, run, ' + (mode === '2d' ? 'view reset, zoom <n>' : 'view top|front|side|reset, zoom <n>, rotate <°>') + '\nсцена: ' + (Object.keys(def.commands || {}).join(', ') || '—') + '\nклавиши: ↑/↓ история · ` открыть/закрыть консоль · Esc закрыть консоль',
  cls: () => { logEl.textContent = ''; },
  mode: ([m]) => !m ? 'режим: ' + mode : /^[23]d$/.test(m) ? (m === mode ? 'уже в ' + m : switchMode(m)) : ['err', 'mode 2d | mode 3d'],
  scenes: () => scenes.map(s => `${s.id}  [${s.mode}]  ${s.name}`).join('\n'),
  scene: ([id]) => scenes.some(s => s.id === id) ? (load(id), ['ok', 'сцена: ' + def.name]) : ['err', `нет сцены «${id}», см. scenes`],
  params: () => (def.params || []).map(p => `${p.id} = ${vals[p.id]}  (${p.min}…${p.max})`).join('\n') || 'у сцены нет параметров',
  set: ([id, v]) => { const p = (def.params || []).find(q => q.id === id), n = parseFloat(v);
    if (!p) return ['err', `нет параметра «${id}», см. params`]; if (isNaN(n)) return ['err', 'set <параметр> <число>'];
    if (n < p.min || n > p.max) return ['err', `значение вне диапазона ${p.min}…${p.max}`];
    setP(id, n); update(); return ['ok', `${id} = ${n}`]; },
  reset: () => { (def.params || []).forEach(p => setP(p.id, p.value, true)); inst.reset && inst.reset(); update(); return ['ok', 'параметры сброшены']; },
  run: () => { if (!inst.run) return ['warn', 'у сцены нет алгоритма run']; const t = performance.now(), r = inst.run(vals); return ['ok', `готово: ${r ?? ''} · ${(performance.now() - t).toFixed(1)} мс`]; },
  view: ([v]) => { if (v === 'reset') return resetCam();
    if (mode === '2d') return ['warn', 'в 2D камера фиксирована (ось Z заблокирована); доступно: view reset'];
    const t = { top: [-Math.PI / 2, .01], front: [-Math.PI / 2, Math.PI / 2], side: [0, Math.PI / 2] }[v];
    if (!t) return ['err', 'view top | front | side | reset']; [cam.alpha, cam.beta] = t; return ['ok', 'вид: ' + v]; },
  zoom: ([n]) => { n = parseFloat(n); if (!(n > 0)) return ['err', 'zoom <число > 0>']; if (mode === '2d') { zoom2 = n; ortho(); } else cam.radius = n; return ['ok', 'масштаб: ' + n]; },
  rotate: ([d]) => { if (mode === '2d') return ['warn', 'в 2D вращение недоступно']; d = parseFloat(d); if (isNaN(d)) return ['err', 'rotate <градусы>']; cam.alpha += d * rad; return ['ok', `поворот на ${d}°`]; }
};
function exec(line) {
  line = line.trim(); if (!line) return; log('> ' + line, 'cmd'); hist.push(line); hi = hist.length;
  const [n, ...a] = line.split(/\s+/), k = { algos: 'scenes', algo: 'scene' }[n] || n;
  const fn = (def.commands && def.commands[n]) || (core.hasOwnProperty(k) && core[k]);
  if (!fn) return log(`неизвестная команда «${n}», введите help`, 'err');
  try { const r = fn(a, ctx); if (r) typeof r === 'string' ? log(r) : log(r[1], r[0]); } catch (e) { log('ошибка: ' + e.message, 'err'); }
}
$('#cin').onkeydown = e => { const i = e.target;
  if (e.key === 'Enter') { exec(i.value); i.value = ''; }
  else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); i.value = hist[hi] || ''; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); i.value = hist[hi] || ''; } };
const setCon = (o, focus) => { $('#console').classList.toggle('open', o); $('#conBtn').classList.toggle('on', o);
  if (o) { $('#conBtn').classList.remove('dot'); logEl.scrollTop = logEl.scrollHeight; focus && setTimeout(() => $('#cin').focus(), 60); } else $('#cin').blur(); };
const conToggle = () => setCon(!$('#console').classList.contains('open'), true);
$('#conBtn').onclick = conToggle; $('#conClose').onclick = () => setCon(false);
addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.activeElement.id === 'cin') setCon(false);
  if (e.key === '`' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); conToggle(); } });

/* ---------- интерфейс ---------- */
$('#menu').onclick = e => { const li = e.target.closest('li'); li && li.dataset.id && li.dataset.id !== def.id && load(li.dataset.id); };
$('#seg').onclick = e => { const m = e.target.dataset.m; m && m !== mode && exec('mode ' + m); };
$('#sliders').oninput = e => { setP(e.target.dataset.id, e.target.value); update(); };
$('#play').onclick = e => { playing = !playing; e.target.textContent = playing ? 'Пауза' : 'Воспроизвести'; };
$('#ddBtn').onclick = e => { e.stopPropagation(); $('#dd').classList.toggle('open'); };
document.onclick = () => $('#dd').classList.remove('open');
$('#dd').onclick = e => { const li = e.target.closest('li'); li && li.dataset.cmd && exec(li.dataset.cmd); };
['#chkGrid', '#chkAxes', '#chkRot'].forEach(s => $(s).onchange = applyVis);
/* ---------- панель пояснений: формулы (KaTeX) и подсветка объектов ---------- */
const hl = new B.HighlightLayer('hl', scene);
const texS = (t, d) => window.katex ? katex.renderToString(t, { displayMode: d, throwOnError: false }) : `<code>${t}</code>`;
const tex = h => (h || '').replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (m, a, b) => texS(a || b, !!a)); // $...$ и $$...$$ в тексте
const clearHl = () => { hl.removeAllMeshes(); lit.forEach(m => m._oc && (m.color = m._oc)); lit = []; };
const applyHl = () => { clearHl(); const f = fl[sel]; if (!f || !f.target || !root) return;
  const c = B.Color3.FromHexString(f.color || '#ffd54a'), t = [].concat(f.target);
  root.getChildMeshes().forEach(m => { if (!t.includes(m.name)) return; lit.push(m);
    if (m instanceof B.LinesMesh) { m._oc = m._oc || m.color.clone(); m.color = c; } else hl.addMesh(m, c); }); };
const select = i => { sel = i; applyHl(); document.querySelectorAll('#pbody .fx').forEach(x => x.classList.toggle('on', +x.dataset.i === sel));
  const el = document.querySelector('#pbody .fx.on'); el && el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
/* Умное обновление DOM: меняются только те узлы, которые реально отличаются.
   Благодаря этому панель не «перестраивается» на каждом кадре анимации (нет мерцания, прокрутка и фокус сохраняются). */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
  if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  const x = [...a.childNodes], y = [...b.childNodes], n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) morph(x[i], y[i]);
  for (let i = n; i < y.length; i++) a.append(y[i]);
  for (let i = n; i < x.length; i++) x[i].remove();
}
let panelScene = null;
function renderPanel() {
  let raw; try { raw = typeof def.info === 'function' ? def.info(vals) : def.info; } catch (e) { log('info: ' + e.message, 'err'); }
  const secs = raw && raw.length ? raw : [{ title: 'Нет пояснений', html: '<p>Для этой сцены пояснения не заданы.</p>' }]; fl = [];
  $('#ptitle').textContent = def.name;
  const nb = document.createElement('div');
  nb.innerHTML = secs.map(s => `<section><h3>${s.title || ''}</h3>${tex(s.html)}${(s.formulas || []).map(f => { const i = fl.push(f) - 1, tg = f.target ? 'button' : 'div';
    return `<${tg} class="fx${f.target ? '' : ' static'}${i === sel ? ' on' : ''}" data-i="${i}" style="--c:${f.color || '#ffd54a'}">${f.label ? `<span class="lab">${f.label}</span>` : ''}<span class="tex"></span>${f.note ? `<small>${tex(f.note)}</small>` : ''}</${tg}>`; }).join('')}</section>`).join('');
  nb.querySelectorAll('.tex').forEach((el, i) => { el.innerHTML = texS(fl[i].tex || '', true); });
  const pb = $('#pbody');
  if (panelScene !== def.id) { pb.replaceChildren(...nb.childNodes); panelScene = def.id; pb.scrollTop = 0; return; } // новая сцена — строим с нуля
  const top = pb.scrollTop, x = [...pb.childNodes], y = [...nb.childNodes], n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) morph(x[i], y[i]);
  for (let i = n; i < y.length; i++) pb.append(y[i]);
  for (let i = n; i < x.length; i++) x[i].remove();
  pb.scrollTop = top;
}
$('#pbody').onclick = e => { const b = e.target.closest('button.fx'); b && select(+b.dataset.i === sel ? -1 : +b.dataset.i); };
// щелчок по объекту сцены выделяет его формулу, щелчок по пустому месту снимает выделение
scene.onPointerObservable.add(pi => { if (pi.type !== B.PointerEventTypes.POINTERTAP || !def) return;
  const n = pi.pickInfo && pi.pickInfo.hit ? pi.pickInfo.pickedMesh.name : null;
  select(n ? fl.findIndex(f => f.target && [].concat(f.target).includes(n)) : -1); });
/* волна-отклик на нажатие */
document.addEventListener('pointerdown', e => { const t = e.target.closest('.btn,.cc,#menu li,.seg button'); if (!t) return;
  const r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span'); s.className = 'rip';
  s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; t.append(s); setTimeout(() => s.remove(), 600); });

/* ---------- запуск ---------- */
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { e.target.classList.add('in'); engine.resize(); ortho(); } }, { threshold: .15 }).observe($('#scene'));
engine.runRenderLoop(() => {
  if (!visible || !def) return;
  if (playing && def.params && def.params[0]) { const p = def.params[0]; setP(p.id, +(p.min + (Math.sin(performance.now() / 1500) + 1) / 2 * (p.max - p.min)).toFixed(2), true); update(); }
  if (inst.tick) try { inst.tick(engine.getDeltaTime() / 1000); } catch (e) { log('tick: ' + e.message, 'err'); inst.tick = null; }
  if (sel >= 0) hl.blurHorizontalSize = hl.blurVerticalSize = .9 + .5 * Math.sin(performance.now() / 250); // пульсация подсветки
  const k = mode === '2d' ? zoom2 / 6 : cam.radius / 12; axLabels.forEach(l => l.scaling.setAll(Math.min(3, Math.max(.45, k)))); // буквы не растут и не тонут при масштабировании
  scene.render();
});
addEventListener('resize', () => { engine.resize(); ortho(); });
log('Консоль готова. Введите help — список команд.');
scenes.length ? load(scenes[0].id) : log('Не найдено ни одной сцены: проверьте подключение файлов в index.html', 'err');
