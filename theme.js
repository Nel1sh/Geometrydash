/* ===== СВЕТЛАЯ / ТЁМНАЯ ТЕМА =====
   Подключается в index.html ПОСЛЕ app.js. Кнопка ☀/🌙 в правом верхнем углу; выбор запоминается.
   Работает через переменные CSS (styles.css не меняется) и перекрашивает фон 3D-сцены и сетку. */
(() => {
  const css = `
html[data-theme=light]{--bg:#eef1f6;--panel:#ffffff;--panel2:#e3e8f0;--deep:#f4f6fa;--line:#cdd4df;--tx:#1b1f27;--mut:#5d6675;--acc:#2f6fb5}
html[data-theme=light] .bg{background:radial-gradient(ellipse at 50% 0%,#dfe8f7,var(--bg) 70%)}
html[data-theme=light] .bg::after{background-image:linear-gradient(#0000000d 1px,transparent 1px),linear-gradient(90deg,#0000000d 1px,transparent 1px)}
html[data-theme=light] .bg i{opacity:.22}
html[data-theme=light] .bg b{color:#0000000f}
html[data-theme=light] .top h1{background:linear-gradient(90deg,#1b1f27,#2f6fb5,#c98a1e,#2f6fb5,#1b1f27);background-size:200% 100%;-webkit-background-clip:text;background-clip:text}
html[data-theme=light] .card{background:rgba(255,255,255,.8);box-shadow:0 12px 40px #1b3a6a1f}
html[data-theme=light] canvas{background:#e9edf3}
html[data-theme=light] .btn.light{background:#1b1f27;color:#fff;border-color:#1b1f27}
html[data-theme=light] .btn.primary,html[data-theme=light] .seg button.on,html[data-theme=light] .btn.on{color:#fff}
html[data-theme=light] .pop{background:#fff}
html[data-theme=light] .pop li:hover{background:#1b1f27;color:#fff}
html[data-theme=light] .pop li.sub:hover{background:var(--panel2);color:var(--tx)}
html[data-theme=light] .console{background:#fff}
html[data-theme=light] .ln{color:#2b303a}
html[data-theme=light] .ln.ok{color:#1f8f4e}html[data-theme=light] .ln.warn{color:#b86e00}html[data-theme=light] .ln.err{color:#c9302c}
html[data-theme=light] .x:hover{color:#000}
html[data-theme=light] .callout.ok{background:#e3eefb;border-color:#b5cdee;color:#1d4f8f}
html[data-theme=light] .callout.warn{background:#fff3da;border-color:#ecd093;color:#8a5a00}
html[data-theme=light] .callout.err{background:#fde7e8;border-color:#f0b3b6;color:#a82a2f}
html[data-theme=light] #pbody p,html[data-theme=light] #pbody li{color:#3a4150}
html[data-theme=light] #pbody h3{color:#2f6fb5}
html[data-theme=light] #pbody code{background:#eef1f6}
html[data-theme=light] .fx:hover,html[data-theme=light] .fx.on{background:#fff}
html[data-theme=light] .fx.static:hover{background:var(--deep)}
html[data-theme=light] .tut .t-txt{color:#3a4150}
html[data-theme=light] .tut .t-txt b{color:#000}
html[data-theme=light] .tut .t-dots i,html[data-theme=light] .tut .t-dots i.cur{background:#cdd4df}
html[data-theme=light] .tut .t-dots i.on{background:var(--acc)}
html[data-theme=light] .anim-card{background:rgba(255,255,255,.96);box-shadow:0 12px 32px #1b3a6a33}
html[data-theme=light] input[type=range]{background:#c4ccd9}
html[data-theme=light] input[type=range]::-webkit-slider-thumb{background:#fff}
html[data-theme=light] .rip{background:#00000026}
#themeBtn{position:fixed;top:14px;right:16px;z-index:50;width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--tx);font-size:19px;line-height:1;cursor:pointer;box-shadow:0 6px 20px #0004;transition:transform .25s,background .25s}
#themeBtn:hover{transform:rotate(25deg) scale(1.08)}
body,.card,canvas,.fx,.console,.pop{transition:background-color .3s,border-color .3s,color .3s}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const btn = document.createElement('button');
  btn.id = 'themeBtn'; btn.type = 'button'; document.body.append(btn);
  const get = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };
  const put = v => { try { localStorage.setItem('theme', v); } catch (e) { /* без сохранения */ } };
  function apply(t) {
    const light = t === 'light';
    document.documentElement.dataset.theme = t;
    btn.textContent = light ? '🌙' : '☀️';
    btn.title = btn.ariaLabel = light ? 'Включить тёмную тему' : 'Включить светлую тему';
    scene.clearColor = light ? new B.Color4(.914, .929, .953, 1) : new B.Color4(.03, .03, .04, 1);
    grid.color = light ? new B.Color3(.55, .6, .68) : new B.Color3(.3, .3, .34);
    grid.alpha = light ? .8 : .6;
  }
  let theme = get() === 'light' ? 'light' : 'dark';   // по умолчанию — тёмная, как и раньше
  apply(theme);
  btn.onclick = () => { theme = theme === 'light' ? 'dark' : 'light'; put(theme); apply(theme); };
})();
