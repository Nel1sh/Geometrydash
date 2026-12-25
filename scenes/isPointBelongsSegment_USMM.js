(() => {
  const params = [
    { id: 'ax', label: 'X точки A', min: -10, max: 10, step: 0.1, value: -5 },
    { id: 'ay', label: 'Y точки A', min: -10, max: 10, step: 0.1, value: 0 },
    { id: 'az', label: 'Z точки A', min: -10, max: 10, step: 0.1, value: 0 },
    { id: 'bx', label: 'X точки B', min: -10, max: 10, step: 0.1, value: 5 },
    { id: 'by', label: 'Y точки B', min: -10, max: 10, step: 0.1, value: 0 },
    { id: 'bz', label: 'Z точки B', min: -10, max: 10, step: 0.1, value: 0 },
    { id: 'cx', label: 'X точки C', min: -10, max: 10, step: 0.01, value: -1 },
    { id: 'cy', label: 'Y точки C', min: -10, max: 10, step: 0.01, value: 0 },
    { id: 'cz', label: 'Z точки C', min: -10, max: 10, step: 0.01, value: 0 },
    { id: 'checkSegment_YuSMM', type: 'button', label: 'Случайный пример' }
  ];

  // Ядро макета строит ползунок для каждого переданного ему параметра.
  const coordinateParams = params.filter(p => p.type !== 'button');
  const eps = 1e-12;
  const colors = ['#ff6347','#5aa9ff','#55dacf'];
  const names = ['AB','AC','CB'];
  const fmt = n => +n.toFixed(2) + '';
  const number = n => fmt(n).replace('.', ',');
  const xyz = (v,k) => [...'xyz'].map(i=>+v[k+i]);
  function calculate(v) {
    const A=xyz(v,'a'), B=xyz(v,'b'), C=xyz(v,'c');
    const pairs=[[A,B],[A,C],[C,B]];
    const lengths=pairs.map(([p,q])=>Math.hypot(...q.map((x,i)=>x-p[i])));
    const [ab,ac,cb]=lengths;
    const gap=Math.abs(ac+cb-ab);
    const hit=gap<=eps;
    const result='Точка C '+(hit?'':'не ')+'принадлежит отрезку AB.';
    const color=hit?'#4ade80':'#ff9f43';
    const compare=number(ac)+' + '+number(cb)+(hit?' = ':' > ')+number(ab);
    const exact=lengths.every(x=>Math.abs(x-Math.round(x))<eps);
    const summary=exact?compare:(+fmt(ac+cb)===+fmt(ab)&&!hit?'AC + CB > AB':number(ac+cb)+(hit?' ≈ ':' > ')+number(ab));
    return {A,B,C,pairs,lengths,hit,result,color,summary,gap};
  }
  function info(v) {
    const c=calculate(v);
    const formulas=names.map((name,i)=>{
      const [p,q]=c.pairs[i];
      // В подстановке показываем модули разностей, поскольку они возводятся в квадрат.
      
      const sub=q.map((x,j)=>number(Math.abs(x-p[j]))+'²');
      const len=c.lengths[i];
      return {label:(i+1)+'. Длина '+name, target:name,color:colors[i],
        tex:String.raw`\small ${name}=\sqrt{\Delta x^2+\Delta y^2+\Delta z^2}`,
        note:name+' = √('+sub.join(' + ')+')'+(+fmt(len)===len?' = ':' ≈ ')+number(len)};
    });
    formulas.push({label:'4. Проверка принадлежности',target:'C',color:c.color,
      tex:'\\small |AC+CB-AB|\\le 10^{-12}',
      note:c.summary+'. '+c.result+' Допуск учитывает погрешность вычислений. Сравниваем до округления.'});
    return [{title:'О задаче',html:'Проверим, лежит ли точка C на отрезке AB. Если путь из A в B через C равен по длине AB, точка лежит на отрезке. Δx, Δy и Δz — разности координат двух точек.'},
      {title:'Формулы',formulas}];
  }
  let stage=0;
  function steps(v) {
    const c=calculate(v), f=info(v)[1].formulas;
    const pt=p=>'('+p.map(number).join('; ')+')';
    return [
      {t:'Отрезок AB',d:'Даны точки A'+pt(c.A)+' и B'+pt(c.B)+'. Они являются концами отрезка AB.'},
      {t:'Точка C',d:'Дана точка C'+pt(c.C)+'. Определим, лежит ли она на отрезке AB.'},
      ...['Найдём длину AB по формуле расстояния между двумя точками в пространстве.',
        'По той же формуле найдём расстояние от A до C.',
        'Теперь вычислим расстояние от C до B.'].map((d,i)=>({t:'Длина '+names[i],d,fx:i,tex:f[i].note.replace(/√\((.*?)\)/,(_,r)=>'\\sqrt{'+r.replaceAll('²','^2')+'}').replace('≈','\\approx ')})),
      {t:'Сравнение расстояний',d:'Сложим AC и CB и сравним сумму с длиной AB. '+c.summary+'.',fx:3,tex:'AC+CB'+(c.hit?'=':'>')+'AB'},
      {t:'Результат',d:c.result,fx:3}
    ].map((s,i)=>({...s,run(){stage=i+1;}}));
  }
  MathSite.register({
    id:'isPointBelongsSegment_YuSMM',name:'Проверка принадлежности точки к отрезку ЮСММ',
    mode:'3d',icon:'∈',params:coordinateParams,info,steps,
    camera:{alpha:-1.1,beta:1.1,radius:16,target:[0,0,0]},
    legend:[['#5aa9ff','A'],['#55dacf','B'],['#ffcc33','C'],['#ffffff','Центры'],...names.map((n,i)=>[colors[i],n])],
    build({B,scene,root,mat,cam}) {
      stage=0;
      const panel=document.getElementById('pbody');
      const rgb=x=>B.Color3.FromHexString(x);
      const meshes=[];
      function add(m,material) {
        m.parent=root; m.material=material; meshes.push(m); return m;
      }
      const balls=[...'ABC'].map((n,i)=>add(B.MeshBuilder.CreateSphere(n,{diameter:i===2?.54:.42,segments:24},scene),mat(['#5aa9ff','#55dacf','#ffcc33'][i],.29)));
      const dots=balls.map((m,i)=>add(B.MeshBuilder.CreateSphere('center'+i,{diameter:.1},scene),mat('#ffffff',1,true)));
      dots.forEach(m=>{m.renderingGroupId=1;m.isPickable=false;});
      const lines=names.map((n,i)=>add(B.MeshBuilder.CreateCylinder(n,{height:1,diameter:.045},scene),mat(colors[i],1,true)));

      // Подписи выводятся поверх WebGL в экранных координатах.
      const canvas=scene.getEngine().getRenderingCanvas();
      const style=document.createElement('style');
      style.textContent=`
        .side:has(#pbody){max-height:none;position:relative;top:0}
        #pbody{overflow:visible;gap:10px;font-size:13px;line-height:1.4;padding:12px}
        #pbody .fx{padding:8px;margin-bottom:6px;overflow-wrap:anywhere}
        #pbody .fx .lab,#pbody .fx small{font-size:13px;color:var(--tx)}
        #pbody .tex,.anim-card .t,.tut .t-fm{overflow:visible;min-width:0}
        .anim-card .t{font-size:13px;padding:3px 0}.anim-card{min-width:245px}
        .tut .t-body,.tut .t-fm{min-width:0;grid-template-columns:minmax(0,1fr)}
        .tut .t-txt{font-size:15px}
        .tut .t-fm{font-size:clamp(12px,1.3vw,17px)}
        .anim-card .katex-display,#pbody .katex-display{margin:.45em 0}
      `;
      document.head.append(style);
      const tags=Array.from({length:4},(_,i)=>{
        const el=document.createElement('span');
        el.style.cssText='position:absolute;pointer-events:none;z-index:9;background:#101521;color:white;white-space:nowrap;line-height:1.25;border-radius:6px;box-shadow:0 1px 5px #0008;font:bold '+(i===3?19:17)+'px Arial;padding:'+(i===3?'6px 11px':'2px 6px');
        canvas.parentElement.append(el);
        return el;
      });
      const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
      const offsets=[];
      let frameStage=0;
      // Проецируем после обновления камеры в том же кадре.
      const observer=scene.onAfterRenderObservable.add(()=>{if(c) captions(frameStage);});
      function captions(s) {
        const w=canvas.clientWidth,h=canvas.clientHeight;
        const project=p=>B.Vector3.Project(p,B.Matrix.IdentityReadOnly,scene.getTransformMatrix(),cam.viewport.toGlobal(w,h));
        const points=balls.map(m=>project(m.position));
        const used=points.slice(0,s===1?2:3).map(p=>[p.x-12,p.y-12,p.x+12,p.y+12]);
        function place(i,p,text,color){
          const el=tags[i];
          el.hidden=p.z<0||p.z>1||p.x<0||p.x>w||p.y<0||p.y>h;
          if(el.hidden)return;
          if(el.textContent!==text)el.textContent=text;
          el.style.color=color;
          const a=el.offsetWidth,b=el.offsetHeight;
          // Сохраняем сторону подписи. При сближении меняем только
          // смещение относительно центра, без задержки движения самой точки.
          const [dx,dy]=[[-26,-22],[26,-22],[0,-34],[0,-80]][i];
          const old=offsets[i] || [dx,dy];
          let best=Infinity, tx=dx, ty=dy;
          for(const extra of [0,12,-12,24,-24,36,-36,48,-48]){
            for(const lift of [0,12,24,36]){
              const u=dx+extra,v=dy-lift;
              const x=clamp(p.x+u-a/2,4,w-a-4),y=clamp(p.y+v-b/2,4,h-b-4);
              let score=extra**2+lift**2+0.65*((u-old[0])**2+(v-old[1])**2);
              for(const [l,t,r,d] of used){
                const ox=Math.max(0,Math.min(x+a,r+4)-Math.max(x,l-4));
                const oy=Math.max(0,Math.min(y+b,d+4)-Math.max(y,t-4));
                score+=18*ox*oy;
              }
              if(score<best){best=score;tx=u;ty=v;}
            }
          }
          const k=Math.min(.25,4/Math.max(1,Math.hypot(tx-old[0],ty-old[1])));
          const [u,v]=offsets[i]=[old[0]+k*(tx-old[0]),old[1]+k*(ty-old[1])];
          const x=clamp(p.x+u-a/2,4,w-a-4),y=clamp(p.y+v-b/2,4,h-b-4);
          el.style.left=(canvas.offsetLeft+canvas.clientLeft+x)+'px';
          el.style.top=(canvas.offsetTop+canvas.clientTop+y)+'px';
          used.push([x,y,x+a,y+b]);
        }
        points.forEach((p,i)=>{
          if(i===2&&s===1)tags[i].hidden=true;
          else place(i,p,'ABC'[i],['#76bcff','#69f5e5',s>=6?c.color:'#ffda56'][i]);
        });
        if(s<3||s>6){tags[3].hidden=true;return;}
        const j=s===6?0:s-3;
        const [p,q]=c.pairs[j];
        const text=s===6?c.summary:names[j]+(+fmt(c.lengths[j])===c.lengths[j]?' = ':' ≈ ')+number(c.lengths[j]);
        place(3,project(B.Vector3.Center(new B.Vector3(...p),new B.Vector3(...q))),text,s===6?c.color:colors[j]);
      }
      let c,start=0,previous='';
      const button=document.createElement('button');
      button.type='button'; button.className='btn primary'; button.textContent=params[9].label;
      document.getElementById('sliders').append(button);
      button.onclick=()=>{

        document.querySelector('.tut [data-a=stop]')?.click();
        panel.querySelector('.fx.on')?.click();
        const rnd=(l,h)=>Math.floor(Math.random()*(h-l+1))+l;
        const sign=()=>rnd(0,1)?1:-1;
        const hit=!c.hit;
        // Попадание на отрезке или прямоугольный треугольник со сторонами 3, 4, 5.
        const half=hit?rnd(3,5):rnd(3,4);
        const mid=[rnd(-1,1),rnd(0,2),rnd(-2,2)];
        const diagonal=hit&&rnd(0,1);
        const shift=hit&&!diagonal?rnd(2-half,half-2):0;
        const side=rnd(1,2);
        const delta=sign()*(7-half);
        const direction=[half,0,0];
        if(diagonal){
          direction[0]=4;
          direction[side]=sign()*3;
        }
        const values={};
        [...'xyz'].forEach((axis,i)=>{
          values['a'+axis]=mid[i]-direction[i];
          values['b'+axis]=mid[i]+direction[i];
          values['c'+axis]=mid[i]+(i===0?shift:!hit&&i===side?delta:0);
        });
        for(const [key,value] of Object.entries(values)){
          const el=document.querySelector('input[data-id="'+key+'"]');
          el.value=value;
          el.dispatchEvent(new Event('input',{bubbles:true}));
        }
        cam.setTarget(new B.Vector3(...mid));cam.radius=16;
      };
      function draw(){
        if(!c)return;
        const tutorial=panel.classList.contains('tut-on');
        
        const index=Number(panel.querySelector('.fx.on')?.dataset.i??-1);
        const s=tutorial?stage:index<0?0:index+3;
        if(s!==previous){start=performance.now();previous=s;}
        const progress=Math.min(1,(performance.now()-start)/500);
        balls.forEach((m,i)=>{
          const active=s===1?i<2:s===2&&i===2;
          const verdict=s>=6&&i===2;
          m.setEnabled(s!==1||i!==2);
          const d=dots[i];
          d.setEnabled(m.isEnabled());
          d.material.emissiveColor=rgb(verdict?c.color:active?'#ffeb64':'#ffffff');
          d.scaling.setAll(Math.max(1,cam.radius/16)*(verdict?1.9:active?1.7:1.2));
        });
        lines.forEach((m,i)=>{
          const [p,q]=c.pairs[i],len=c.lengths[i];
          const focus=s===i+3||(s===6&&i>0);
          const visible=focus||(i===0&&(!(s>=4&&s<=6)||!c.hit));
          m.setEnabled(visible&&len>0);
          if(!visible||!len)return;
          const a=new B.Vector3(...p),dir=new B.Vector3(...q).subtract(a).normalize();
          const l=len*((s===i+3||s===1)&&tutorial?Math.max(.001,progress):1);
          m.position.copyFrom(a.add(dir.scale(l/2)));
          const size=Math.max(focus?1.65:.65,cam.radius*(focus?.105:.045));
          m.scaling.set(size,l,size);
          const axis=B.Vector3.Cross(B.Vector3.Up(),dir);
          m.rotationQuaternion=B.Quaternion.RotationAxis(axis.length()<1e-10?B.Vector3.Right():axis.normalize(),Math.acos(Math.max(-1,Math.min(1,dir.y))));
        });
        frameStage=s;
      }
      return {
        update(v){
          c=calculate(v);
          [c.A,c.B,c.C].forEach((p,i)=>{balls[i].position.set(...p); dots[i].position.set(...p);});
          draw(); return [c.hit?'ok':'warn',c.result+' '+c.summary];
        },
        tick:draw,run:v=>calculate(v).result,
        dispose(){scene.onAfterRenderObservable.remove(observer);button.remove();style.remove();tags.forEach(el=>el.remove());meshes.forEach(m=>m.material.dispose());}
      };
    }
  });
})();
