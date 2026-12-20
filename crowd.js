/* Crowd — 로딩 중 3D 군중 연출 (Three.js)
   수집된 댓글 수에 비례해 사람들이 모여들고, 무리 지어 대화하며 말풍선을 띄운다.
   감정 분석이 끝나면 긍정=파랑, 부정=빨강으로 물든다.
   API: Crowd.start(el) · Crowd.feed(count,max,newComments) · Crowd.colorize(data) · Crowd.stop() */
(function(){
  const THREE_URL='https://unpkg.com/three@0.149.0/build/three.min.js';
  let loading=null;
  const loadThree=()=>window.THREE?Promise.resolve():(loading||(loading=new Promise((res,rej)=>{const s=document.createElement('script');s.src=THREE_URL;s.onload=res;s.onerror=rej;document.head.appendChild(s);})));

  const CAP=110;            // 최대 표시 인원
  const COL={base:0xd9dbe1,pos:0x1d6cf2,neg:0xe5262f,neu:0x8d9097};
  let st=null;

  function clean(t){const d=document.createElement('div');d.innerHTML=t||'';return (d.textContent||'').replace(/\s+/g,' ').trim();}

  function makeScene(el){
    const T=window.THREE;
    const W=el.clientWidth||800,H=el.clientHeight||320;
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    renderer.setSize(W,H);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
    el.appendChild(renderer.domElement);
    const scene=new T.Scene();
    const cam=new T.PerspectiveCamera(27,W/H,.1,200);cam.position.set(0,14,20);cam.lookAt(0,-.6,0);
    scene.add(new T.HemisphereLight(0xffffff,0x30323a,.85));
    const sun=new T.DirectionalLight(0xffffff,1.1);sun.position.set(6,14,8);sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=6;const sc=sun.shadow.camera;sc.left=-18;sc.right=18;sc.top=12;sc.bottom=-12;
    scene.add(sun);
    const rim=new T.DirectionalLight(0x9db4ff,.35);rim.position.set(-8,6,-10);scene.add(rim);
    const ground=new T.Mesh(new T.PlaneGeometry(80,60),new T.ShadowMaterial({opacity:.28}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
    // 공용 지오메트리
    const geo={head:new T.SphereGeometry(.3,32,20),body:new T.CapsuleGeometry(.3,.5,10,24)};
    const bubbles=document.createElement('div');bubbles.className='crowd-bubbles';el.appendChild(bubbles);
    return {T,renderer,scene,cam,geo,bubbles,W,H,el};
  }

  function newPerson(){
    const {T,geo,scene}=st;
    const mat=new T.MeshPhysicalMaterial({color:COL.base,roughness:.42,metalness:0,clearcoat:.35,clearcoatRoughness:.4,sheen:.3});
    const g=new T.Group();
    const body=new T.Mesh(geo.body,mat);body.position.y=.55;body.castShadow=true;
    const head=new T.Mesh(geo.head,mat);head.position.y=1.32;head.castShadow=true;
    g.add(body,head);
    // 가장자리에서 등장
    const side=Math.random()*Math.PI*2;g.position.set(Math.cos(side)*20,0,Math.sin(side)*12);
    g.scale.setScalar(.001);
    scene.add(g);
    // 무리 배정: 대화 무리 / 산책 무리 / 응원 무리 / 혼자 배회
    const c=st.clusters[Math.floor(Math.random()*st.clusters.length)];
    const idx=c.members.length;c.members.push(0);
    const p={g,mat,head,body,cluster:c,slot:idx,phase:Math.random()*6.28,born:st.t,sent:null,target:new T.Vector3()};
    st.people.push(p);return p;
  }

  function slotPos(p,out){
    const c=p.cluster,n=Math.max(3,c.members.length),t=st.t;
    if(c.kind==='walk'){ // 원을 그리며 함께 걷는 무리
      const a=t*.25+p.slot*(Math.PI*2/n)*.35;out.set(c.x+Math.cos(a)*c.r*1.6,0,c.z+Math.sin(a)*c.r);return;
    }
    if(c.kind==='wander'){ // 혼자 배회
      const a=p.phase+t*.15;out.set(c.x+Math.cos(a)*3.5+Math.sin(a*1.7)*1.5,0,c.z+Math.sin(a*.8)*2.2);return;
    }
    const ring=Math.floor(p.slot/7),k=p.slot%7,m=Math.min(7,n-ring*7);
    const a=k*(Math.PI*2/Math.max(3,m))+ring*.4;const r=c.r*(1+ring*.75);
    out.set(c.x+Math.cos(a)*r,0,c.z+Math.sin(a)*r*.8);
  }

  function bubble(p,text,big){
    const b=document.createElement('div');
    b.className='crowd-bubble'+(big?' big':'');
    b.innerHTML=big?`<span>${text.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</span>`:'<i></i><i></i><i></i>';
    st.bubbles.appendChild(b);
    const o={p,el:b,born:st.t,life:big?3.6:1.6,big};st.bub.push(o);
    requestAnimationFrame(()=>b.classList.add('on'));return o;
  }

  function loop(now){
    if(!st)return;
    const dt=Math.min(.05,(now-(st.last||now))/1000);st.last=now;st.t+=dt;
    const {T,renderer,scene,cam}=st;const tmp=st.tmp;
    // 목표 인원까지 순차 등장
    if(st.people.length<st.want&&st.t-st.lastSpawn>.045){newPerson();st.lastSpawn=st.t;}
    st.people.forEach(p=>{
      const age=st.t-p.born;p.g.scale.setScalar(Math.min(1,age*2.2)*(p.cluster.kind==='cheer'?1:1));
      slotPos(p,tmp);
      const d=tmp.clone().sub(p.g.position);const dist=d.length();
      const sp=dist>.05?Math.min(dist,dt*(dist>3?6:2.2)):0;
      if(sp)p.g.position.add(d.normalize().multiplyScalar(sp));
      const moving=dist>.25;
      // 바라보는 방향: 이동 중엔 진행 방향, 도착하면 무리 중심
      const lookX=moving?tmp.x:p.cluster.x,lookZ=moving?tmp.z:p.cluster.z;
      const yaw=Math.atan2(lookX-p.g.position.x,lookZ-p.g.position.z);
      p.g.rotation.y+=((yaw-p.g.rotation.y+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*6);
      // 동작: 걷기 흔들림 / 대화 끄덕임 / 응원 점프
      const ph=st.t*(moving?10:3)+p.phase;
      let y=moving?Math.abs(Math.sin(ph))*.12:Math.sin(ph)*.025;
      if(p.cluster.kind==='cheer'&&!moving)y=Math.max(0,Math.sin(st.t*5+p.phase))*.35;
      p.g.position.y=y;p.head.rotation.x=moving?0:Math.sin(st.t*2+p.phase)*.12;
      // 색 전환
      if(p.sentTarget){p.mat.color.lerp(p.sentTarget,Math.min(1,dt*3.5));}
    });
    // 말풍선 생성
    if(st.people.length>3&&st.t-st.lastChat>.35){
      st.lastChat=st.t;
      const talkers=st.people.filter(p=>p.cluster.kind==='talk'&&st.t-p.born>1.5);
      const pick=(talkers.length?talkers:st.people)[Math.floor(Math.random()*(talkers.length||st.people.length))];
      const bigNow=st.bub.filter(b=>b.big).length;
      if(st.quotes.length&&bigNow<2&&Math.random()<.5){
        const q=st.quotes.shift();let sp=pick;
        // 감정 판정 후엔 그 댓글의 감정과 같은 색의 사람이 말하게 한다
        if(q.s){const same=st.people.filter(p=>p.sentKey===q.s);if(same.length)sp=same[Math.floor(Math.random()*same.length)];}
        // 다른 큰 말풍선과 겹치지 않게
        const pr=v=>{const t=v.g.position.clone();t.y+=1.9;t.project(st.cam);return [(t.x*.5+.5)*st.W,(-t.y*.5+.5)*st.H];};
        const [x,y]=pr(sp);const clash=st.bub.some(b=>b.big&&(()=>{const [bx,by]=pr(b.p);return Math.abs(bx-x)<210&&Math.abs(by-y)<70;})());
        if(!clash){const o=bubble(sp,q.t,true);o.s=q.s;}else st.quotes.unshift(q);
      }
      else bubble(pick,'',false);
    }
    // 말풍선 위치 갱신
    const W=st.W,H=st.H;
    st.bub=st.bub.filter(b=>{
      const a=st.t-b.born;if(a>b.life){b.el.classList.remove('on');setTimeout(()=>b.el.remove(),300);return false;}
      tmp.copy(b.p.g.position);tmp.y+=1.9;tmp.project(cam);
      const bw=b.el.offsetWidth||60,px=Math.max(bw/2+8,Math.min(W-bw/2-8,(tmp.x*.5+.5)*W));
      b.el.style.transform=`translate(${px}px,${Math.max(b.el.offsetHeight+8,(-tmp.y*.5+.5)*H)}px) translate(-50%,-100%)`;
      const sk=b.big?b.s:b.p.sentKey;if(sk&&sk!=='neu')b.el.dataset.s=sk;
      return true;
    });
    renderer.render(scene,cam);
    st.raf=requestAnimationFrame(loop);
  }

  function resize(){if(!st)return;const w=st.el.clientWidth,h=st.el.clientHeight;if(!w||!h)return;st.W=w;st.H=h;st.renderer.setSize(w,h);st.cam.aspect=w/h;st.cam.updateProjectionMatrix();}

  window.Crowd={
    async start(el){
      this.stop();if(!el)return;
      try{await loadThree();}catch(e){return;}
      const s=makeScene(el);
      const kinds=['talk','talk','talk','talk','walk','cheer','wander','wander'];
      const spots=[[-8,-3],[-2.5,1.5],[4,-2.5],[9,1.5],[0,-5.5],[-9,3.5],[6,4.5],[-4,5.5]];
      s.clusters=kinds.map((k,i)=>({kind:k,x:spots[i][0],z:spots[i][1],r:k==='walk'?1.9:1.45,members:[]}));
      Object.assign(s,{people:[],bub:[],quotes:[],want:0,t:0,lastSpawn:0,lastChat:0,tmp:new s.T.Vector3()});
      st=s;
      st.onR=resize;window.addEventListener('resize',st.onR);
      st.raf=requestAnimationFrame(loop);
    },
    feed(count,max,items){
      if(!st)return;
      const cap=Math.min(CAP,Math.max(24,Math.round(max/10)));
      st.want=Math.min(cap,Math.ceil(cap*count/Math.max(1,max)));
      if(Array.isArray(items)){
        const q=items.filter(c=>c&&c.text).sort((a,b)=>(b.likes||0)-(a.likes||0)).slice(0,12)
          .map(c=>({raw:c.text,t:clean(c.text)})).filter(o=>o.t.length>=6).map(o=>({raw:o.raw,t:o.t.length>42?o.t.slice(0,40)+'…':o.t}));
        st.quotes.push(...q);if(st.quotes.length>40)st.quotes=st.quotes.slice(-40);
      }
    },
    colorize(data){
      if(!st||!Array.isArray(data)||!data.length)return;
      const T=st.T;const n=st.people.length;
      // 사람 수만큼 감정 비율을 그대로 배분(무작위 순서), 가까운 사람부터 물결처럼 칠한다
      const tot=data.length,pos=data.filter(d=>d.sentiment==='Positive').length,neg=data.filter(d=>d.sentiment==='Negative').length;
      const np=Math.round(n*pos/tot),nn=Math.round(n*neg/tot);
      const keys=[...Array(n)].map((_,i)=>i<np?'pos':i<np+nn?'neg':'neu').sort(()=>Math.random()-.5);
      const order=[...st.people].sort((a,b)=>a.g.position.x-b.g.position.x);
      order.forEach((p,i)=>setTimeout(()=>{p.sentKey=keys[i];p.sentTarget=new T.Color(COL[keys[i]]);},i*14));
      // 말풍선 댓글에 실제 감정 연결 + 감정별 대표 댓글을 큐 앞에 채운다
      const m=new Map(data.map(d=>[d.text,d.sentiment]));const K={Positive:'pos',Negative:'neg',Neutral:'neu'};
      st.quotes.forEach(q=>q.s=K[m.get(q.raw)]||'neu');
      const top=k=>data.filter(d=>d.sentiment===k).sort((a,b)=>(b.likes||0)-(a.likes||0)).slice(0,4).map(d=>({raw:d.text,t:(t=>t.length>42?t.slice(0,40)+'…':t)(clean(d.text)),s:K[k]})).filter(o=>o.t.length>=6);
      const P=top('Positive'),N=top('Negative');const mix=[];for(let i=0;i<4;i++){N[i]&&mix.push(N[i]);P[i]&&mix.push(P[i]);}
      st.quotes=[...mix,...st.quotes];st.bub.forEach(b=>{if(b.big&&!b.s)b.life=0;});
    },
    stop(){
      if(!st)return;cancelAnimationFrame(st.raf);window.removeEventListener('resize',st.onR);
      try{st.renderer.dispose();st.renderer.forceContextLoss&&st.renderer.forceContextLoss();}catch(e){}
      st.el.innerHTML='';st=null;
    }
  };
})();
