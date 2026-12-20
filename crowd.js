/* Crowd — 여론 군중 시뮬레이션 (Three.js)
   사람 한 명 = 실제 수집된 댓글 하나.
   [수집 중] 댓글이 모이는 만큼 회색 사람들이 모여든다.
   [분석 후] 시계가 영상 첫 댓글 시점부터 가장 최근 댓글 시점까지 흐르며, 각 댓글이 쓰인 시각에
            그 사람이 오른쪽 문(=지금)으로 들어와 자기 시간대 무리로 간다. 배속(0.5~8x)·일시정지·되감기·탐색 가능.
   - 가로축 = 시간: 왼쪽 무리일수록 오래된 댓글, 오른쪽일수록 최근 댓글.
   - 색: 긍정 파랑 / 부정 빨강 / 중립 흰색. 강한 감정은 진하게, 약한 감정은 조금 옅게. (분석 전은 회색)
   - 감정 강도 반응: 강한 긍정=폴짝 환호, 강한 부정=발 구르며 몸을 흔듦, 약한 감정=가볍게 끄덕.
   - 무리 중심엔 좋아요가 가장 많은 댓글, 사람·말풍선 크기는 좋아요 비례.
   - 댓글 특성: 웃음=들썩, 질문=갸웃+물음표, 하트/칭찬=하트, 타임스탬프=▶칩, 답글 많은 댓글=답글 배지, 이모지만=이모지 말풍선.
   API: start(el)→Promise · feed(count,max,items) · colorize(data) · timeline(data) · active() · stop() */
