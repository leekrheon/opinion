/* Crowd — 여론 군중 시뮬레이션 (Three.js + 행위자 기반 힘 모델)
   사람 한 명 = 실제 댓글(또는 그 댓글의 실제 답글) 하나. 미리 정한 무리는 없다.
   각 사람의 움직임은 유튜브 댓글에서 얻는 정보로만 결정된다:
   · 시간(publishedAt)  → 가로 위치. 왼쪽=과거, 오른쪽=최근. 새 댓글은 오른쪽 문(=지금)으로 입장.
   · 주제(키워드)       → 같은 주제를 말한 사람끼리 서로 끌려 자연스러운 무리가 생긴다.
   · 감정(긍/부/중)     → 같은 감정끼리 약하게 끌리고(동종선호), 반대 감정과는 거리를 둔다.
   · 좋아요             → 영향력. 같은 감정의 사람들이 좋아요 많은 사람 주위로 모이고, 몸·말풍선이 커진다.
   · 답글               → 모여 있는 무리 = 답글이 많은 댓글. 가운데가 원댓글 작성자, 둘러선 사람이 실제 답글 작성자다(재생 화면).
                         답글이 없는 사람은 무리를 짓지 않고 자기 시간대 근처를 거닌다.
   · 세부 감정(AI)      → 동작. 분노=주먹 흔들기·던지기, 실망=고개 떨굼, 불안=머리 감싸고 두리번, 조롱=손가락질하며 비웃기,
                         혐오=고개 돌리고 밀어내기, 응원=두 팔 흔들기, 호감=머리 위 하트, 유머=배 잡고 웃기. AI가 고른 감정이 없으면 동작도 없다.
   · 감정 강도(AI 1/2)  → 색 농도와 반응 크기.
   · 감정 전염          → 누군가 반응하면 주변의 같은 감정은 따라 하고, 반대 감정은 물러서며, 중립은 그쪽을 본다.
   API: start(el)→Promise · feed(count,max,items) · colorize(data) · timeline(data) · active() · stop() */
