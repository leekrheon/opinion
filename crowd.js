/* Crowd — 여론 군중 시뮬레이션 (Three.js)
   사람 한 명 = 실제 수집된 댓글 하나. 대시보드 맨 위에서 로딩 중·후 계속 움직인다.
   - 가로축 = 시간: 왼쪽 무리일수록 오래된(영상 업로드 무렵) 댓글, 오른쪽일수록 최근 댓글.
   - 오른쪽 끝 3D 문: 최근 댓글을 쓴 사람일수록 문을 열고 들어온다. 오래된 댓글은 왼쪽 바깥에서 걸어 들어온다.
   - 무리 중심엔 그 시간대에서 좋아요가 가장 많은 댓글이 선다(실시간 재정렬). 사람·말풍선 크기는 좋아요에 비례.
   - 댓글 특성 베리에이션: 웃음(ㅋㅋ)=두 팔 들고 들썩, 질문(?)=고개 갸웃+물음표, 강한 어조=발 구르기·팔 흔들기,
     칭찬/하트=하트, 타임스탬프=▶칩, 답글 많은 댓글=답글 배지, 이모지만=이모지 말풍선, 말할 땐 한 손 제스처.
   - 감정 분석 후 각 사람이 '자기 댓글'의 실제 판정대로 물든다(긍정 파랑 / 부정 빨강 / 중립 회색).
   API: Crowd.start(el) → Promise · feed(count,max,items) · colorize(data) · active() · stop() */