(function(){
  const THREE_URL='https://unpkg.com/three@0.149.0/build/three.min.js';
  let loading=null;
  const loadThree=()=>window.THREE?Promise.resolve():(loading||(loading=new Promise((res,rej)=>{const s=document.createElement('script');s.src=THREE_URL;s.onload=res;s.onerror=rej;document.head.appendChild(s);})));

  const CAP=110,PLAY_SEC=45; // 1배속 기준 전체 재생 45초
  const COL={base:0x6e7178,neu:0xf1f2f4,pos2:0x1747b8,pos1:0x3d68cc,neg2:0xb4161d,neg1:0xc94a50};
  const K={Positive:'pos',Negative:'neg',Neutral:'neu'};
  const DOOR={x:12.6,z:-1.2};
  const lin=h=>new window.THREE.Color(h).convertSRGBToLinear();
  let st=null;

  function clean(t){const d=document.createElement('div');d.innerHTML=String(t||'').replace(/<br\s*\/?>/gi,' ');return (d.textContent||'').replace(/#[0-9]+\b/g,'').replace(/\s+/g,' ').trim();}
  function traits(c){
    const t=clean(c.text);
    const ts=(t.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/)||[])[1]||'';
    return {t,ts,emojiOnly:t.length>0&&/^[\p{Extended_Pictographic}\s\u200d\ufe0f]+$/u.test(t),
      laugh:/(ㅋ{2,}|ㅎ{3,}|lol)/i.test(t),question:/\?|궁금|뭐임|왜요|인가요|일까/.test(t),
      love:/❤|♥|💕|사랑|최고|고마워|감사|응원/.test(t),
      likes:c.likes||0,reply:c.replyCount||0,time:c.publishedAt?Date.parse(c.publishedAt):0};
  }
  const short=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
  const escH=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmtK=n=>n>=10000?(n/10000).toFixed(1).replace('.0','')+'만':n>=1000?(n/1000).toFixed(1).replace('.0','')+'천':n.toLocaleString();
  const pad=n=>String(n).padStart(2,'0');
  const fmtClock=t=>{const d=new Date(t);return {d:`${d.getFullYear()}.${pad(d.getMonth()+1)}.${pad(d.getDate())}`,h:`${pad(d.getHours())}:${pad(d.getMinutes())}`};};
  const fmtSpan=ms=>{const m=Math.floor(ms/60000);if(m<60)return `${m}분`;const h=Math.floor(m/60);if(h<48)return `${h}시간 ${m%60}분`;return `${Math.floor(h/24)}일 ${h%24}시간`;};

  function fitCam(cam,W,H){
    const T=window.THREE;cam.aspect=W/H;
    const half=14.2,tan=Math.tan(cam.fov*Math.PI/360);
    const dist=Math.max(20,Math.min(60,half/(tan*cam.aspect)*1.02));
    cam.position.copy(new T.Vector3(0,.5,.866).normalize().multiplyScalar(dist));cam.lookAt(0,.9,-3);cam.updateProjectionMatrix();
  }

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
    // 몸통: 아래는 둥글고 목으로 갈수록 좁아지는 원통(선반 회전체)
    const prof=[[0,0],[.17,.012],[.27,.07],[.31,.18],[.315,.34],[.3,.58],[.27,.8],[.22,.97],[.15,1.08],[.08,1.13],[0,1.145]].map(([r,y])=>new T.Vector2(r,y));
    const geo={body:new T.LatheGeometry(prof,40),head:new T.SphereGeometry(.25,32,24)};
    // 3D 문
    const frameMat=new T.MeshStandardMaterial({color:0x2a2c31,roughness:.55,metalness:.15});
    const doorMat=new T.MeshStandardMaterial({color:0x33353b,roughness:.45,metalness:.1});
    const door=new T.Group();door.position.set(DOOR.x,0,DOOR.z);door.rotation.y=-Math.PI/2+.35;
    const fw=1.5,fh=2.9,ft=.16;
    const postL=new T.Mesh(new T.BoxGeometry(ft,fh,ft*1.6),frameMat);postL.position.set(-fw/2,fh/2,0);
    const postR=postL.clone();postR.position.x=fw/2;
    const lintel=new T.Mesh(new T.BoxGeometry(fw+ft,ft,ft*1.6),frameMat);lintel.position.set(0,fh,0);
    const sill=new T.Mesh(new T.BoxGeometry(fw+ft+.4,.05,.7),frameMat);sill.position.set(0,.025,0);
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
    return {T,renderer,scene,cam,geo,bubbles,W,H,el,door:{hinge,glow,light:doorLight,open:0,until:0}};
  }

  /* ── 사람 ── */
  function colorOf(sent,strength){
    if(!sent)return COL.base;
    if(sent==='neu')return COL.neu;
    return COL[sent+(strength>=2?'2':'1')];
  }
  function newPerson(c,opt={}){
    const {T,geo,scene}=st;
    const tr=traits(c);
    const mat=new T.MeshPhysicalMaterial({color:lin(COL.base),roughness:.4,metalness:0,clearcoat:.4,clearcoatRoughness:.35,sheen:.25});
    const g=new T.Group();
    const body=new T.Mesh(geo.body,mat);body.castShadow=true;
    const head=new T.Mesh(geo.head,mat);head.position.y=1.43;head.castShadow=true;
    g.add(body,head);
    const rank=st.timeRank(tr.time);
    const viaDoor=opt.viaDoor!=null?opt.viaDoor:rank>=.5;
    if(opt.instant){}else if(viaDoor){g.position.set(DOOR.x+.9,0,DOOR.z-.6);st.door.until=st.t+1.4;}
    else g.position.set(-19-Math.random()*3,0,(Math.random()-.5)*10);
    g.scale.setScalar(viaDoor||opt.instant?1:.001);
    scene.add(g);
    const size=.95+Math.min(.4,Math.log10(1+tr.likes)*.12);
    const p={g,mat,head,body,c,tr,size,rank,phase:Math.random()*6.28,born:st.t,cluster:null,slot:0,sent:null,strength:0,lastTalk:-9,
      viaDoor,stage:viaDoor&&!opt.instant?0:1,run:!opt.instant&&rank>.92,leaving:0};
    const cl=st.talk[Math.min(st.talk.length-1,Math.floor(rank*st.talk.length))];
    p.cluster=cl;cl.members.push(p);resort(cl);
    if(st.sentMap)paint(p,true);
    if(opt.instant){slotPos(p,st.tmp);g.position.set(st.tmp.x,0,st.tmp.z);}
    st.people.push(p);return p;
  }
  function paint(p,now){
    const s=st.sentMap.get(p.c.text);if(!s)return;
    p.sent=K[s.sentiment]||'neu';p.strength=s.strength??(p.sent==='neu'?0:1);
    p.target=lin(colorOf(p.sent,p.strength));if(now)p.mat.color.copy(p.target);
  }
  function resort(cl){cl.members.sort((a,b)=>b.tr.likes-a.tr.likes);cl.members.forEach((m,i)=>m.slot=i);}
  function removePerson(p){
    st.scene.remove(p.g);p.mat.dispose();
    const m=p.cluster.members;m.splice(m.indexOf(p),1);resort(p.cluster);
    st.bub=st.bub.filter(b=>{if(b.p===p){b.el.remove();return false;}return true;});
  }
  function regroup(){
    st.people.forEach(p=>{
      p.rank=st.timeRank(p.tr.time);
      const want=st.talk[Math.min(st.talk.length-1,Math.floor(p.rank*st.talk.length))];
      if(want!==p.cluster){p.cluster.members.splice(p.cluster.members.indexOf(p),1);p.cluster=want;want.members.push(p);}
    });
    st.talk.forEach(resort);
  }
  function slotPos(p,out){
    const c=p.cluster,n=c.members.length;
    if(p.viaDoor&&p.stage===0){out.set(DOOR.x-1.6,0,DOOR.z+.4);return;}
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
      const body=tr.ts?(tr.t.replace(tr.ts,'').trim()||tr.t):tr.t;
      inner=`${tr.ts?`<span class="cb-ts">▶ ${tr.ts}</span>`:''}<span class="cb-t">${escH(short(body,max))}</span>${tr.reply?`<span class="cb-meta"><span>답글 ${fmtK(tr.reply)}</span></span>`:''}`;
    }
    b.innerHTML=`<div class="cb-in">${inner}<i class="cb-tail"></i></div>`;
    if(p.sent)b.dataset.s=p.sent;
    st.bubbles.appendChild(b);
    const o={p,el:b,born:st.t,life:kind==='big'?3.4+lv*.7:1.6,big:kind==='big'};
    st.bub.push(o);p.lastTalk=st.t;
    requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add('on')));
    return o;
  }
  function project(p,out){out.copy(p.g.position);out.y=1.95*p.size+p.g.position.y;out.project(st.cam);return [(out.x*.5+.5)*st.W,(-out.y*.5+.5)*st.H];}
  function speak(){
    const ready=st.people.filter(p=>p.stage===1&&!p.leaving&&st.t-p.born>1.2&&st.t-p.lastTalk>2.6&&!st.bub.some(b=>b.p===p));
    if(!ready.length)return;
    // 좋아요가 많을수록, 감정이 강할수록 자주 말한다
    const w=ready.map(p=>1+Math.log10(1+p.tr.likes)*2+(p.slot===0?2:0)+(p.strength>=2?1.5:0));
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

  /* ── 시계·재생 컨트롤 ── */
  function buildHud(){
    const h=document.createElement('div');h.className='crowd-hud';
    h.innerHTML=`<div class="ch-clock"><div class="ch-face"><i class="ch-hh"></i><i class="ch-mm"></i></div><div><div class="ch-time">--:--</div><div class="ch-date">수집 중</div></div></div>
      <div class="ch-ratio"><div class="ch-bar"><i class="p"></i><i class="u"></i><i class="n"></i></div><div class="ch-nums"></div></div>
      <div class="ch-ctrl" style="display:none"><button class="ch-play" title="재생/일시정지">❚❚</button><div class="ch-speeds">${[.5,1,2,4,8].map(v=>`<button data-v="${v}"${v===1?' class="on"':''}>${v}x</button>`).join('')}</div><button class="ch-re" title="처음부터">↺</button></div>
      <div class="ch-track" style="display:none"><canvas></canvas><i class="ch-head"></i></div>`;
    st.el.appendChild(h);st.hud=h;
    h.querySelector('.ch-play').onclick=()=>{st.paused=!st.paused;h.querySelector('.ch-play').textContent=st.paused?'▶':'❚❚';};
    h.querySelectorAll('.ch-speeds button').forEach(b=>b.onclick=()=>{st.speed=+b.dataset.v;h.querySelectorAll('.ch-speeds button').forEach(x=>x.classList.toggle('on',x===b));});
    h.querySelector('.ch-re').onclick=()=>seek(0);
    const tk=h.querySelector('.ch-track');
    const go=e=>{const r=tk.getBoundingClientRect();seek(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)));};
    tk.onpointerdown=e=>{go(e);tk.setPointerCapture(e.pointerId);tk.onpointermove=go;};
    tk.onpointerup=()=>{tk.onpointermove=null;};
  }
  function updateHud(){
    if(!st.hud)return;
    const H=st.hud;
    const pres=st.people.filter(p=>!p.leaving);
    const c={pos:0,neg:0,neu:0};pres.forEach(p=>{if(p.sent)c[p.sent]++;});
    const n=c.pos+c.neg+c.neu;
    if(n){const [bp,bu,bn]=H.querySelectorAll('.ch-bar i');bp.style.width=c.pos/n*100+'%';bu.style.width=c.neu/n*100+'%';bn.style.width=c.neg/n*100+'%';
      H.querySelector('.ch-nums').innerHTML=`<span class="p">긍정 ${Math.round(c.pos/n*100)}%</span><span class="u">중립 ${Math.round(c.neu/n*100)}%</span><span class="n">부정 ${Math.round(c.neg/n*100)}%</span>`;}
    H.querySelector('.ch-ratio').style.opacity=n?1:0;
    if(st.mode==='play'){
      const now=st.tmin+(st.tmax-st.tmin)*st.prog;const f=fmtClock(now);
      H.querySelector('.ch-time').textContent=f.h;H.querySelector('.ch-date').textContent=`${f.d} · 첫 댓글 +${fmtSpan(now-st.tmin)}`;
      const d=new Date(now);const hh=(d.getHours()%12+d.getMinutes()/60)*30,mm=d.getMinutes()*6;
      H.querySelector('.ch-hh').style.transform=`rotate(${hh}deg)`;H.querySelector('.ch-mm').style.transform=`rotate(${mm}deg)`;
      H.querySelector('.ch-head').style.left=st.prog*100+'%';
    }
  }
  function drawTrack(){
    // 재생 막대 배경: 시간에 따른 긍/부/중 비율 (시계열 '시간 흐름에 따른 감성 여론'과 같은 데이터)
    const cv=st.hud.querySelector('.ch-track canvas');const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;const x=cv.getContext('2d');x.scale(dpr,dpr);
    const B=40,bins=[...Array(B)].map(()=>({p:0,n:0,u:0}));
    st.all.forEach(d=>{const t=Date.parse(d.publishedAt)||0;const i=Math.min(B-1,Math.floor((t-st.tmin)/(st.tmax-st.tmin||1)*B));const k=K[d.sentiment];bins[i][k==='pos'?'p':k==='neg'?'n':'u']++;});
    const mx=Math.max(1,...bins.map(b=>b.p+b.n+b.u));const bw=w/B;
    bins.forEach((b,i)=>{const tot=b.p+b.n+b.u;if(!tot)return;const hh=Math.max(2,(tot/mx)*h);let y=h;
      [['p','#1747b8'],['u','#d9dadd'],['n','#b4161d']].forEach(([k,col])=>{const v=b[k]/tot*hh;x.fillStyle=col;x.globalAlpha=.85;x.fillRect(i*bw+1,y-v,bw-2,v);y-=v;});});
  }
  function seek(prog){
    st.prog=prog;const now=st.tmin+(st.tmax-st.tmin)*prog;
    // 이 시각 이후 댓글은 퇴장, 이전 댓글 중 없는 사람은 제자리에 바로 배치
    [...st.people].forEach(p=>{if(p.tr.time>now)removePerson(p),st.people.splice(st.people.indexOf(p),1);});
    st.sched.forEach(s=>{s.done=s.t<=now;});
    const have=new Set(st.people.map(p=>p.c));
    st.sched.filter(s=>s.done&&!have.has(s.c)).forEach(s=>newPerson(s.c,{instant:true}));
    st.paused=false;st.hud.querySelector('.ch-play').textContent='❚❚';
  }

  /* ── 루프 ── */
  function loop(now){
    if(!st)return;
    const rdt=Math.min(.05,(now-(st.last||now))/1000);st.last=now;
    const dt=rdt;st.t+=dt;
    const {renderer,cam}=st;const tmp=st.tmp,D=st.door;
    if(st.mode==='gather'){
      if(st.queue.length&&st.t-st.lastSpawn>.06){newPerson(st.queue.shift());st.lastSpawn=st.t;}
      if(st.t-(st.lastRegroup||0)>1){st.lastRegroup=st.t;regroup();}
    }else if(st.mode==='play'&&!st.paused){
      st.prog=Math.min(1,st.prog+rdt*st.speed/PLAY_SEC);
      const tnow=st.tmin+(st.tmax-st.tmin)*st.prog;
      let spawned=0;
      for(const s of st.sched){if(!s.done&&s.t<=tnow&&spawned<4){s.done=true;newPerson(s.c,{viaDoor:true});spawned++;}}
      if(st.prog>=1&&!st.endAt)st.endAt=st.t;
      if(st.endAt&&st.t-st.endAt>6){st.endAt=0;seek(0);} // 끝나면 잠시 후 처음부터 반복
    }
    const wantOpen=st.t<D.until?1:0;D.open+=(wantOpen-D.open)*Math.min(1,dt*(wantOpen?5:2.5));
    D.hinge.rotation.y=-D.open*1.75;D.glow.material.opacity=D.open*.5;D.light.intensity=D.open*1.4;
    const walkMul=st.mode==='play'?Math.min(2.2,.8+st.speed*.35):1;

    st.people.forEach(p=>{
      const age=st.t-p.born;p.g.scale.setScalar((p.viaDoor?1:Math.min(1,age*2.2))*p.size);
      slotPos(p,tmp);
      const dx=tmp.x-p.g.position.x,dz=tmp.z-p.g.position.z,dist=Math.hypot(dx,dz);
      if(p.stage===0&&dist<.3)p.stage=1;
      const speed=(p.run?7:(dist>3?4.6:2))*walkMul;
      const sp=dist>.05?Math.min(dist,dt*speed):0;
      if(sp){p.g.position.x+=dx/dist*sp;p.g.position.z+=dz/dist*sp;}
      const moving=dist>.22;if(!moving&&p.stage===1)p.run=false;
      let lx=p.cluster.x,lz=p.cluster.z;
      if(moving){lx=tmp.x;lz=tmp.z;}else if(p.slot===0){lx=p.g.position.x;lz=p.g.position.z+5;}
      const yaw=Math.atan2(lx-p.g.position.x,lz-p.g.position.z);
      p.g.rotation.y+=((yaw-p.g.rotation.y+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*6);
      // 동작: 이동=통통 / 감정 강도·특성별 반응
      const tr=p.tr,talking=st.t-p.lastTalk<1.5;
      let y=0,tiltX=0,tiltZ=0,headX=0,headZ=0;
      if(moving){const ph=st.t*(p.run?16:11)+p.phase;y=Math.abs(Math.sin(ph))*(p.run?.18:.11);tiltZ=Math.sin(ph)*.06;tiltX=.08;}
      else{
        y=Math.sin(st.t*2+p.phase)*.012;headX=Math.sin(st.t*1.8+p.phase)*.08;
        if(p.sent==='pos'&&p.strength>=2)y=Math.max(0,Math.sin(st.t*4.2+p.phase))*.32;           // 강한 긍정: 폴짝 환호
        if(p.sent==='neg'&&p.strength>=2){y=Math.abs(Math.sin(st.t*14+p.phase))*.05;tiltZ=Math.sin(st.t*9+p.phase)*.1;} // 강한 부정: 발 구르며 흔들
        if(talking){headX=Math.sin(st.t*7)*.13;tiltX=-.05;}
        if(tr.laugh&&talking){y=Math.abs(Math.sin(st.t*16))*.12;tiltX=-.12;}
        if(tr.question&&talking){headZ=.32*Math.min(1,(st.t-p.lastTalk)*3);tiltZ=.08;}
        if(p.sent&&p.strength===1&&!talking)headX=Math.sin(st.t*2.6+p.phase)*.12;               // 약한 감정: 가볍게 끄덕
      }
      p.g.position.y=y;p.body.rotation.x=tiltX;p.body.rotation.z=tiltZ;p.head.position.x=tiltZ*-1.2;p.head.rotation.x=headX;p.head.rotation.z=headZ;
      if(p.target)p.mat.color.lerp(p.target,Math.min(1,dt*3.5));
    });
    if(st.people.length>3&&st.t-st.lastChat>.34&&!st.paused){st.lastChat=st.t;speak();}
    const W=st.W,Hh=st.H;
    st.bub=st.bub.filter(b=>{
      if(st.t-b.born>b.life){b.el.classList.remove('on');b.el.classList.add('off');setTimeout(()=>b.el.remove(),500);return false;}
      const [x,y]=project(b.p,tmp);
      const bw=b.el.offsetWidth,bh=b.el.offsetHeight;
      const px=Math.max(bw/2+10,Math.min(W-bw/2-10,x)),py=Math.max(bh+22,Math.min(Hh-8,y));
      b.el.style.transform=`translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
      b.el.style.setProperty('--tx',`${Math.max(-bw/2+16,Math.min(bw/2-16,x-px)).toFixed(1)}px`);
      if(b.p.sent&&b.el.dataset.s!==b.p.sent)b.el.dataset.s=b.p.sent;
      return true;
    });
    if(st.t-(st.lastHud||0)>.1){st.lastHud=st.t;updateHud();}
    renderer.render(st.scene,cam);
    st.raf=requestAnimationFrame(loop);
  }

  function resize(){if(!st)return;const w=st.el.clientWidth,h=st.el.clientHeight;if(!w||!h)return;st.W=w;st.H=h;st.renderer.setSize(w,h);fitCam(st.cam,w,h);if(st.mode==='play')drawTrack();}

  window.Crowd={
    async start(el){
      this.stop();if(!el)return;
      try{await loadThree();}catch(e){return;}
      const s=makeScene(el);
      const xs=[-10,-6.2,-2.4,1.4,5.2,8.8],zs=[-1.6,2.2,-2.6,1.8,-1.9,2.4];
      s.talk=xs.map((x,i)=>({x,z:zs[i],r:1.45,members:[]}));
      Object.assign(s,{people:[],bub:[],queue:[],seen:new Set(),t:0,lastSpawn:0,lastChat:0,tmin:Infinity,tmax:-Infinity,mode:'gather',speed:1,paused:false,prog:0,
        tmp:new s.T.Vector3(),tmp2:new s.T.Vector3()});
      s.timeRank=t=>s.tmax>s.tmin&&t?(t-s.tmin)/(s.tmax-s.tmin):.5;
      st=s;buildHud();st.onR=resize;window.addEventListener('resize',st.onR);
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
      [...top,...rest].sort((a,b)=>(Date.parse(a.publishedAt)||0)-(Date.parse(b.publishedAt)||0)).forEach(c=>{st.seen.add(c);st.queue.push(c);});
    },
    colorize(data){
      if(!st||!Array.isArray(data))return;
      st.sentMap=new Map(data.map(d=>[d.text,d]));
      const order=[...st.people].sort((a,b)=>a.g.position.x-b.g.position.x);
      order.forEach((p,i)=>setTimeout(()=>{if(st)paint(p);},i*16));
    },
    /* 분석 완료 후: 시계를 첫 댓글 시점으로 되돌리고 시간 흐름대로 다시 재생 */
    timeline(data){
      if(!st||!Array.isArray(data)||!data.length)return;
      st.sentMap=new Map(data.map(d=>[d.text,d]));st.all=data;
      const ts=data.map(d=>Date.parse(d.publishedAt)||0).filter(Boolean);
      if(!ts.length)return;
      st.tmin=Math.min(...ts);st.tmax=Math.max(...ts);if(st.tmax===st.tmin)st.tmax=st.tmin+60000;
      // 등장할 사람: 이미 모인 사람(댓글) 유지 + 부족하면 좋아요 상위/무작위로 보충 → 시간순 일정표
      const cap=Math.min(CAP,Math.max(24,Math.round(data.length/10)));
      const pool=new Set(st.people.map(p=>p.c).filter(c=>st.sentMap.has(c.text)));
      const byLike=[...data].sort((a,b)=>(b.likes||0)-(a.likes||0));
      for(const c of byLike){if(pool.size>=Math.ceil(cap/2))break;pool.add(c);}
      const rnd=[...data].sort(()=>Math.random()-.5);
      for(const c of rnd){if(pool.size>=cap)break;pool.add(c);}
      st.sched=[...pool].map(c=>({c,t:Date.parse(c.publishedAt)||st.tmin,done:false})).sort((a,b)=>a.t-b.t);
      // 기존 사람 정리 후 재생 시작
      [...st.people].forEach(p=>removePerson(p));st.people=[];st.queue=[];
      st.mode='play';st.prog=0;st.paused=false;st.endAt=0;
      st.hud.querySelector('.ch-ctrl').style.display='';st.hud.querySelector('.ch-track').style.display='';
      requestAnimationFrame(drawTrack);
    },
    active(){return !!st;},
    stop(){
      if(!st)return;cancelAnimationFrame(st.raf);window.removeEventListener('resize',st.onR);st.ro&&st.ro.disconnect();
      try{st.renderer.dispose();st.renderer.forceContextLoss&&st.renderer.forceContextLoss();}catch(e){}
      st.el.innerHTML='';st=null;
    }
  };
})();