(function(){
  const THREE_URL='https://unpkg.com/three@0.149.0/build/three.min.js';
  let loading=null;
  const loadThree=()=>window.THREE?Promise.resolve():(loading||(loading=new Promise((res,rej)=>{const s=document.createElement('script');s.src=THREE_URL;s.crossOrigin='anonymous';s.integrity='sha384-RRHfJ6w1mTlKUBMYT/hvnRiOzEB/vyRV3DrQOseb6oYfvaZSfdd0byS4bHps0k2R';s.onload=res;s.onerror=rej;document.head.appendChild(s);})));

  const CAP=120,PLAY_SEC=45,MAX_BIG=12,MAX_REPLY=5,MAX_THREAD=6;
  const COL={base:0x4b4e55,neu:0x8c9098,pos2:0x0f9a5c,pos1:0x3fb27f,neg2:0xd32f36,neg1:0xe2666b}; // 사이트 차트 색(DS_C)과 동일, 약한 감정은 옅게
  const K={Positive:'pos',Negative:'neg',Neutral:'neu'};
  const DOOR={x:12.6,z:-1.2,ry:-Math.PI/2+.35},X0=-11.5,X1=9.5;
  const DN={x:Math.sin(DOOR.ry),z:Math.cos(DOOR.ry)}; // 문 앞쪽(방 안쪽) 방향
  const lin=h=>new window.THREE.Color(h).convertSRGBToLinear();
  let st=null;

  /* ── 텍스트 분석 ── */
  function clean(t){return String(t||'').replace(/<br\s*\/?>/gi,' ').replace(/#[0-9]+\b/g,'').replace(/\s+/g,' ').trim();}
  const STOP=new Set('진짜 너무 정말 그냥 이거 저거 그거 이건 근데 그리고 하지만 우리 저는 제가 나는 내가 이제 지금 오늘 영상 사람 생각 아니 이런 저런 그런 다들 뭔가 완전 약간 많이 계속 하는 있는 없는 같은 같아요 같다 해서 하고 해요 합니다 입니다 있어요 없어요 그래서 때문 정도 진심 ㅋㅋ ㅎㅎ'.split(' '));
  const JOSA=/(은|는|이|가|을|를|에|의|도|로|으로|과|와|요|에서|한테|까지|부터|만|이랑|랑|이다|다|네|죠|지|해|어|아|게|고)$/;
  function tokens(t){return (t.match(/[가-힣]{2,}/g)||[]).map(w=>{for(let i=0;i<2&&w.length>2;i++)w=w.replace(JOSA,'');return w;}).filter(w=>w.length>=2&&!STOP.has(w));}
  function traits(c){
    const t=clean(c.text);
    const ts=(t.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/)||[])[1]||'';
    return {t,ts,tok:tokens(t),emojiOnly:t.length>0&&/^[\p{Extended_Pictographic}\s\u200d\ufe0f]+$/u.test(t),
      laugh:/(ㅋ{2,}|ㅎ{3,}|lol)/i.test(t),question:/\?|궁금|뭐임|왜요|인가요|일까/.test(t),
      love:/❤|♥|💕|사랑|최고|고마워|감사|응원/.test(t),
      likes:c.likes||0,reply:c.replyCount||0,time:c.publishedAt?Date.parse(c.publishedAt):0};
  }
  // 타이핑 효과: 글자마다 순서대로 나타나게(말풍선 크기는 처음부터 고정되어 흔들리지 않음)
  const typeHTML=t=>[...t].map((ch,i)=>`<i class="ty" style="animation-delay:${(.12+i*.022).toFixed(3)}s">${escH(ch)}</i>`).join('');
  const short=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
  const escH=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmtK=n=>n>=10000?(n/10000).toFixed(1).replace('.0','')+'만':n>=1000?(n/1000).toFixed(1).replace('.0','')+'천':n.toLocaleString();
  const pad=n=>String(n).padStart(2,'0');
  const fmtClock=t=>{const d=new Date(t);return {d:`${d.getFullYear()}.${pad(d.getMonth()+1)}.${pad(d.getDate())}`,h:`${pad(d.getHours())}:${pad(d.getMinutes())}`};};
  const fmtSpan=ms=>{const m=Math.floor(ms/60000);if(m<60)return `${m}분`;const h=Math.floor(m/60);if(h<48)return `${h}시간 ${m%60}분`;return `${Math.floor(h/24)}일 ${h%24}시간`;};

  function fitCam(cam,W,H){
    const T=window.THREE;cam.aspect=W/H;
    const half=14.2,tan=Math.tan(cam.fov*Math.PI/360);
    const narrow=W/H<1.1,z=(st?st.zoom||1:1)*(narrow?1.2:1),px=(st?st.panX||0:0)+(narrow&&st?st.autoX||0:0),pz=st?st.panZ||0:0;
    const dist=Math.max(20,Math.min(95,half/(tan*cam.aspect)*1.02))/z;
    const ey=Math.max(.5,Math.min(.9,.5+(2.4-cam.aspect)*.35)); // 세로로 긴 화면일수록 위에서 내려다봐 바닥을 크게
    cam.position.copy(new T.Vector3(0,ey,.866).normalize().multiplyScalar(dist)).add(new T.Vector3(px,0,pz-3+3));cam.lookAt(px,.9,-3+pz);cam.updateProjectionMatrix();
  }

  function makeScene(el){
    const T=window.THREE;
    const W=el.clientWidth||800,H=el.clientHeight||360;
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    renderer.setSize(W,H);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.8;renderer.physicallyCorrectLights=false;
    el.appendChild(renderer.domElement);
    const scene=new T.Scene();const LIGHT=false;
    const cam=new T.PerspectiveCamera(28,W/H,.1,200);fitCam(cam,W,H);
    scene.add(new T.HemisphereLight(0xffffff,0x2c2e34,.55));
    const sun=new T.DirectionalLight(0xffffff,1.15);sun.position.set(5,15,9);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,1024);sun.shadow.radius=5;sun.shadow.bias=-.0005;const sc=sun.shadow.camera;sc.left=-18;sc.right=18;sc.top=12;sc.bottom=-12;
    scene.add(sun);
    const rim=new T.DirectionalLight(0xa9bcff,.4);rim.position.set(-9,6,-10);scene.add(rim);
    const ground=new T.Mesh(new T.PlaneGeometry(90,60),new T.ShadowMaterial({opacity:LIGHT?.22:.34}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
    // 바닥: 가운데가 살짝 밝은 원형 그라데이션(깊이감)
    {const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const gr=x.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,LIGHT?'rgba(255,255,255,.6)':'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,256,256);
     const fl=new T.Mesh(new T.PlaneGeometry(40,22),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));fl.rotation.x=-Math.PI/2;fl.position.set(0,.002,-.5);scene.add(fl);}
    // 발밑 접지 그림자 텍스처
    const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const gr=x.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
    /* 픽토그램 사람: 둥근 사각형을 두께 있게 압출(ExtrudeGeometry, 베벨)한 몸통·팔·다리 + 원판 머리.
       팔·다리는 어깨·엉덩이를 축으로 회전하도록 위쪽 끝을 원점에 둔다. */
    const DEP=.2,BEV=.025;
    const rr=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;};
    const ex=(shape)=>{const g=new T.ExtrudeGeometry(shape,{depth:DEP-BEV*2,bevelEnabled:true,bevelThickness:BEV,bevelSize:BEV,bevelSegments:3,curveSegments:8});g.translate(0,0,-(DEP-BEV*2)/2);g.computeVertexNormals();return g;};
    const head=new T.CylinderGeometry(.165,.165,DEP,40,1);head.rotateX(Math.PI/2);
    const geo={torso:ex(rr(.46,.56,.1)),arm:ex(rr(.12,.54,.055)),leg:ex(rr(.16,.74,.07)),head};
    const frameMat=new T.MeshStandardMaterial({color:LIGHT?0xd9dde3:0x2a2c31,roughness:.55,metalness:.15});
    const doorMat=new T.MeshStandardMaterial({color:LIGHT?0xeef0f3:0x33353b,roughness:.45,metalness:.1});
    const door=new T.Group();door.position.set(DOOR.x,0,DOOR.z);door.rotation.y=DOOR.ry;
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
    return {T,renderer,scene,cam,geo,bubbles,W,H,el,blobTex:blob,blobGeo:new T.PlaneGeometry(.9,.9),door:{hinge,glow,light:doorLight,open:0,until:0}};
  }

  /* ── 주제 추출: 전체 댓글에서 많이 나온 키워드 상위 10개 = 주제 ── */
  function buildTopics(list){
    const f=new Map();list.forEach(c=>new Set(tokens(clean(c.text))).forEach(w=>f.set(w,(f.get(w)||0)+1)));
    st.topics=[...f.entries()].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([w])=>w);
    st.people.forEach(p=>p.topic=topicOf(p.tr));
  }
  /* 깊이(앞뒤) = 주제: 주제마다 고유한 줄(z). 주제 없는 댓글은 가운데 */
  function laneZ(p){if(p.parent)return null;if(p.topic==null)return 0;const k=st.topics?st.topics.length:1;return -6+(p.topic+.5)*(12/Math.max(1,k));}
  function topicOf(tr){if(!st.topics)return null;for(const w of tr.tok){const i=st.topics.indexOf(w);if(i>=0)return i;}return null;}

  /* ── 사람 ── */
  function colorOf(sent,strength){if(!sent)return COL.base;if(sent==='neu')return COL.neu;return COL[sent+(strength>=2?'2':'1')];}
  function newPerson(c,opt={}){
    const {T,geo,scene}=st;
    const tr=traits(c);
    const mat=new T.MeshPhysicalMaterial({color:lin(COL.base),roughness:.5,metalness:0,clearcoat:.2,clearcoatRoughness:.4});
    const g=new T.Group();
    const M=(gg)=>{const m=new T.Mesh(gg,mat);m.castShadow=true;return m;};
    const body=new T.Group();body.position.y=.76;g.add(body);           // 상체(엉덩이 기준)
    const torso=M(geo.torso);torso.position.y=.56;body.add(torso);
    const head=M(geo.head);head.position.y=.56+.22;body.add(head);
    const limb=(gg,x,y,parentG)=>{const pv=new T.Group();pv.position.set(x,y,0);pv.add(M(gg));parentG.add(pv);return pv;};
    const armL=limb(geo.arm,-.3,.53,body),armR=limb(geo.arm,.3,.53,body);
    const legL=limb(geo.leg,-.11,.78,g),legR=limb(geo.leg,.11,.78,g);
    const headBase=head.position.y;
    const sh=new T.Mesh(st.blobGeo,new T.MeshBasicMaterial({map:st.blobTex,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.004;g.add(sh);
    const parent=opt.parent||null;
    const rank=st.timeRank(tr.time);
    const viaDoor=!opt.instant; // 예외 없이 모두 문으로 입장(구간 이동 시에만 즉시 배치)
    if(opt.instant){const x=parent?parent.g.position.x+.9:X0+rank*(X1-X0);const tp=topicOf(tr);const k=st.topics?st.topics.length:1;g.position.set(x,0,parent?parent.g.position.z+.5:(Math.random()-.5)*11);const an=!parent&&st.threads&&st.threads.get(c);if(an)g.position.set(an.x,0,an.z);}
    else if(viaDoor){g.position.set(DOOR.x-DN.x*.15,0,DOOR.z-DN.z*.15);st.door.until=st.t+1.6;}
    else g.position.set(-19,0,(Math.random()-.5)*10);
    g.scale.setScalar(viaDoor||opt.instant?1:.001);
    scene.add(g);
    const lead=!parent&&st.threads&&st.threads.has(c);const size=parent?.95:(lead?1.12:.95)+Math.min(lead?.3:.4,Math.log10(1+tr.likes)*.12); // 무리 가운데(원댓글)는 조금 크게
    const p={g,mat,head,body,armL,armR,legL,legR,headBase,c,tr,size,rank,parent,kids:[],topic:topicOf(tr),phase:Math.random()*6.28,born:st.t,
      vx:0,vz:0,sent:null,strength:0,lastTalk:-9,react:null,reactUntil:0,reactSrc:null,viaDoor,run:!opt.instant&&rank>.92&&!parent,
      infl:Math.log10(1+tr.likes),pace:.8+Math.random()*.35,entry:null,rz:(Math.random()-.5)*11};
    p.strideK=.85+Math.random()*.3;p.walkPh=Math.random()*Math.PI*2; // 사람마다 보폭·발 위상 다르게
    p.inTh=!!(st.threads&&(parent||st.threads.has(c))); // 답글 대화 무리: 거니는 사람들이 길을 비켜 준다
    if(viaDoor)p.entry={t0:opt.entryT0||st.t,dur:(opt.entryDur||1.5)/p.pace,lat:opt.entryLat||0};
    if(parent){parent.kids.push(p);if(opt.instant){const q=slotOf(p);g.position.set(q.x,0,q.z);}}
    if(st.sentMap)paint(p,true);
    st.people.push(p);return p;
  }
  /* 세부 감정 → 동작. 값은 댓글 분석 AI가 고른 것만 쓴다 */
  const EMO={A:['분노','fist',1.9],D:['실망·서운함','slump',3.2],W:['불안·걱정','worry',2.8],M:['경멸·조롱','scorn',2.4],H:['혐오·비난','disgust',2.4],C:['동정·응원','cheer',2.6],L:['기대·호감','heart',2.6],F:['유머·밈','laugh',1.8]};
  function actOf(p){
    const e=EMO[p.emo];
    if(e)return p.emo==='A'&&p.strength>=2?['throw',1.15]:[e[1],e[2]];
    return !st.hasEmo&&p.strength>=2?(p.sent==='pos'?['laugh',1.8]:p.sent==='neg'?['throw',1.15]:null):null; // 세부 감정이 없는 예전 기록
  }
  /* u=0~1 진행도. y=위로, tx/tz=몸 기울기, h*=고개, aL·aR=팔 들기(음수=위), zL·zR=팔 벌림 */
  function pose(k,u,t,ph){
    const e=Math.min(1,u*6,(1-u)*6),S=(f,a)=>Math.sin(t*f+ph)*a;
    const q=k==='fist'?{y:Math.abs(S(9,.04)),tx:.1,hx:.05,aR:-2.35+S(13,.4),aL:-.25,zR:.05,zL:-.2}
      :k==='slump'?{tx:.3,hx:.55,hy:S(2.6,.22),aL:-.3,aR:-.3,zL:.04,zR:-.04}
      :k==='worry'?{tz:S(16,.025),tx:.08,hx:.1,hy:S(3.4,.65),aL:-2.6,aR:-2.6,zL:.5,zR:-.5}
      :k==='scorn'?{y:Math.abs(S(11,.025)),tx:-.16,hx:-.2+S(11,.06),aR:-1.5+S(7,.14),zR:0,aL:-.2,zL:-.3}
      :k==='disgust'?{tx:-.24,hy:.95,hx:.05,aL:-1.4+S(6,.2),aR:-1.4+S(6,.2),zL:0,zR:0}
      :k==='cheer'?{y:Math.abs(S(5,.09)),tz:S(5,.07),aL:-2.95,aR:-2.95,zL:-.2+S(5,.35),zR:.2+S(5,.35)}
      :k==='heart'?{y:Math.abs(S(3.5,.03)),tz:S(3.5,.12),aL:-2.8,aR:-2.8,zL:.55,zR:-.55}:{};
    const o={};['y','tx','tz','hx','hy'].forEach(n=>o[n]=(q[n]||0)*e);['aL','aR','zL','zR'].forEach(n=>o[n]=q[n]||0);return o;
  }
  function paint(p,now){
    const s=st.sentMap.get(p.c.text);if(!s)return;
    p.sent=K[s.sentiment]||'neu';p.strength=s.strength??(p.sent==='neu'?0:1);p.emo=EMO[s.emotion]?s.emotion:'';
    p.target=lin(colorOf(p.sent,p.strength));if(now)p.mat.color.copy(p.target);
  }
  function removePerson(p){
    st.scene.remove(p.g);p.mat.dispose();
    if(p.parent)p.parent.kids=p.parent.kids.filter(k=>k!==p);
    p.kids.forEach(k=>k.parent=null);
    st.bub=st.bub.filter(b=>{if(b.p===p){b.el.remove();return false;}return true;});
    const i=st.people.indexOf(p);if(i>=0)st.people.splice(i,1);
  }

  /* ── 행동 모델: 걷기 → 상대에게 다가가기 → 대화 → 다음 상대 ──
     누구에게 다가갈지는 댓글 정보로 점수화한다:
       같은 주제 +3 · 같은 감정 +1.5 · 반대 감정 -2 · 상대의 좋아요(영향력) +0.7×log · 거리 -0.22/m
       · 상대 주변에 이미 3명 이상이면 제외 · 최근 대화한 상대 -4 · 나를 찾아오는 사람 +2. 답글 작성자는 원댓글과 대화.
       마땅한 상대가 없으면 자기 시간대·주제 쪽으로 산책. */
  const RX0=-13,RX1=12,RZ0=-6.8,RZ1=6.2;
  function pctRank(t){const A=st.sortedT;if(!A||!A.length)return st.timeRank(t);let lo=0,hi=A.length;while(lo<hi){const m=(lo+hi)>>1;if(A[m]<t)lo=m+1;else hi=m;}return lo/Math.max(1,A.length-1);}
  /* 산책 기준점: 가로 = 댓글 순서(시간순 백분위 → 방 전체를 고르게 씀), 깊이 = 주제 */
  /* 답글 대화: 원댓글 작성자는 정해진 자리(anchor)에, 답글 작성자는 그 둘레에 선다 */
  function slotOf(p){
    const th=st.threads&&st.threads.get(p.parent.c);const n=th?th.n:Math.max(1,p.parent.kids.length),i=Math.max(0,th?th.kids.indexOf(p.c):p.parent.kids.indexOf(p));
    const R=(.98+.07*n)*st.cs,a=Math.PI/2+Math.PI/n+i/n*Math.PI*2,q=th||p.parent.g.position;return {x:q.x+Math.cos(a)*R,z:q.z+Math.sin(a)*R*.9};
  }
  const anchorOf=p=>{const t=!p.parent&&st.threads&&st.threads.get(p.c);return t||null;};
  function homeOf(a){const an=anchorOf(a);if(an)return {x:an.x,z:an.z};const k=st.topics?st.topics.length:1;return {x:X0+Math.min(1,pctRank(a.tr.time))*(X1-X0),z:a.rz};}
  function choose(a){
    let best=null,bs=-1e9;const h=homeOf(a);
    for(const b of st.people){
      if(b===a||b.parent)continue;
      const d=Math.hypot(b.g.position.x-h.x,b.g.position.z-h.z);if(d>6)continue; // 내 시간대·주제 근처의 사람 중에서
      let aud=0;for(const q of st.people)if(q.goal===b)aud++;if(aud>=5)continue;
      let sc=-d*.22+b.infl*.7;
      if(a.topic!=null&&a.topic===b.topic)sc+=3;
      if(a.sent&&b.sent){if(a.sent===b.sent)sc+=1.5;else if(a.sent!=='neu'&&b.sent!=='neu')sc-=2;}
      if(a.met&&a.met.get(b)>st.t-25)sc-=4;
      if(b.goal===a)sc+=2;
      if(sc>bs){bs=sc;best=b;}
    }
    return bs>-.5?best:null;
  }
  function think(a){
    if(a.parent){a.state='talk';a.goal=a.parent;return;}
    if(anchorOf(a)){a.state=a.kids.length?'talk':'stroll';a.goal=null;return;}
    if(a.huddle&&st.t<a.huddleUntil)return;
    if(a.state==='talk'&&st.t<a.until&&a.goal&&a.goal.g.parent)return;
    if(a.state==='talk'){if(a.goal)(a.met||(a.met=new Map())).set(a.goal,st.t);a.goal=null;a.state='walk';a.nextThink=st.t+4+Math.random()*5;}
    if(a.state==='approach'&&a.goal&&a.goal.g.parent&&st.t<a.nextThink)return;
    if(st.t<(a.nextThink||0))return;
    a.goal=st.mode==='play'?null:choose(a); // 재생 화면에서는 답글 대화만 무리를 이룬다
    a.state=a.goal?'approach':'stroll';a.nextThink=st.t+(a.goal?10:6+Math.random()*6);
    if(!a.goal){const h=homeOf(a);if(st.t<(a.huddleCool||0))a.rz=(Math.random()-.5)*11;a.wp={x:h.x+Math.sin(a.phase*7+st.t*.1)*2.5,z:h.z+Math.cos(a.phase*5+st.t*.1)*1.5};}
  }
  function simulate(dt,walkMul){
    const P=st.people;
    for(const a of P){
      if(st.t-(a.lastThink||0)>.5){a.lastThink=st.t;think(a);}
      let fx=0,fz=0;const ax=a.g.position.x,az=a.g.position.z;
      if(a.entry){const k=(st.t-a.entry.t0)/a.entry.dur;
        if(k<1){a.fx=a.fz=0;a.inDoor=true;continue;}a.entry=null;a.inDoor=false;}
      // 문 앞 통로(문틀 폭, 앞으로 2.6m)에 서 있는 사람은 옆으로 비켜 준다
      {const rx=ax-DOOR.x,rz=az-DOOR.z,f=rx*DN.x+rz*DN.z,l=rx*DN.z-rz*DN.x;if(f>-.2&&f<2.6&&Math.abs(l)<.95){const s2=l>=0?1:-1;fx+=DN.z*s2*1.1;fz+=-DN.x*s2*1.1;}}
      const spot=a.parent?slotOf(a):anchorOf(a);a.settled=false;
      if(spot){const dx=spot.x-ax,dz=spot.z-az,d=Math.hypot(dx,dz);a.far=d;a.settled=d<.3;if(d>.05){const k=Math.min(2.4,d*3);fx+=dx/d*k;fz+=dz/d*k;}}
      else if(a.huddle&&st.t<a.huddleUntil){const dx=a.huddle.x-ax,dz=a.huddle.z-az,d=Math.hypot(dx,dz);if(d>.05){const k=Math.min(2.2,d*3);fx+=dx/d*k;fz+=dz/d*k;}a.huddling=d<.25;}
      else if(a.goal&&a.goal.g.parent){
        const dx=a.goal.g.position.x-ax,dz=a.goal.g.position.z-az,d=Math.hypot(dx,dz)||1;
        const want=(a.parent?.95:1.15)*st.cs;
        if(d>want+.15){fx+=dx/d*1.5;fz+=dz/d*1.5;}else if(d<want-.15){fx-=dx/d*1.5;fz-=dz/d*1.5;}
        if(a.state==='approach'&&d<want+.3){a.state='talk';a.until=st.t+8+Math.min(8,(a.infl+a.goal.infl)*1.6)+Math.random()*4;
          if(a.goal.state!=='talk'||!a.goal.goal){a.goal.goal=a;a.goal.state='talk';a.goal.until=a.until;}}
      }
      if(!spot){const h=homeOf(a);fx+=(h.x-ax)*.12;fz+=(h.z-az)*.06;}
      if(a.state!=='talk'&&a.state!=='approach'&&a.wp){const dx=a.wp.x-ax,dz=a.wp.z-az,d=Math.hypot(dx,dz);if(d>.6){fx+=dx/d*.7;fz+=dz/d*.7;}}
      if(!a.inTh)for(const b of P){if(b===a)continue;const dx=b.g.position.x-ax,dz=b.g.position.z-az,d2=dx*dx+dz*dz;const minD=.68*(a.size+b.size)*st.cs;
        if(d2<minD*minD){const d=Math.sqrt(d2)||.01;const k=(minD-d)*10;fx-=dx/d*k;fz-=dz/d*k;}}
      if(!spot&&st.threads)for(const t of st.threads.values()){if(!t.on)continue;const dx=ax-t.x,dz=az-t.z,d=Math.hypot(dx,dz)||1,keep=(2.75+.07*t.n)*st.cs;if(d<keep){const k=(keep-d)*14+.6,s2=dx*a.vz-dz*a.vx>=0?1:-1;fx+=dx/d*k-dz/d*s2*.8;fz+=dz/d*k+dx/d*s2*.8;}} // 대화 무리 사이로 끼어들지 않는다
      if(!spot&&a.react==='recoil'&&st.t<a.reactUntil&&a.reactSrc){const dx=ax-a.reactSrc.g.position.x,dz=az-a.reactSrc.g.position.z,d=Math.hypot(dx,dz)||1;fx+=dx/d*1.8;fz+=dz/d*1.8;}
      if(a.act&&!a.inTh){fx*=.15;fz*=.15;a.vx*=Math.pow(.02,dt);a.vz*=Math.pow(.02,dt);} // 감정 동작 중에는 멈춰 선다
      a.fx=fx;a.fz=fz;
    }
    const maxV=1.05*walkMul;
    for(const a of P){
      if(a.inDoor&&a.entry){a.g.visible=st.t>=a.entry.t0;const k=Math.max(0,Math.min(1,(st.t-a.entry.t0)/a.entry.dur)),e=k,d=-.15+e*2.15;
        const lt=a.entry.lat;a.g.position.x=DOOR.x+DN.x*d+DN.z*lt;a.g.position.z=DOOR.z+DN.z*d-DN.x*lt;a.vx=DN.x*.9*a.pace;a.vz=DN.z*.9*a.pace;a.speed=.9*a.pace;st.door.until=Math.max(st.door.until,st.t+.6);continue;}
      a.vx=(a.vx+a.fx*dt*1.3)*Math.pow(.12,dt);a.vz=(a.vz+a.fz*dt*1.3)*Math.pow(.12,dt);
      if(a.huddle&&st.t<a.huddleUntil&&a.huddling){a.vx*=Math.pow(.0005,dt);a.vz*=Math.pow(.0005,dt);if(Math.hypot(a.vx,a.vz)<.12){a.vx=a.vz=0;}}
      if(a.settled){a.vx*=Math.pow(.0005,dt);a.vz*=Math.pow(.0005,dt);if(Math.hypot(a.vx,a.vz)<.12)a.vx=a.vz=0;}
      const v=Math.hypot(a.vx,a.vz),mv=maxV*a.pace*(a.far&&(a.parent||anchorOf(a))?1+Math.min(1.3,a.far/5):1);if(v>mv){a.vx*=mv/v;a.vz*=mv/v;}
      a.g.position.x=Math.max(RX0,Math.min(RX1+2,a.g.position.x+a.vx*dt));a.g.position.z=Math.max(RZ0,Math.min(RZ1,a.g.position.z+a.vz*dt));
      if(v<.3)a.run=false;a.speed=v;
    }
  }

  /* ── 대화 무리와 주제: 대화 중(서로 다가간 관계) + 1.6m 이내로 연결된 3명 이상 = 무리.
     무리 구성원 댓글에서 가장 많이 함께 나온 키워드(2명 이상 공통)를 바닥 원과 함께 표시. ── */
  function clusters(){
    if(st.mode==='play')return []; // 댓글을 모으는 동안에만 주제로 모인다
    const P=st.people.filter(p=>(p.state==='talk'||p.parent)&&!(st.t<(p.huddleCool||0)));const seen=new Set(),out=[];
    for(const a of P){if(seen.has(a))continue;const grp=[a];seen.add(a);
      for(let i=0;i<grp.length;i++){const x=grp[i];for(const b of P){if(seen.has(b))continue;
        const link=x.goal===b||b.goal===x||x.parent===b||b.parent===x||Math.hypot(b.g.position.x-x.g.position.x,b.g.position.z-x.g.position.z)<1.15*st.cs;
        if(link){seen.add(b);grp.push(b);}}}
      if(grp.length<4)continue;
      const f=new Map();grp.forEach(p=>new Set(p.tr.tok).forEach(w=>f.set(w,(f.get(w)||0)+1)));
      const top=[...f.entries()].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]);if(!top.length)continue;
      let cx=0,cz=0;grp.forEach(p=>{cx+=p.g.position.x;cz+=p.g.position.z;});cx/=grp.length;cz/=grp.length;
      let r=0;grp.forEach(p=>r=Math.max(r,Math.hypot(p.g.position.x-cx,p.g.position.z-cz)));
      const c={pos:0,neg:0,neu:0};grp.forEach(p=>{if(p.sent)c[p.sent]++;});const dom=c.pos>=c.neg&&c.pos>=c.neu?'pos':c.neg>=c.neu?'neg':'neu';
      const imp=grp.reduce((a,p)=>a+1+p.infl*.8+Math.log2(1+p.tr.reply)*.5,0); // 중요도: 인원 + 좋아요 + 답글
      const mem=grp.filter(p=>p.tr.tok.includes(top[0][0])||p.parent&&p.parent.tr.tok.includes(top[0][0]));if(mem.length<3)continue;
      out.push({mem,cx,cz,r:r*.8+.3*st.cs,kw:top[0][0],kw2:top[1]&&top[1][1]>=2?top[1][0]:'',n:grp.length,dom,imp});
    }
    return out.sort((a,b)=>b.imp-a.imp).slice(0,3); // 큰 무리 5개까지만
  }
  function updateRings(dt){
    const T=st.T;st.rings=st.rings||[];
    if(st.t-(st.lastCl||0)>1){st.lastCl=st.t;const cl=clusters();
      st.rings.forEach(r=>{if(st.t-r.born>6)r.want=0;}); // 한 번 뜬 키워드는 최소 6초 유지
      cl.forEach(c=>{let best=null,bd=3;st.rings.forEach(r=>{const d=Math.hypot(r.x-c.cx,r.z-c.cz);if(d<bd&&!r.claimed){bd=d;best=r;}});
        if(!best){const m=new T.Mesh(new T.RingGeometry(.988,1,128),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.006;
          const fill=new T.Mesh(new T.CircleGeometry(1,96),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));fill.rotation.x=-Math.PI/2;fill.position.y=.005;
          m.visible=fill.visible=false;st.scene.add(m,fill);const tag=document.createElement('div');tag.className='cl-tag';tag.style.display='none';st.bubbles.prepend(tag); // 원·키워드는 표시하지 않고 무리 행동에만 사용
          best={m,fill,tag,x:c.cx,z:c.cz,r:c.r,op:0,born:st.t,kwAt:-99};st.rings.push(best);}
        // 같은 키워드 구성원: 무리 중심을 바라보며 원형으로 서서 멈춘다
        {const n=c.mem.length,R=Math.max(.8,.23*n)*st.cs;
         const sorted=[...c.mem].sort((a,b)=>Math.atan2(a.g.position.z-c.cz,a.g.position.x-c.cx)-Math.atan2(b.g.position.z-c.cz,b.g.position.x-c.cx));
         sorted.forEach((p,i)=>{if(st.t<(p.huddleCool||0))return; // 대화를 마친 사람은 한동안 다시 묶이지 않는다
           if(!p.huddleStart||st.t>p.huddleUntil+.5)p.huddleStart=st.t,p.huddleLen=10+Math.min(8,p.infl*2)+Math.random()*6;
           if(st.t-p.huddleStart>p.huddleLen){p.huddle=null;p.huddleCool=st.t+15+Math.random()*10;p.state='walk';p.goal=null;p.nextThink=st.t;return;} // 대화 끝 → 흩어짐
           const ang=i/n*Math.PI*2+(best.ang||0);p.huddle={x:c.cx+Math.cos(ang)*R,z:c.cz+Math.sin(ang)*R,cx:c.cx,cz:c.cz};p.huddleUntil=st.t+2.5;p.state='talk';p.until=Math.max(p.until||0,st.t+2.5);});
         best.ang=best.ang||Math.atan2(sorted[0].g.position.z-c.cz,sorted[0].g.position.x-c.cx);}
        best.claimed=true;best.want=1;best.tx=c.cx;best.tz=c.cz;best.tr=c.r;
        const col={pos:0x1fae6c,neg:0xe04a50,neu:0x8c9098}[c.dom];best.m.material.color.setHex(col);best.fill.material.color.setHex(col);
        if(st.t-best.kwAt>6){best.kwAt=st.t;best.tag.innerHTML=`<b>#${escH(c.kw)}</b>${c.kw2?`#${escH(c.kw2)}`:''}`;}});
      st.rings.forEach(r=>r.claimed=false);}
    st.rings=st.rings.filter(r=>{
      r.op+=((r.want||0)-r.op)*Math.min(1,dt*2);
      if(r.tx!=null){r.x+=(r.tx-r.x)*Math.min(1,dt*2);r.z+=(r.tz-r.z)*Math.min(1,dt*2);r.r+=(r.tr-r.r)*Math.min(1,dt*2);}
      if(!r.want&&r.op<.02){st.scene.remove(r.m,r.fill);r.m.geometry.dispose();r.fill.geometry.dispose();r.tag.remove();return false;}
      r.m.position.x=r.fill.position.x=r.x;r.m.position.z=r.fill.position.z=r.z;r.m.scale.setScalar(r.r);r.fill.scale.setScalar(r.r);
      r.m.material.opacity=.75*r.op;r.fill.material.opacity=.06*r.op;
      const v=st.tmp.set(r.x,0,r.z+r.r);v.project(st.cam);r.tag.style.transform=`translate3d(${((v.x*.5+.5)*st.W).toFixed(1)}px,${((-v.y*.5+.5)*st.H+1).toFixed(1)}px,0) translate(-50%,0)`;r.tag.style.opacity=r.op;
      return true;});
    const vis=st.rings.filter(r=>r.op>.1).sort((a,b)=>b.r-a.r);const taken=[];
    vis.forEach(r=>{const b=r.tag.getBoundingClientRect();const hit=taken.some(q=>b.left<q.right+6&&b.right>q.left-6&&b.top<q.bottom+4&&b.bottom>q.top-4);
      if(hit)r.tag.style.opacity=0;else taken.push(b);});
  }

  /* 원댓글 작성자가 들어와 있는 무리만 주변 자리를 비워 둔다 */
  function updateThreads(){
    if(!st.threads)return;
    for(const [c,t] of st.threads){const p=st.people.find(q=>q.c===c);t.on=!!p;t.p=p;}
    /* 무리가 모이면 가운데(원댓글)가 반드시 자기 댓글을 말한다. 자리를 가리는 다른 말풍선은 내리고, 이후에도 돌아가며 다시 말한다 */
    if(st.paused||st.t-(st.leadAt||-9)<2.2)return;
    const due=[...st.threads.values()].filter(t=>t.p&&t.p.settled&&t.p.kids.filter(k=>k.settled).length>=Math.min(2,t.n)&&st.t>=(t.next||0)&&t.p.tr.t&&!st.bub.some(b=>b.p===t.p&&b.big)).sort((a,b)=>(a.next||0)-(b.next||0));
    for(const t of due){
      const e=estRect(t.p),box=st.el.getBoundingClientRect(),w=e.r-e.l,cx=Math.max(w/2+10,Math.min(st.W-w/2-10,(e.l+e.r)/2)),q={l:cx-w/2-8,r:cx+w/2+8,t:Math.min(e.t,0<e.t?e.t:0)-8,b:Math.max(e.b,e.b-e.t+22)+8};
      const hit=st.bub.filter(b=>{const r=b.el.firstChild.getBoundingClientRect();return b.p===t.p||(r.left-box.left<q.r&&r.right-box.left>q.l&&r.top-box.top<q.b&&r.bottom-box.top>q.t);});
      if(hit.some(b=>b.lead||b.el.classList.contains('cb-pin')))continue; // 다른 무리의 원댓글이나 눌러서 연 말풍선은 끝날 때까지 기다린다
      hit.forEach(b=>b.life=0);
      const o=bubble(t.p,'big');o.lead=true;t.next=st.t+o.life+11;st.leadAt=st.t;break;
    }
  }

  /* ── 감정 전염 ── */
  function contagion(src){
    if(!src.sent)return;
    for(const b of st.people){
      if(b===src)continue;const d=Math.hypot(b.g.position.x-src.g.position.x,b.g.position.z-src.g.position.z);
      if(d>3.6)continue;
      const delay=d*.12;
      setTimeout(()=>{if(!st||!b.g.parent)return;
        if(!b.sent||b.sent==='neu')b.react='look';
        else if(b.sent===src.sent)b.react=src.sent==='pos'?'cheer':src.sent==='neg'?'stomp':'nod';
        else if(src.sent!=='neu')b.react='recoil';else b.react='look';
        b.reactSrc=src;b.reactUntil=st.t+1.3+(src.strength>=2?.6:0);},delay*1000);
    }
  }

  /* ── 말풍선 ── */
  function bubble(p,kind){
    const tr=p.tr;const b=document.createElement('div');
    const lv=Math.min(3,Math.floor(Math.log10(1+tr.likes)));
    b.className='cb'+(kind==='big'?' cb-big cb-l'+lv:' cb-small')+(p.parent?' cb-reply':'');
    let inner='';
    if(kind==='dots')inner='<span class="cb-dots"><i></i><i></i><i></i></span>';
    else if(kind==='q')inner='<span class="cb-sym">?</span>';
    else if(kind==='heart')inner='<span class="cb-sym cb-heart">♥</span>';
    else if(kind==='laugh')inner='<span class="cb-sym">ㅋㅋ</span>';
    else if(kind==='emoji')inner=`<span class="cb-sym">${escH(short(tr.t,6))}</span>`;
    else{
      const max=[90,110,130,150][lv]; // 웬만한 길이는 다 보여 주고, 아주 긴 댓글만 더보기
      const body=tr.ts?(tr.t.replace(tr.ts,'').trim()||tr.t):tr.t;
      const cut=body.length>max;
      inner=`${EMO[p.emo]?`<span class="cb-emo">${EMO[p.emo][0]}</span>`:''}${tr.ts?`<span class="cb-ts">▶ ${tr.ts}</span>`:''}<span class="cb-t">${typeHTML(cut?body.slice(0,max-1)+'…':body)}</span>${cut?'<button class="cb-more">더보기</button>':''}`;
    }
    b.innerHTML=`<div class="cb-in">${inner}<i class="cb-tail"></i></div>`;
    if(p.sent)b.dataset.s=p.sent;
    st.bubbles.appendChild(b);
    {const mb=b.querySelector('.cb-more');if(mb)mb.addEventListener('click',e=>{e.stopPropagation();const body=tr.ts?(tr.t.replace(tr.ts,'').trim()||tr.t):tr.t;
      b.querySelector('.cb-t').textContent=body;mb.remove();b.classList.add('cb-open','cb-pin');const o=st.bub.find(x=>x.el===b);if(o)o.life=Math.max(o.life,st.t-o.born+4+body.length/5);});}
    const shown=(b.textContent||'').length;
    const o={p,el:b,born:st.t,life:kind==='big'?Math.max(5,2.6+shown/5):2.2,big:kind==='big'}; p.talkUntil=st.t+o.life; // 읽는 속도 기준
    st.bub.push(o);p.lastTalk=st.t;
    requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add('on')));
    if(kind==='big'&&!p.act&&actOf(p))p.nextAct=st.t+.25; // 말하면서 그 감정의 동작을 한다
    if(kind==='big'||p.strength>=2)contagion(p);
    if(kind==='big'&&p.goal&&p.state==='talk'){const q=p.goal;setTimeout(()=>{if(st&&q.g.parent&&!st.bub.some(x=>x.p===q)&&st.t-q.lastTalk>1.5)tryBig(q);},1600);}
    // 답글이 있으면 잠시 후 답글 작성자가 이어서 말한다
    if(kind==='big'&&p.kids.length){const k=[...p.kids].sort((a,b)=>(a.spoke||0)-(b.spoke||0)||a.tr.time-b.tr.time)[0];k.spoke=(k.spoke||0)+1;setTimeout(()=>{if(st&&k.g.parent&&!st.bub.some(x=>x.p===k))tryBig(k,true);},p.inTh?o.life*1000+350:1300);}
    return o;
  }
  function project(p,out){out.copy(p.g.position);out.y=1.95*p.size*st.cs+p.g.position.y;out.project(st.cam);return [(out.x*.5+.5)*st.W,(-out.y*.5+.5)*st.H];}
  /* 큰 말풍선은 화면 위 사각형이 다른 큰 말풍선과 겹치지 않을 때만 */
  function estRect(p){const [x,y]=project(p,st.tmp);const lv=Math.min(3,Math.floor(Math.log10(1+p.tr.likes)));const w=[125,150,175,200][lv],fs=[9,10,11.5,13][lv],len=Math.min([90,110,130,150][lv],p.tr.t.length),lines=Math.max(1,Math.ceil(len*fs*1.02/(w-20))),h=16+lines*fs*1.45+(p.tr.ts?16:0)+(p.emo?14:0);return {l:x-w/2,r:x+w/2,t:y-h-12,b:y};}
  function overlaps(r){
    for(const b of st.bub){const e=b.el.firstChild.getBoundingClientRect(),s=st.el.getBoundingClientRect();
      const q={l:e.left-s.left-18,r:e.right-s.left+18,t:e.top-s.top-14,b:e.bottom-s.top+14};
      if(r.l<q.r&&r.r>q.l&&r.t<q.b&&r.b>q.t)return true;}
    return false;
  }
  function tryBig(p,force){
    if(!p.tr.t)return false;
    if(st.bub.filter(b=>b.big).length>=MAX_BIG&&!force)return false;
    if(overlaps(estRect(p)))return false;
    bubble(p,'big');return true;
  }
  function speak(){
    const ready=st.people.filter(p=>!(st.threads&&st.threads.has(p.c))&&st.t-p.born>1.2&&st.t-p.lastTalk>Math.max(1.6,4.5-Math.log2(1+p.tr.reply)*.7)&&(st.mode==='play'||p.state==='talk'||p.infl>1.5||p.tr.reply>=3)&&!st.bub.some(b=>b.p===p));
    if(!ready.length)return;
    const w=ready.map(p=>1+p.infl*2+Math.log2(1+p.tr.reply)*1.6+(p.strength>=2?1.5:0)+(p.kids.length?6:0)+(p.state==='talk'?3:0));
    let r=Math.random()*w.reduce((a,b)=>a+b,0),p=ready[0];
    for(let i=0;i<ready.length;i++){r-=w[i];if(r<=0){p=ready[i];break;}}
    const tr=p.tr;
    /* 타이핑 중(…) 말풍선: 댓글에서 근거를 찾는다
       - 긴 댓글(60자↑): 작성에 시간이 걸린 글
       - 답글: 원댓글을 듣고 대답을 고르는 중
       - 질문(?): 말을 고르는 중
       자리가 없을 때도 …으로 '말하려는 중'을 보여 준다 */
    const typing=(tr.t||'').length>=60||!!p.parent||!!tr.question;
    if(typing&&!p._typing){
      p._typing=true;const d=bubble(p,'dots');d.life=1.3+Math.min(1.4,(tr.t||'').length/120);
      setTimeout(()=>{if(!st)return;d.life=0;p._typing=false;
        setTimeout(()=>{if(st&&p.g.parent&&!st.bub.some(b=>b.p===p&&b.big))tryBig(p,true);},250);},d.life*1000);
      return;
    }
    if(!tryBig(p)&&typing===false&&Math.random()<.35&&!st.bub.some(b=>b.p===p))bubble(p,'dots'); // 자리가 없으면 잠깐 …
  }

  /* ── 시계·재생 컨트롤 ── */
  function buildHud(){
    const h=document.createElement('div');h.className='crowd-hud';
    h.innerHTML=`<div class="ch-clock"><div class="ch-face"><i class="ch-hh"></i><i class="ch-mm"></i></div><div><div class="ch-time">--:--</div><div class="ch-date">수집 중</div></div></div>
      <div class="ch-ratio"><div class="ch-bar"><i class="p"></i><i class="u"></i><i class="n"></i></div><div class="ch-nums"></div></div>
      <div class="ch-ctrl" style="display:none"><button class="ch-play" title="재생/일시정지">❚❚</button><div class="ch-speeds">${[.5,1,2,4,8].map(v=>`<button data-v="${v}"${v===1?' class="on"':''}>${v}x</button>`).join('')}</div><button class="ch-re" title="처음부터">↺</button></div>
      <div class="ch-track" style="display:none"><canvas></canvas><i class="ch-head"></i></div><div class="ch-sample"></div>`;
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
    if(!st.hud)return;const H=st.hud;
    const c={pos:0,neg:0,neu:0};st.people.forEach(p=>{if(p.sent&&!p.parent&&!(st.extra&&st.extra.has(p.c)))c[p.sent]++;}); // 답글과 추가로 부른 원댓글은 비율에서 제외
    const n=c.pos+c.neg+c.neu;
    if(n){const [bp,bu,bn]=H.querySelectorAll('.ch-bar i');bp.style.width=c.pos/n*100+'%';bu.style.width=c.neu/n*100+'%';bn.style.width=c.neg/n*100+'%';
      H.querySelector('.ch-nums').innerHTML=`<span class="p">긍정 ${Math.round(c.pos/n*100)}%</span><span class="u">중립 ${Math.round(c.neu/n*100)}%</span><span class="n">부정 ${Math.round(c.neg/n*100)}%</span>`;}
    H.querySelector('.ch-ratio').style.opacity=n?1:0;
    if(st.mode==='play'){
      const now=st.tmin+(st.tmax-st.tmin)*st.prog;const f=fmtClock(now);
      H.querySelector('.ch-time').textContent=f.h;H.querySelector('.ch-date').textContent=f.d;
      // 바늘 각도: 0~360 되돌림 없이 연속 값(정각에 거꾸로 도는 현상 방지)
      const local=(now-new Date(now).getTimezoneOffset()*60000)/60000;
      H.querySelector('.ch-hh').style.transform=`rotate(${(local/720%1)*360}deg)`;H.querySelector('.ch-mm').style.transform=`rotate(${(local/60%1)*360}deg)`;
      H.querySelector('.ch-head').style.left=st.prog*100+'%';
    }
  }
  function drawTrack(){
    const cv=st.hud.querySelector('.ch-track canvas');const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;const x=cv.getContext('2d');x.scale(dpr,dpr);
    const B=40,bins=[...Array(B)].map(()=>({p:0,n:0,u:0}));
    st.all.forEach(d=>{const t=Date.parse(d.publishedAt)||0;const i=Math.max(0,Math.min(B-1,Math.floor((t-st.tmin)/(st.tmax-st.tmin||1)*B)));const k=K[d.sentiment];bins[i][k==='pos'?'p':k==='neg'?'n':'u']++;});
    const mx=Math.max(1,...bins.map(b=>b.p+b.n+b.u));const bw=w/B;
    bins.forEach((b,i)=>{const tot=b.p+b.n+b.u;if(!tot)return;const hh=Math.max(2,(tot/mx)*h);let y=h;
      [['p','#1fae6c'],['u','#a3a6ad'],['n','#e04a50']].forEach(([k,col])=>{const v=b[k]/tot*hh;x.fillStyle=col;x.globalAlpha=.85;x.fillRect(i*bw+1,y-v,bw-2,v);y-=v;});});
  }
  function spawnSched(s,opt){
    const parent=s.parentC?st.people.find(p=>p.c===s.parentC):null;
    if(s.parentC&&!parent)return false;
    return newPerson(s.c,{...opt,parent});
  }
  /* ── 던지기 흔적: 강한 부정 댓글 사람이 바닥에 던진 것이 남긴 붉은 자국(시점 이동 시 그 이후 것은 제거) ── */
  function throwObj(p){
    const {T,scene}=st;if(!st.marks)st.marks=[];
    const fwd={x:Math.sin(p.g.rotation.y),z:Math.cos(p.g.rotation.y)};const d=(.55+Math.random()*.35)*p.size;
    const from={x:p.g.position.x+fwd.x*.15,y:1.35*p.size,z:p.g.position.z+fwd.z*.15},to={x:p.g.position.x+fwd.x*d,z:p.g.position.z+fwd.z*d};
    const ball=new T.Mesh(st.throwGeo||(st.throwGeo=new T.IcosahedronGeometry(.06,1)),new T.MeshStandardMaterial({color:COL.neg2,roughness:.5}));
    ball.position.set(from.x,from.y,from.z);scene.add(ball);
    st.flying=(st.flying||[]);st.flying.push({ball,from,to,t0:st.t,dur:.32,time:p.tr.time});
  }
  function splat(f){
    const {T,scene}=st;const g=new T.Group();g.position.set(f.to.x,.006,f.to.z);
    const mat=new T.MeshBasicMaterial({color:COL.neg2,transparent:true,opacity:.85,depthWrite:false});
    const main=new T.Mesh(new T.CircleGeometry(.1+Math.random()*.06,18),mat);main.rotation.x=-Math.PI/2;main.scale.set(1,.7+Math.random()*.5,1);main.rotation.z=Math.random()*6.28;g.add(main);
    for(let i=0;i<3+Math.floor(Math.random()*3);i++){const a=Math.random()*6.28,r=.13+Math.random()*.12;const d=new T.Mesh(new T.CircleGeometry(.018+Math.random()*.03,10),mat);d.rotation.x=-Math.PI/2;d.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.add(d);}
    scene.add(g);st.marks.push({g,mat,time:f.time});
    if(st.marks.length>260){const m=st.marks.shift();scene.remove(m.g);m.mat.dispose();}
  }
  function clearMarks(after){
    (st.flying||[]).forEach(f=>{if(f.time>after){st.scene.remove(f.ball);f.done=true;}});st.flying=(st.flying||[]).filter(f=>!f.done);
    st.marks=(st.marks||[]).filter(m=>{if(m.time>after){st.scene.remove(m.g);m.mat.dispose();return false;}return true;});
  }
  function seek(prog){
    st.prog=prog;st.ended=false;const now=st.tmin+(st.tmax-st.tmin)*prog;
    [...st.people].forEach(p=>{if(p.tr.time>now)removePerson(p);});clearMarks(now);
    const have=new Set(st.people.map(p=>p.c));
    st.sched.forEach(s=>{s.done=s.t<=now&&(have.has(s.c)||spawnSched(s,{instant:true}));});
    st.paused=false;st.hud.querySelector('.ch-play').textContent='❚❚';
  }

  /* ── 루프 ── */
  function loop(now){
    if(!st)return;
    const dt=Math.min(.05,(now-(st.last||now))/1000);st.last=now;st.t+=dt;
    const {renderer,cam}=st;const tmp=st.tmp,D=st.door;
    if(st.mode==='gather'){
      {const L=st.lastEntrant;if(st.queue.length&&(!L||!L.entry||(st.t-L.entry.t0)/L.entry.dur>.3)){st.lastEntrant=newPerson(st.queue.shift(),{entryDur:1.5});st.lastSpawn=st.t;}}
    }else if(st.mode==='play'&&!st.paused){
      st.prog=Math.min(1,st.prog+dt*st.speed/PLAY_SEC);
      const tnow=st.tmin+(st.tmax-st.tmin)*st.prog;let n=0;
      // 실제 댓글 작성 시각이 되는 바로 그 순간 문으로 들어온다(대기열 없음 → 하단 바와 정확히 일치). 동시에 오면 문틀 안에서 겹쳐 들어온다.
      for(const s of st.sched){if(!s.done&&s.t<=tnow){const q=spawnSched(s,{entryLat:(Math.random()-.5)*.36*st.cs});if(q){s.done=true;st.lastEntrant=q;}}}
      if(st.prog>=1&&!st.ended){st.ended=true;}
    }
    const wantOpen=st.t<D.until?1:0;D.open+=(wantOpen-D.open)*Math.min(1,dt*(wantOpen?5:2.5));
    D.hinge.rotation.y=-D.open*1.75;D.glow.material.opacity=D.open*.5;D.light.intensity=D.open*1.4;
    const walkMul=st.mode==='play'?Math.min(1.6,.85+st.speed*.12):1;
    if(!st.paused){simulate(dt,walkMul);}

    for(const p of st.people){
      p.g.scale.setScalar((p.viaDoor?Math.min(1,.4+Math.max(0,st.t-(p.entry?p.entry.t0:p.born))*1.2):Math.min(1,(st.t-p.born)*2.2))*p.size*st.cs);
      const moving=p.speed>.25&&!p.act;
      // 바라보기: 반응 중이면 반응 대상(물러설 땐 반대), 답글이면 원댓글, 이동 중이면 진행 방향, 아니면 가까운 영향력자
      let tx=null,tz=null;
      const reacting=st.t<p.reactUntil&&p.reactSrc&&p.reactSrc.g.parent;
      if(p.huddle&&st.t<p.huddleUntil&&p.huddling&&!reacting){tx=p.huddle.cx;tz=p.huddle.cz;}
      else if(reacting){tx=p.reactSrc.g.position.x;tz=p.reactSrc.g.position.z;if(p.react==='recoil'){tx=2*p.g.position.x-tx;tz=2*p.g.position.z-tz;}}
      else if(p.parent&&!moving){tx=p.parent.g.position.x;tz=p.parent.g.position.z;}
      else if(moving){tx=p.g.position.x+p.vx;tz=p.g.position.z+p.vz;}
      else if(p.goal&&p.goal.g.parent&&p.state==='talk'){tx=p.goal.g.position.x;tz=p.goal.g.position.z;}
      else if(p.kids.length){const k=p.kids.reduce((a,b)=>b.lastTalk>a.lastTalk?b:a);if(st.t-k.lastTalk<7){tx=k.g.position.x;tz=k.g.position.z;}else{tx=p.g.position.x;tz=p.g.position.z+4;}}
      else{tx=p.g.position.x;tz=p.g.position.z+4;}
      const yaw=Math.atan2(tx-p.g.position.x,tz-p.g.position.z);
      p.g.rotation.y+=((yaw-p.g.rotation.y+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*2.6);
      // 동작
      const tr=p.tr,talking=st.t-p.lastTalk<1.5;
      let y=0,tiltX=0,tiltZ=0,headX=0,headY=0,headZ=0,ps=null;
      {const A=!st.paused&&!p.act&&!p.entry&&!(p.inTh&&!p.settled)&&actOf(p);
        if(A){if(p.nextAct==null)p.nextAct=st.t+2+Math.random()*7;
          if(st.t>p.nextAct)p.act={k:A[0],t0:st.t,dur:A[1],thrown:false};}}
      if(p.act&&st.t-p.act.t0>p.act.dur){p.act=null;p.nextAct=st.t+(p.strength>=2?6:9)+Math.random()*9;}
      if(moving){const ph=p.walkPh||0;y=Math.abs(Math.cos(ph))*Math.min(.03,p.speed*.015);tiltZ=Math.sin(ph)*.015;tiltX=.03;}
      else{
        y=Math.sin(st.t*2+p.phase)*.012;headX=Math.sin(st.t*1.8+p.phase)*.07;
        if(p.sent==='pos'&&p.strength>=2&&talking)y=Math.max(0,Math.sin(st.t*5+p.phase))*.1;
        if(p.sent==='neg'&&p.strength>=2&&talking){tiltZ=Math.sin(st.t*6+p.phase)*.06;tiltX=.06;}
        if(talking){headX=Math.sin(st.t*5)*.1;tiltX=-.03;}
        if(tr.laugh&&talking){y=Math.abs(Math.sin(st.t*12))*.035;tiltX=-.08;}
        if(tr.question&&talking){headZ=.32*Math.min(1,(st.t-p.lastTalk)*3);tiltZ=.08;}
      }
      if(reacting){
        const k=Math.min(1,(p.reactUntil-st.t)*2);
        if(p.react==='cheer')y=Math.max(y,Math.max(0,Math.sin(st.t*5+p.phase))*.08*k);
        else if(p.react==='stomp'){tiltZ=Math.sin(st.t*6)*.05*k;tiltX=.05*k;}
        else if(p.react==='recoil')tiltX=-.1*k;
        else if(p.react==='nod')headX=Math.sin(st.t*4)*.1;
        else if(p.react==='look')headX=-.05;
      }
      if(p.act){const u=(st.t-p.act.t0)/p.act.dur,env=Math.sin(Math.min(1,u)*Math.PI);
        if(p.act.k==='laugh'){y=Math.abs(Math.sin(st.t*14))*.045*env;tiltX=-.2*env;headX=-.32*env;}
        else if(p.act.k!=='throw'){ps=pose(p.act.k,u,st.t,p.phase);y=ps.y;tiltX=ps.tx;tiltZ=ps.tz;headX=ps.hx;headY=ps.hy;headZ=0;}
        else{const w=u<.45?u/.45:u<.65?1-(u-.45)/.2*1.6:-.6+(u-.65)/.35*.6;tiltX=w<0?.18*(-w/.6):-.06*w;
          if(!p.act.thrown&&u>=.52){p.act.thrown=true;throwObj(p);}}}
      p.g.position.y=y;p.body.rotation.x=tiltX;p.body.rotation.z=tiltZ;p.head.rotation.x=headX;p.head.rotation.y=headY;p.head.rotation.z=headZ;
      // 팔다리: 걷기 = 다리·팔 교차 스윙, 말하기 = 한 팔을 들어 제스처, 환호 = 두 팔 위로, 물러섬 = 두 팔 앞으로
      {const L=Math.min(1,dt*10);let lA=0,lB=0,aL=0,aR=0,zL=.06,zR=-.06;
       // 보폭 연동: 실제 이동 거리만큼만 다리 위상이 진행(한 걸음 ≈ 0.42m×크기), 진폭도 속도에 비례
       const stride=.42*p.size*st.cs*p.strideK;p.walkPh=(p.walkPh||0)+p.speed*dt/stride*Math.PI;
       const amp=Math.min(.38,p.speed*.32);p.walkAmp=(p.walkAmp||0)+(amp-(p.walkAmp||0))*Math.min(1,dt*6);
       if(p.walkAmp>.01){lA=Math.sin(p.walkPh)*p.walkAmp;lB=-lA;aL=-lA*.7;aR=lA*.7;}
       const speaking=st.t<(p.talkUntil||0);
       if(!speaking&&!p.act&&p.huddling&&st.t<p.huddleUntil)p.head.rotation.x=Math.sin(st.t*2.2+p.phase)*.08; // 듣는 사람 끄덕임
       if(speaking){ // 팔 동작은 댓글 내용에 근거: 기본은 작은 손짓
         const t=p.tr.t,sw=Math.sin(st.t*4.5+p.phase);
         const praise=/최고|사랑|응원|대박|감사|고마|레전드|미쳤|좋아/.test(t),complain=/왜|별로|실망|짜증|화나|어이없|아쉽|이해가 안|최악/.test(t);
         if(p.tr.ts){aR=-1.45;zR=-.05;}                                   // 영상 시점(▶) 언급 → 앞을 가리킴
         else if(p.tr.question){aR=-1.05+sw*.06;zR=-.2;}                 // 질문 → 한 손을 들어 물음
         else if(p.sent==='pos'&&p.strength>=2&&praise){aL=aR=-1.35+sw*.1;zL=.25;zR=-.25;} // 강한 칭찬 → 두 팔 들어 환호
         else if(p.sent==='neg'&&p.strength>=2&&complain){aL=aR=-.35;zL=.45;zR=-.45;}      // 강한 불만 → 팔 벌려 어이없음
         else{aR=-.38+sw*.12;zR=-.12;}}                                     // 그 외 → 가벼운 손짓
       if(ps){aL=ps.aL;aR=ps.aR;zL=ps.zL;zR=ps.zR;}
       else if(p.act){const u=(st.t-p.act.t0)/p.act.dur;
         if(p.act.k==='laugh'){aL=aR=-.55;zL=-.35;zR=.35;}                     // 배를 잡고 웃음
         else{if(u<.45){aR=-2.6*(u/.45);zR=-.1;}else if(u<.65){aR=-2.6+(u-.45)/.2*2.1;zR=-.1;}else{aR=-.5*(1-(u-.65)/.35);}}} // 팔을 뒤로 들었다 앞으로 내리꽂음
       if(reacting&&!speaking&&!p.act){if(p.react==='cheer'){aR=-.7;zR=-.15;}else if(p.react==='recoil'){aL=aR=-.45;}else if(p.react==='stomp'){zL=.25;zR=-.25;}}
       p.legL.rotation.x+=(lA-p.legL.rotation.x)*L;p.legR.rotation.x+=(lB-p.legR.rotation.x)*L;
       p.armL.rotation.x+=(aL-p.armL.rotation.x)*L;p.armR.rotation.x+=(aR-p.armR.rotation.x)*L;
       p.armL.rotation.z+=(zL-p.armL.rotation.z)*L;p.armR.rotation.z+=(zR-p.armR.rotation.z)*L;}
      if(p.target)p.mat.color.lerp(p.target,Math.min(1,dt*3.5));
    }
    if(st.W/st.H<1.1&&!st.userMoved&&st.people.length){ // 좁은 화면: 확대해 두고 군중 중심을 카메라가 따라감
      let sx=0;st.people.forEach(p=>sx+=p.g.position.x);const tx=Math.max(-9,Math.min(9,sx/st.people.length));
      const nx=(st.autoX||0)+(tx-(st.autoX||0))*Math.min(1,dt*1.2);if(Math.abs(nx-(st.autoX||0))>.002){st.autoX=nx;fitCam(st.cam,st.W,st.H);}}
    if(st.flying&&st.flying.length){st.flying=st.flying.filter(f=>{const k=Math.min(1,(st.t-f.t0)/f.dur);
      f.ball.position.set(f.from.x+(f.to.x-f.from.x)*k,f.from.y*(1-k)+Math.sin(k*Math.PI)*.25,f.from.z+(f.to.z-f.from.z)*k);
      if(k>=1){st.scene.remove(f.ball);f.ball.material.dispose();splat(f);return false;}return true;});}
    if(st.people.length>3&&st.t-st.lastChat>.38&&!st.paused){st.lastChat=st.t;speak();}
    const W=st.W,Hh=st.H;
    st.bub=st.bub.filter(b=>{
      if(st.t-b.born>b.life||!b.p.g.parent){b.el.classList.remove('on');b.el.classList.add('off');setTimeout(()=>b.el.remove(),500);return false;}
      const [x,y]=project(b.p,tmp);
      const bw=b.el.offsetWidth,bh=b.el.offsetHeight;
      const px=Math.max(bw/2+10,Math.min(W-bw/2-10,x)),py=Math.max(bh+22,Math.min(Hh-8,y));
      b.el.style.transform=`translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
      b.el.style.setProperty('--tx',`${Math.max(-bw/2+16,Math.min(bw/2-16,x-px)).toFixed(1)}px`);
      if(b.p.sent&&b.el.dataset.s!==b.p.sent)b.el.dataset.s=b.p.sent;
      return true;
    });
    // 말풍선끼리 겹치면 나중에 뜬 쪽을 일찍 내린다(큰 말풍선 우선)
    {const live=st.bub.filter(b=>b.el.classList.contains('on')&&st.t-b.born>.15&&!b.el.classList.contains('cb-pin')).map(b=>{const r=b.el.firstChild.getBoundingClientRect();return {b,r};});
     live.sort((x,y)=>(!!y.b.lead-!!x.b.lead)||(y.b.big-x.b.big)||(x.b.born-y.b.born));
     for(let i=0;i<live.length;i++)for(let j=0;j<i;j++){const A=live[i].r,B=live[j].r;
       if(A.left<B.right+6&&A.right>B.left-6&&A.top<B.bottom+6&&A.bottom>B.top-6){const bb=live[i].b;bb.life=Math.min(bb.life,st.t-bb.born);break;}}}
    updateRings(dt);updateThreads();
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
      Object.assign(s,{people:[],bub:[],queue:[],seen:new Set(),fedAll:[],t:0,lastSpawn:0,lastChat:0,tmin:Infinity,tmax:-Infinity,mode:'gather',speed:1,paused:false,prog:0,
        tmp:new s.T.Vector3(),cs:1,zoom:1,panX:0,panZ:0});
      s.timeRank=t=>s.tmax>s.tmin&&t?Math.max(0,Math.min(1,(t-s.tmin)/(s.tmax-s.tmin))):.5;
      st=s;buildHud();
      // 인물 클릭 → 그 사람의 실제 댓글 말풍선
      const ray=new s.T.Raycaster(),ndc=new s.T.Vector2();
      s.renderer.domElement.addEventListener('pointerdown',e=>{
        if(!st)return;const r=st.renderer.domElement.getBoundingClientRect();
        ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,st.cam);
        const hit=ray.intersectObjects(st.people.map(p=>p.g),true)[0];if(!hit)return;
        let o=hit.object;while(o&&!st.people.some(q=>q.g===o))o=o.parent;const p=st.people.find(q=>q.g===o);if(!p)return;
        st.bub.forEach(b=>{if(b.p===p)b.life=0;});
        setTimeout(()=>{if(st&&p.g.parent){const o=bubble(p,'big');o.life=Math.max(o.life,5);o.el.classList.add('cb-pin');}},60);
      });
      /* 확대: 휠·핀치·버튼, 확대 상태에서 드래그로 이동 */
      const cvs=s.renderer.domElement;
      const clampPan=()=>{st.userMoved=true;const lim=(st.zoom-1)/st.zoom;st.panX=Math.max(-14*lim,Math.min(14*lim,st.panX));st.panZ=Math.max(-6*lim,Math.min(6*lim,st.panZ));};
      const setZoom=(z,ax,ay)=>{const old=st.zoom;st.zoom=Math.max(1,Math.min(4,z));
        if(ax!=null&&st.zoom!==old){const r=cvs.getBoundingClientRect();const nx=(ax-r.left)/r.width-.5,ny=(ay-r.top)/r.height-.5;const k=(1/old-1/st.zoom);st.panX+=nx*28*k;st.panZ+=ny*14*k;}
        if(st.zoom===1){st.panX=st.panZ=0;}clampPan();fitCam(st.cam,st.W,st.H);zb.querySelector('.cz-v').textContent=Math.round(st.zoom*100)+'%';};
      cvs.addEventListener('wheel',e=>{if(!st)return;e.preventDefault();setZoom(st.zoom*Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);},{passive:false});
      const pts=new Map();let pinch0=0,z0=1,drag=null;
      cvs.addEventListener('pointerdown',e=>{pts.set(e.pointerId,e);if(pts.size===2){const [a,b]=[...pts.values()];pinch0=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);z0=st.zoom;}else drag={x:e.clientX,y:e.clientY,px:st.panX,pz:st.panZ};});
      cvs.addEventListener('pointermove',e=>{if(!st||!pts.has(e.pointerId))return;pts.set(e.pointerId,e);
        if(pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);setZoom(z0*d/Math.max(1,pinch0),(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);}
        else if(drag&&st.zoom>1){const r=cvs.getBoundingClientRect();st.panX=drag.px-(e.clientX-drag.x)/r.width*28/st.zoom;st.panZ=drag.pz-(e.clientY-drag.y)/r.height*14/st.zoom;clampPan();fitCam(st.cam,st.W,st.H);cvs.style.cursor='grabbing';}});
      const up=e=>{pts.delete(e.pointerId);drag=null;};cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
      cvs.style.touchAction='none';
      const zb=document.createElement('div');zb.className='crowd-zoom';zb.innerHTML='<button data-z="in" title="확대">+</button><span class="cz-v">100%</span><button data-z="out" title="축소">−</button><button data-z="reset" title="원래 크기">⤢</button>';
      zb.onclick=e=>{const b=e.target.closest('button');if(!b)return;const z=b.dataset.z;setZoom(z==='in'?st.zoom*1.4:z==='out'?st.zoom/1.4:1);};
      el.appendChild(zb);
      s.renderer.domElement.addEventListener('pointermove',e=>{
        if(!st)return;const r=st.renderer.domElement.getBoundingClientRect();
        ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,st.cam);
        st.renderer.domElement.style.cursor=ray.intersectObjects(st.people.map(p=>p.g),true).length?'pointer':'';
      });st.onR=resize;window.addEventListener('resize',st.onR);
      if(window.ResizeObserver){st.ro=new ResizeObserver(resize);st.ro.observe(el);}
      st.raf=requestAnimationFrame(loop);
    },
    feed(count,max,items){
      if(!st||!Array.isArray(items))return;
      st.fedAll.push(...items);buildTopics(st.fedAll);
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
      st.sentMap=new Map();st.hasEmo=data.some(d=>d.emotion);data.forEach(d=>{st.sentMap.set(d.text,d);(d.replies||[]).forEach(r=>st.sentMap.set(r.text,r));});
      [...st.people].sort((a,b)=>a.g.position.x-b.g.position.x).forEach((p,i)=>setTimeout(()=>{if(st)paint(p);},i*16));
    },
    timeline(data,opt={}){
      if(!st||!Array.isArray(data)||!data.length)return;
      this.colorize(data);st.all=data;buildTopics(data);
      const ts=data.map(d=>Date.parse(d.publishedAt)||0).filter(Boolean);
      if(!ts.length)return;
      // 시계 시작 = 실제 영상 업로드 시각, 끝 = 가장 최근 댓글 시각. 시계는 실제 댓글 작성 시각 그대로 흐른다.
      const up=Date.parse(opt.uploadedAt||'')||0;
      st.tmin=up&&up<=Math.min(...ts)?up:Math.min(...ts);st.tmax=Math.max(...ts);if(st.tmax<=st.tmin)st.tmax=st.tmin+60000;
      st.uploaded=!!(up&&up===st.tmin);
      /* 표본은 여론 대응 솔루션과 같은 것을 opt.pool로 받는다. 없으면 같은 방식으로 뽑는다. 모집단 N에서 Cochran 공식 + 유한모집단 보정.
         3D 인원 한계를 고려해 신뢰수준 95%, 허용오차 ±6%(p=.5). 감정 비율대로 층화하고, 각 층 좋아요 상위 30%는 확정, 나머지는 무작위. */
      const N=data.length,z=1.96,e=.06,n0=z*z*.25/(e*e);
      const n=Math.min(N,Math.ceil(n0/(1+(n0-1)/N)));
      const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
      const pool=Array.isArray(opt.pool)&&opt.pool.length?[...opt.pool]:[];
      if(!pool.length)['Negative','Positive','Neutral'].forEach(k=>{
        const S=data.filter(d=>d.sentiment===k);if(!S.length)return;
        const q=Math.round(n*S.length/N);const top=[...S].sort((a,b)=>(b.likes||0)-(a.likes||0));
        const fixed=top.slice(0,Math.ceil(q*.3));pool.push(...fixed,...shuffle(top.slice(fixed.length)).slice(0,q-fixed.length));
      });
      st.sample={n:pool.length,N,e};st.cs=Math.max(.58,Math.min(1,Math.sqrt(72/pool.length)));
      /* 답글이 많은 댓글 상위 MAX_THREAD개는 표본에 없어도 불러와 대화 무리로 세운다(감정 비율 계산에서는 제외) */
      const roots=data.filter(c=>c.replies&&c.replies.length>=2).sort((a,b)=>(b.replyCount||0)-(a.replyCount||0)).slice(0,st.W<600?4:MAX_THREAD);
      const inPool=new Set(pool);st.extra=new Set(roots.filter(c=>!inPool.has(c)));
      const T0=c=>Date.parse(c.publishedAt)||st.tmin,sched=[...pool,...st.extra].map(c=>({c,t:T0(c),done:false}));
      st.threads=new Map();let rc=0;
      [...roots].sort((a,b)=>T0(a)-T0(b)).forEach((c,i,A)=>{
        const kids=[...c.replies].sort((a,b)=>T0(a)-T0(b)).slice(0,MAX_REPLY);rc+=kids.length;
        st.threads.set(c,{x:A.length>1?-9.2+i/(A.length-1)*17:0,z:i%2?2.9:-3.1,n:kids.length,kids});
        kids.forEach(r=>sched.push({c:r,parentC:c,t:Math.max(T0(r),T0(c)),done:false}));
      });
      const sl=st.hud.querySelector('.ch-sample');if(sl)sl.textContent=`표본 ${pool.length.toLocaleString()}명 / 전체 ${N.toLocaleString()}개 댓글 · 신뢰수준 95%, 허용오차 ±6%, 감정 층화${rc?` · 답글 대화 ${st.threads.size}무리(답글 ${rc}명)`:''}`;
      st.sched=sched.sort((a,b)=>a.t-b.t);st.sortedT=pool.map(c=>Date.parse(c.publishedAt)||st.tmin).sort((a,b)=>a-b);
      [...st.people].forEach(p=>removePerson(p));st.queue=[];
      st.mode='play';st.prog=0;st.paused=false;st.ended=false;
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