(function(){
  const THREE_URL='https://unpkg.com/three@0.149.0/build/three.min.js';
  let loading=null;
  const loadThree=()=>window.THREE?Promise.resolve():(loading||(loading=new Promise((res,rej)=>{const s=document.createElement('script');s.src=THREE_URL;s.onload=res;s.onerror=rej;document.head.appendChild(s);})));

  const CAP=110;
  const COL={base:0xd5d7dd,pos:0x1747b8,neg:0xb4161d,neu:0x8a8d94};
  const lin=h=>new window.THREE.Color(h).convertSRGBToLinear();
  const K={Positive:'pos',Negative:'neg',Neutral:'neu'};
  const DOOR={x:12.6,z:-1.2};
  let st=null;

  function clean(t){const d=document.createElement('div');d.innerHTML=String(t||'').replace(/<br\s*\/?>/gi,' ');return (d.textContent||'').replace(/#[0-9]+\b/g,'').replace(/\s+/g,' ').trim();}
  function traits(c){
    const t=clean(c.text);
    const ts=(t.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/)||[])[1]||'';
    return {
      t,ts,emojiOnly:t.length>0&&/^[\p{Extended_Pictographic}\s\u200d\ufe0f]+$/u.test(t),
      laugh:/(ㅋ{2,}|ㅎ{3,}|lol)/i.test(t),question:/\?|궁금|뭐임|왜요|인가요|일까/.test(t),
      shout:/!{2,}|어이없|미쳤냐|ㅅㅂ|씨발|개같/.test(t),love:/❤|♥|💕|사랑|최고|고마워|감사|응원/.test(t),
      likes:c.likes||0,reply:c.replyCount||0,time:c.publishedAt?Date.parse(c.publishedAt):0
    };
  }
  const short=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
  const escH=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmtK=n=>n>=10000?(n/10000).toFixed(1).replace('.0','')+'만':n>=1000?(n/1000).toFixed(1).replace('.0','')+'천':n.toLocaleString();

  /* 화면 비율에 맞춰 무대 전체(가로 약 31m)가 들어오도록 카메라 거리 조정 */
  function fitCam(cam,W,H){
    const T=window.THREE;cam.aspect=W/H;
    const half=14.2,tan=Math.tan(cam.fov*Math.PI/360);
    const dist=Math.max(20,Math.min(60,half/(tan*cam.aspect)*1.02));
    const dir=new T.Vector3(0,.5,.866).normalize();
    cam.position.copy(dir.multiplyScalar(dist));cam.lookAt(0,.9,-3);cam.updateProjectionMatrix();
  }
  /* 시간 순위가 바뀌면(더 최근 댓글이 들어오면) 사람들이 알맞은 시간대 무리로 이동 */
  function regroup(){
    st.people.forEach(p=>{
      if(p.cluster.kind!=='talk')return;
      p.rank=st.timeRank(p.tr.time);
      const want=st.talk[Math.min(st.talk.length-1,Math.floor(p.rank*st.talk.length))];
      if(want!==p.cluster){p.cluster.members.splice(p.cluster.members.indexOf(p),1);p.cluster=want;want.members.push(p);}
    });
    st.talk.forEach(c=>{c.members.sort((a,b)=>b.tr.likes-a.tr.likes);c.members.forEach((m,i)=>m.slot=i);});
  }

  /* ── 장면 ── */
  function makeScene(el){
    const T=window.THREE;
    const W=el.clientWidth||800,H=el.clientHeight||360;
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    renderer.setSize(W,H);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
    el.appendChild(renderer.domElement);
    const scene=new T.Scene();
    const cam=new T.PerspectiveCamera(28,W/H,.1,200);fitCam(cam,W,H);
    scene.add(new T.HemisphereLight(0xffffff,0x2c2e34,.8));
    const sun=new T.DirectionalLight(0xffffff,1.15);sun.position.set(5,15,9);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,1024);sun.shadow.radius=5;sun.shadow.bias=-.0005;const sc=sun.shadow.camera;sc.left=-18;sc.right=18;sc.top=12;sc.bottom=-12;
    scene.add(sun);
    const rim=new T.DirectionalLight(0xa9bcff,.4);rim.position.set(-9,6,-10);scene.add(rim);
    const ground=new T.Mesh(new T.PlaneGeometry(90,60),new T.ShadowMaterial({opacity:.3}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
    // 공용 지오메트리 (사람)
    const geo={
      head:new T.SphereGeometry(.21,32,24),
      torso:new T.CapsuleGeometry(.23,.34,10,24),
      pelvis:new T.SphereGeometry(.2,24,16),
      arm:new T.CapsuleGeometry(.075,.38,8,16),
      leg:new T.CapsuleGeometry(.095,.44,8,16),
    };
    // 3D 문 (배경과 비슷한 어두운 회색)
    const frameMat=new T.MeshStandardMaterial({color:0x2a2c31,roughness:.55,metalness:.15});
    const doorMat=new T.MeshStandardMaterial({color:0x33353b,roughness:.45,metalness:.1});
    const door=new T.Group();door.position.set(DOOR.x,0,DOOR.z);door.rotation.y=-Math.PI/2+.35;
    const fw=1.5,fh=2.9,ft=.16;
    const postL=new T.Mesh(new T.BoxGeometry(ft,fh,ft*1.6),frameMat);postL.position.set(-fw/2,fh/2,0);
    const postR=postL.clone();postR.position.x=fw/2;
    const lintel=new T.Mesh(new T.BoxGeometry(fw+ft,ft,ft*1.6),frameMat);lintel.position.set(0,fh,0);
    const sill=new T.Mesh(new T.BoxGeometry(fw+ft+.4,.05,.7),frameMat);sill.position.set(0,.025,0);
    // 문 안쪽 빛
    const glow=new T.Mesh(new T.PlaneGeometry(fw-.04,fh-.04),new T.MeshBasicMaterial({color:0xfff3df,transparent:true,opacity:0}));glow.position.set(0,fh/2,-.05);
    const hinge=new T.Group();hinge.position.set(-fw/2+ft/2,0,0);
    const panel=new T.Mesh(new T.BoxGeometry(fw-ft,fh-ft*.6,.08),doorMat);panel.position.set((fw-ft)/2,(fh-ft*.6)/2,0);
    const knob=new T.Mesh(new T.SphereGeometry(.06,16,12),new T.MeshStandardMaterial({color:0x6b6e76,roughness:.3,metalness:.7}));knob.position.set(fw-ft-.18,fh*.47,.08);
    hinge.add(panel,knob);
    [postL,postR,lintel,panel].forEach(m=>{m.castShadow=true;m.receiveShadow=true;});
    door.add(postL,postR,lintel,sill,glow,hinge);
    const doorLight=new T.PointLight(0xffe7c4,0,6,2);doorLight.position.set(0,1.6,.6);door.add(doorLight);
    scene.add(door);
    const bubbles=document.createElement('div');bubbles.className='crowd-bubbles';el.appendChild(bubbles);
    return {T,renderer,scene,cam,geo,bubbles,W,H,el,door:{hinge,glow,light:doorLight,open:0,until:0,group:door}};
  }

  /* ── 사람 = 댓글 ── */
  function buildHuman(mat){
    const {T,geo}=st;
    const g=new T.Group(),rig={};
    const m=(gg,x,y,z)=>{const o=new T.Mesh(gg,mat);o.position.set(x,y,z);o.castShadow=true;return o;};
    const hip=new T.Group();hip.position.y=.92;g.add(hip);
    hip.add(m(geo.pelvis,0,0,0));
    // 다리 (엉덩이 관절에서 회전)
    ['L','R'].forEach((s,i)=>{const j=new T.Group();j.position.set(i?.11:-.11,-.02,0);const leg=m(geo.leg,0,-.4,0);j.add(leg);hip.add(j);rig['leg'+s]=j;});
    const chest=new T.Group();chest.position.y=.08;hip.add(chest);
    chest.add(m(geo.torso,0,.36,0));
    const head=m(geo.head,0,.98,0);chest.add(head);rig.head=head;
    // 팔 (어깨 관절)
    ['L','R'].forEach((s,i)=>{const j=new T.Group();j.position.set(i?.31:-.31,.66,0);j.rotation.z=i?-.12:.12;const arm=m(geo.arm,0,-.27,0);j.add(arm);chest.add(j);rig['arm'+s]=j;});
    rig.chest=chest;rig.hip=hip;
    return {g,rig};
  }

  function clusterFor(rank,tr){
    const talk=st.talk;
    let i=Math.min(talk.length-1,Math.floor(rank*talk.length));
    if(Math.random()<.07&&!tr.likes)return st.wander[Math.floor(Math.random()*st.wander.length)];
    return talk[i];
  }

  function newPerson(c){
    const {T,scene}=st;
    const tr=traits(c);
    const mat=new T.MeshPhysicalMaterial({color:lin(COL.base),roughness:.4,metalness:0,clearcoat:.4,clearcoatRoughness:.35,sheen:.25});
    const {g,rig}=buildHuman(mat);
    const rank=st.timeRank(tr.time);
    // 최근 댓글(오른쪽 절반)은 문에서, 오래된 댓글은 왼쪽 바깥에서 등장
    const viaDoor=rank>=.5;
    if(viaDoor){g.position.set(DOOR.x+.9,0,DOOR.z-.6);st.door.until=st.t+1.6;}
    else g.position.set(-19-Math.random()*3,0,(Math.random()-.5)*10);
    g.scale.setScalar(viaDoor?1:.001);
    scene.add(g);
    const size=.95+Math.min(.4,Math.log10(1+tr.likes)*.12);
    const p={g,rig,mat,c,tr,size,rank,phase:Math.random()*6.28,born:st.t,cluster:null,slot:0,sentKey:null,sentTarget:null,lastTalk:-9,
      viaDoor,stage:viaDoor?0:1,run:rank>.92};
    const cl=clusterFor(rank,tr);p.cluster=cl;cl.members.push(p);
    cl.members.sort((a,b)=>b.tr.likes-a.tr.likes);cl.members.forEach((m,i)=>m.slot=i);
    if(st.colorData){const k=K[st.colorData.get(c.text)]||'neu';p.sentKey=k;p.sentTarget=lin(COL[k]);}
    st.people.push(p);return p;
  }

  function slotPos(p,out){
    const c=p.cluster,n=c.members.length,t=st.t;
    if(p.viaDoor&&p.stage===0){out.set(DOOR.x-1.6,0,DOOR.z+.4);return;} // 문 앞으로 먼저 나온다
    if(c.kind==='wander'){const a=p.phase+t*.13;out.set(c.x+Math.cos(a)*3+Math.sin(a*1.7)*1.2,0,c.z+Math.sin(a*.8)*1.8);return;}
    if(p.slot===0){out.set(c.x,0,c.z);return;}
    const k=p.slot-1,ring=Math.floor(k/7),i=k%7,m=Math.min(7,n-1-ring*7);
    const a=i*(Math.PI*2/Math.max(3,m))+ring*.45+c.x*.3;const r=c.r*(1+ring*.68);
    out.set(c.x+Math.cos(a)*r,0,c.z+Math.sin(a)*r*.78);
  }

  /* ── 말풍선 ── */
  function bubble(p,kind){
    const tr=p.tr;const b=document.createElement('div');
    const lv=Math.min(3,Math.floor(Math.log10(1+tr.likes)));
    b.className='cb'+(kind==='big'?' cb-big cb-l'+lv:' cb-small');
    let inner='';
    if(kind==='dots')inner='<span class="cb-dots"><i></i><i></i><i></i></span>';
    else if(kind==='q')inner='<span class="cb-sym">?</span>';
    else if(kind==='heart')inner='<span class="cb-sym cb-heart">♥</span>';
    else if(kind==='laugh')inner='<span class="cb-sym">ㅋㅋ</span>';
    else if(kind==='emoji')inner=`<span class="cb-sym">${escH(short(tr.t,6))}</span>`;
    else{
      const max=[34,46,60,78][lv];
      const meta=(tr.likes?`<span>♥ ${fmtK(tr.likes)}</span>`:'')+(tr.reply?`<span>답글 ${fmtK(tr.reply)}</span>`:'');
      inner=`${tr.ts?`<span class="cb-ts">▶ ${tr.ts}</span>`:''}<span class="cb-t">${escH(short(tr.ts?tr.t.replace(tr.ts,'').trim()||tr.t:tr.t,max))}</span>${meta?`<span class="cb-meta">${meta}</span>`:''}`;
    }
    b.innerHTML=`<div class="cb-in">${inner}<i class="cb-tail"></i></div>`;
    if(p.sentKey&&p.sentKey!=='neu')b.dataset.s=p.sentKey;
    st.bubbles.appendChild(b);
    const o={p,el:b,born:st.t,life:kind==='big'?3.4+lv*.7:1.6,big:kind==='big'};
    st.bub.push(o);p.lastTalk=st.t;p.talkKind=kind;
    requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add('on')));
    return o;
  }
  function project(p,out){out.copy(p.g.position);out.y=2.25*p.size+p.g.position.y;out.project(st.cam);return [(out.x*.5+.5)*st.W,(-out.y*.5+.5)*st.H];}

  function speak(){
    const ready=st.people.filter(p=>p.stage===1&&st.t-p.born>1.6&&st.t-p.lastTalk>2.6&&!st.bub.some(b=>b.p===p));
    if(!ready.length)return;
    const w=ready.map(p=>1+Math.log10(1+p.tr.likes)*2+(p.slot===0?2:0));
    let r=Math.random()*w.reduce((a,b)=>a+b,0),p=ready[0];
    for(let i=0;i<ready.length;i++){r-=w[i];if(r<=0){p=ready[i];break;}}
    const tr=p.tr,bigNow=st.bub.filter(b=>b.big).length;
    let kind='dots';
    if(tr.emojiOnly)kind='emoji';
    else if(bigNow<2&&tr.t.length>=4&&(p.slot===0||tr.likes>0||Math.random()<.25))kind='big';
    else if(tr.question)kind='q';else if(tr.laugh)kind='laugh';else if(tr.love)kind='heart';
    if(kind==='big'){
      const [x,y]=project(p,st.tmp);
      if(st.bub.some(b=>{if(!b.big)return false;const [bx,by]=project(b.p,st.tmp2);return Math.abs(bx-x)<320&&Math.abs(by-y)<110;}))kind=tr.question?'q':tr.laugh?'laugh':'dots';
    }
    bubble(p,kind);
  }

  /* ── 루프 ── */
  function loop(now){
    if(!st)return;
    const dt=Math.min(.05,(now-(st.last||now))/1000);st.last=now;st.t+=dt;
    const {renderer,scene,cam}=st;const tmp=st.tmp,D=st.door;
    if(st.queue.length&&st.t-st.lastSpawn>.06){
      // 문으로 들어올 사람은 문이 열린 뒤 순서대로
      const c=st.queue[0];const rank=st.timeRank(c.publishedAt?Date.parse(c.publishedAt):0);
      if(rank<.5||D.open>.75||st.t-st.lastSpawn>.5){newPerson(st.queue.shift());st.lastSpawn=st.t;}
      else D.until=st.t+1.2;
    }
    // 문 열고 닫기
    const wantOpen=st.t<D.until?1:0;D.open+=(wantOpen-D.open)*Math.min(1,dt*(wantOpen?5:2.5));
    D.hinge.rotation.y=-D.open*1.75;D.glow.material.opacity=D.open*.5;D.light.intensity=D.open*1.4;

    st.people.forEach(p=>{
      const age=st.t-p.born;p.g.scale.setScalar((p.viaDoor?1:Math.min(1,age*2.2))*p.size);
      slotPos(p,tmp);
      const dx=tmp.x-p.g.position.x,dz=tmp.z-p.g.position.z,dist=Math.hypot(dx,dz);
      if(p.stage===0&&dist<.3)p.stage=1;
      const speed=p.run?7:(dist>3?4.6:2);
      const sp=dist>.05?Math.min(dist,dt*speed):0;
      if(sp){p.g.position.x+=dx/dist*sp;p.g.position.z+=dz/dist*sp;}
      const moving=dist>.22;if(!moving&&p.stage===1)p.run=false;
      let lx=p.cluster.x,lz=p.cluster.z;
      if(moving){lx=tmp.x;lz=tmp.z;}else if(p.slot===0){lx=p.g.position.x;lz=p.g.position.z+5;}
      const yaw=Math.atan2(lx-p.g.position.x,lz-p.g.position.z);
      p.g.rotation.y+=((yaw-p.g.rotation.y+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*6);
      // 관절 애니메이션
      const R=p.rig,tr=p.tr,talking=st.t-p.lastTalk<1.5;
      const ph=st.t*(p.run?12:8.5)+p.phase;
      let sw=moving?Math.sin(ph)*(p.run?.85:.6):0;
      let aL=-sw*.9,aR=sw*.9,aLz=.12,aRz=-.12,y=moving?Math.abs(Math.cos(ph))*.06:0,headX=moving?0:Math.sin(st.t*1.8+p.phase)*.08,headZ=0,lean=moving?.08:0;
      if(!moving){
        y=Math.sin(st.t*2.2+p.phase)*.01;
        if(talking){aR=-.9+Math.sin(st.t*6+p.phase)*.35;aRz=-.35;headX=Math.sin(st.t*7)*.1;} // 말할 때 손 제스처
        if(tr.laugh&&talking){const b=Math.abs(Math.sin(st.t*15));y=b*.1;aL=-2.6;aR=-2.6;aLz=.5;aRz=-.5;lean=-.1;}
        if(tr.question&&talking){headZ=.3*Math.min(1,(st.t-p.lastTalk)*3);aR=-1.9;aRz=-.9;} // 고개 갸웃 + 머리 긁적
        if(tr.shout&&talking){y=Math.abs(Math.sin(st.t*20))*.06;aR=-2.4+Math.sin(st.t*18)*.4;aRz=-.3;lean=.12;}
        if(tr.love&&talking){aL=-1.3;aR=-1.3;aLz=.9;aRz=-.9;}                     // 하트: 두 팔 모으기
        if(p.slot===0&&!talking&&p.cluster.kind==='talk'){aL=-.15;aR=-.15;}
      }
      R.armL.rotation.x=aL;R.armR.rotation.x=aR;R.armL.rotation.z=aLz;R.armR.rotation.z=aRz;
      R.legL.rotation.x=sw;R.legR.rotation.x=-sw;R.head.rotation.x=headX;R.head.rotation.z=headZ;R.chest.rotation.x=lean;
      p.g.position.y=y;
      if(p.sentTarget)p.mat.color.lerp(p.sentTarget,Math.min(1,dt*3.5));
    });
    if(st.t-(st.lastRegroup||0)>1){st.lastRegroup=st.t;regroup();}
    if(st.people.length>3&&st.t-st.lastChat>.34){st.lastChat=st.t;speak();}
    const W=st.W,H=st.H;
    st.bub=st.bub.filter(b=>{
      if(st.t-b.born>b.life){b.el.classList.remove('on');b.el.classList.add('off');setTimeout(()=>b.el.remove(),500);return false;}
      const [x,y]=project(b.p,tmp);
      const bw=b.el.offsetWidth,bh=b.el.offsetHeight;
      const px=Math.max(bw/2+10,Math.min(W-bw/2-10,x)),py=Math.max(bh+22,Math.min(H-8,y));
      b.el.style.transform=`translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
      b.el.style.setProperty('--tx',`${Math.max(-bw/2+16,Math.min(bw/2-16,x-px)).toFixed(1)}px`);
      const sk=b.p.sentKey;if(sk&&sk!=='neu'&&b.el.dataset.s!==sk)b.el.dataset.s=sk;
      return true;
    });
    renderer.render(scene,cam);
    st.raf=requestAnimationFrame(loop);
  }

  function resize(){if(!st)return;const w=st.el.clientWidth,h=st.el.clientHeight;if(!w||!h)return;st.W=w;st.H=h;st.renderer.setSize(w,h);fitCam(st.cam,w,h);}

  window.Crowd={
    async start(el){
      this.stop();if(!el)return;
      try{await loadThree();}catch(e){return;}
      const s=makeScene(el);
      // 시간순 대화 무리: 왼쪽(과거) → 오른쪽(최근), 앞뒤로 엇갈리게
      const xs=[-10,-6.2,-2.4,1.4,5.2,8.8],zs=[-1.6,2.2,-2.6,1.8,-1.9,2.4];
      s.talk=xs.map((x,i)=>({kind:'talk',x,z:zs[i],r:1.45,members:[]}));
      s.wander=[{kind:'wander',x:-4,z:5.5,r:1,members:[]},{kind:'wander',x:4,z:-5.8,r:1,members:[]}];
      Object.assign(s,{people:[],bub:[],queue:[],seen:new Set(),t:0,lastSpawn:0,lastChat:0,tmin:Infinity,tmax:-Infinity,tmp:new s.T.Vector3(),tmp2:new s.T.Vector3()});
      s.timeRank=t=>s.tmax>s.tmin&&t?(t-s.tmin)/(s.tmax-s.tmin):.5;
      st=s;st.onR=resize;window.addEventListener('resize',st.onR);
      if(window.ResizeObserver){st.ro=new ResizeObserver(resize);st.ro.observe(el);}
      st.raf=requestAnimationFrame(loop);
    },
    feed(count,max,items){
      if(!st||!Array.isArray(items))return;
      const cap=Math.min(CAP,Math.max(24,Math.round(max/10)));
      const want=Math.min(cap,Math.ceil(cap*count/Math.max(1,max)));
      items.forEach(c=>{const t=c.publishedAt?Date.parse(c.publishedAt):0;if(t){st.tmin=Math.min(st.tmin,t);st.tmax=Math.max(st.tmax,t);}});
      const need=Math.max(0,want-st.people.length-st.queue.length);
      const fresh=items.filter(c=>c&&c.text&&!st.seen.has(c));
      const byLike=[...fresh].sort((a,b)=>(b.likes||0)-(a.likes||0));
      const top=byLike.slice(0,Math.ceil(need/2));
      const rest=fresh.filter(c=>!top.includes(c)).sort(()=>Math.random()-.5).slice(0,need-top.length);
      // 오래된 댓글부터 입장(시간 흐름처럼)
      [...top,...rest].sort((a,b)=>(Date.parse(a.publishedAt)||0)-(Date.parse(b.publishedAt)||0)).forEach(c=>{st.seen.add(c);st.queue.push(c);});
    },
    colorize(data){
      if(!st||!Array.isArray(data))return;
      const m=new Map(data.map(d=>[d.text,d.sentiment]));
      const order=[...st.people].sort((a,b)=>a.g.position.x-b.g.position.x);
      order.forEach((p,i)=>setTimeout(()=>{if(!st)return;const k=K[m.get(p.c.text)]||'neu';p.sentKey=k;p.sentTarget=lin(COL[k]);},i*16));
      st.colorData=m;
    },
    active(){return !!st;},
    stop(){
      if(!st)return;cancelAnimationFrame(st.raf);window.removeEventListener('resize',st.onR);st.ro&&st.ro.disconnect();
      try{st.renderer.dispose();st.renderer.forceContextLoss&&st.renderer.forceContextLoss();}catch(e){}
      st.el.innerHTML='';st=null;
    }
  };
})();
