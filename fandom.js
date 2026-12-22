/* 팬덤(베타) — 영상 두 개에 모두 댓글을 단 사람 = 핵심 팬
   · 같은 사람인지는 이름이 아니라 유튜브 채널 ID로 맞춘다(이름은 겹치거나 바뀔 수 있음).
   · 작성자 ID는 이 화면의 메모리에서만 쓰고 저장·전송·표시하지 않는다.
   · 최신순으로 모은다: 인기순보다 두 영상에 겹치는 사람이 4~9배 많이 나온다.
   · AI 감정 판정은 핵심 팬 전원 + 비교용 무작위 표본(영상마다 최대 SAMPLE명)만 해서 비용을 아낀다.
   index.html의 _ytFetch, fetchVideoInfo, aiSentimentBatch, getSentiment, esc 등을 함께 쓴다. */
(function(){
const SAMPLE=300,MIN_FANS=20;
const page=document.getElementById('subpage-fandom');if(!page)return;
const $=s=>page.querySelector(s),num=n=>n.toLocaleString(),pct=(a,b)=>b?Math.round(a/b*100):0;
const day=t=>t?new Date(t).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'}):'';
const EM={L:'기대·호감',C:'동정·응원',F:'유머·밈',D:'실망·서운함',W:'불안·걱정',A:'분노',M:'경멸·조롱',H:'혐오·비난'};
const L={P:'긍정',U:'중립',N:'부정'},ORD={N:0,U:1,P:2},CODE={Positive:'P',Negative:'N',Neutral:'U'};
const COL={P:'#1fae6c',U:'#8c9098',N:'#e04a50'};

document.head.insertAdjacentHTML('beforeend',`<style>
.fd{display:grid;gap:14px;word-break:keep-all}
.fd-card{min-width:0}
.fd h3{margin-bottom:16px}
.fd p{font-size:14px;line-height:1.7;color:var(--t2)}
.fd-in{margin-bottom:14px}.fd-desc{margin:-4px 0 14px;color:var(--t2);font-size:14px !important;line-height:1.6;word-break:keep-all}
.fd-in input{width:100%;height:48px;border-radius:12px;padding:0 14px;color:var(--t1);font:500 16px/1 inherit;font-family:inherit;outline:none}
.fd-row{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.fd-cnt{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.fd-cnt span{font-size:13px;color:var(--t2);margin-right:4px}
.fd-cnt .cnt-btn{height:40px;padding:0 14px;border-radius:10px}
.fd-go{height:48px;padding:0 26px;border:0;border-radius:12px;background:#fafafa;color:#121314;font:600 15px/1 inherit;font-family:inherit;cursor:pointer}
.fd-go:disabled{opacity:.5;cursor:default}
.fd-err{font-size:13px;line-height:1.6;color:#f28b8f;margin-top:12px}.fd-err:empty{display:none}
.fd-prog{margin-top:18px}.fd-prog>div{height:4px;border-radius:4px;background:var(--fill);overflow:hidden}
.fd-prog i{display:block;height:100%;width:0;background:#fafafa;transition:width .4s var(--ease)}
.fd-prog p{font-size:13px;margin-top:10px}
.fd-vids{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.fd-vid{display:flex;gap:14px;align-items:center;min-width:0}
.fd-vid img{width:112px;aspect-ratio:16/9;object-fit:cover;border-radius:10px;flex:none;background:var(--fill)}
.fd-vid>div{min-width:0}.fd-vid b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;font-weight:600;line-height:1.45}
.fd-vid small{display:block;font-size:12px;line-height:1.6;color:var(--t2);margin-top:4px}
.fd-big{font-size:52px;font-weight:700;letter-spacing:-1.5px;line-height:1.1}
.fd-big small{font-size:20px;font-weight:600;letter-spacing:0;margin-left:3px}
.fd-lead{font-size:17px !important;line-height:1.6 !important;color:var(--t1) !important;font-weight:500;margin-top:8px}
.fd-ov{display:flex;height:44px;margin:24px 0 12px;border-radius:12px;overflow:hidden;gap:2px}
.fd-ov i{min-width:6px;background:var(--fill-h)}.fd-ov i.k{background:linear-gradient(100deg,#8f9299,#fafafa 45%,#a9acb3 75%,#e9eaec)}
.fd-big .ab{margin:0 8px 0 0}.fd-sub{font-size:13px;font-weight:500;color:var(--t2);margin-top:28px}.fd-sub+.fd-kpi{margin-top:12px}
.fd-key{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--t2);line-height:1.5}
.fd-key b{display:block;color:var(--t1);font-size:15px;font-weight:600}.fd-key span:nth-child(2){text-align:center}.fd-key span:last-child{text-align:right}
.fd-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:20px 16px;margin-top:26px}
.fd-kpi span{display:block;font-size:12.5px;line-height:1.5;color:var(--t2)}.fd-kpi b{display:block;font-size:22px;font-weight:700;margin-bottom:4px}
.fd-chg{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:8px}
.fd-chg b{display:block;font-size:30px;font-weight:700;letter-spacing:-.6px}.fd-chg span{font-size:13px;color:var(--t2)}
.fd-flow{width:100%;height:auto;display:block;margin:18px 0 4px;font-family:inherit}
.fd-flow text{fill:var(--t1);font-size:13px;font-weight:600}.fd-flow .s{fill:rgba(255,255,255,.6);font-size:12px;font-weight:500}
.fd-flow path{transition:opacity .2s}.fd-flow:hover path{opacity:.35}.fd-flow path:hover{opacity:1}
.fd-cmp{display:grid;gap:18px}.fd-cmp>div>span{display:flex;justify-content:space-between;gap:12px;font-size:14px;margin-bottom:8px}.fd-cmp>div>span em{font-style:normal;color:var(--t2);font-size:13px}
.fd-bar{display:flex;height:12px;border-radius:6px;overflow:hidden;gap:1px;background:var(--fill)}
.fd-leg{display:flex;gap:16px;font-size:12px;color:var(--t2);margin-top:16px}.fd-leg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.fd-tabs{display:flex;gap:6px;margin-bottom:16px;flex-wrap:wrap}.fd-tabs .cnt-btn{height:38px;padding:0 14px;border-radius:10px}
.fd-pair{display:grid;grid-template-columns:1fr 20px 1fr;gap:12px;align-items:center;padding:18px 0;border-top:1px solid var(--line)}
.fd-pair:first-child{border-top:0;padding-top:4px}.fd-pair:last-child{padding-bottom:0}
.fd-pair>div{min-width:0;font-size:14px;line-height:1.6;overflow-wrap:anywhere}.fd-pair>svg{color:var(--t3)}
.fd-pair small{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--t2);margin-bottom:5px}.fd-pair small i{width:8px;height:8px;border-radius:50%}
.fd-wds{display:grid;grid-template-columns:1fr 1fr;gap:28px}.fd-wds h4{font-size:13px;font-weight:500;color:var(--t2);margin-bottom:10px}
.fd-wd{display:grid;grid-template-columns:92px 1fr 74px;gap:12px;align-items:center;font-size:14px;height:36px}.fd-wd>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fd-wd i{display:block;height:6px;border-radius:0 3px 3px 0;background:#62656d}.fd-wd i+i{margin-top:2px}.fd-wd i.k{background:#f1f1f2}
.fd [hidden]{display:none}
.fd-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.fd-tb{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}.fd-tb th,.fd-tb td{padding:11px 0;text-align:right;font-weight:500;border-top:1px solid var(--line)}
.fd-tb thead th{border:0;padding:0 0 10px;font-size:12px;color:var(--t2);white-space:nowrap}.fd-tb th:first-child{text-align:left;padding-right:16px;white-space:nowrap}.fd-tb .w{width:44%;text-align:left}
.fd-tb tbody th{color:var(--t1)}.fd-tb th b{font-size:14px;font-weight:600;color:var(--t1)}.fd-tb th small{display:block;font-size:12px;font-weight:400;color:var(--t2);margin-top:2px}
.fd-hb{display:flex;align-items:center;gap:8px;height:16px}.fd-hb i{height:12px;min-width:2px;border-radius:0 4px 4px 0}.fd-hb span{font-size:13px;white-space:nowrap}
.fd-heat{min-width:560px}.fd-heat td{padding:1px;border:0;text-align:center}.fd-heat tbody th{border:0;padding:1px 16px 1px 0}.fd-heat thead th:not(:first-child){text-align:center}.fd-heat td span{display:block;padding:11px 0;border-radius:6px}.fd-heat .dl{width:112px;font-size:13px;white-space:nowrap}
.fd-col{display:flex;align-items:flex-end;gap:2px;height:180px;border-bottom:1px solid var(--line)}.fd-col>div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:2px}.fd-col>div:hover{background:var(--fill)}
.fd-col i{display:block;min-height:2px;background:#62656d;flex:none}.fd-col i:first-child{border-radius:4px 4px 0 0}.fd-col i.k{background:#f1f1f2}
.fd-act{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.fd-act b{display:block;font-size:13px;font-weight:500;color:var(--t2);margin-bottom:10px}.fd-act .fd-hb+.fd-hb{margin-top:4px}.fd-wd em{font-style:normal;text-align:right;color:var(--t2);font-size:13px}
.fd-two{display:grid;grid-template-columns:1fr 1fr;gap:24px}.fd-two>div{min-width:0}.fd-vt{display:flex;gap:8px;font-size:13px !important;margin-bottom:12px}.fd-vt b{flex:none;color:var(--t1);font-weight:600}.fd-vt span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fd-two .fd-col{height:140px}
.fd-ab{display:flex;gap:10px;align-items:center;margin-top:10px}.fd-ab em{flex:none;font-style:normal;font-size:12px;color:var(--t2)}.fd-ab>div{flex:1;min-width:0}
.fd-note{font-size:13px !important}.fd-ai{font-size:15.5px !important;color:var(--t1) !important}
@media(max-width:767px){
 .fd-vids,.fd-two,.fd-wds{grid-template-columns:1fr}
 .fd-go{width:100%}.fd-cnt span{width:100%}.fd-vid img{width:96px}.fd-big{font-size:42px}.fd-lead{font-size:15.5px !important}
 .fd-kpi{grid-template-columns:1fr 1fr}.fd-chg{gap:10px}.fd-chg b{font-size:24px}
 .fd-act{grid-template-columns:1fr;gap:18px}.fd-tb .w{width:44%}.fd-type th:nth-child(3),.fd-type td:nth-child(3),.fd-heat th:nth-child(2),.fd-heat td:nth-child(2),.fd-heat th:nth-child(5),.fd-heat td:nth-child(5){display:none}.fd-heat{min-width:0}.fd-heat thead th{white-space:normal;padding:0 4px 10px;vertical-align:bottom}.fd-heat .dl{width:84px}.fd-tb th:first-child{padding-right:10px}.fd-col{height:140px}
 .fd-pair{grid-template-columns:1fr;gap:8px}.fd-pair>svg{transform:rotate(90deg)}
 .fd-flow text{font-size:20px}.fd-flow .s{font-size:18px}
}
@media(prefers-reduced-motion:reduce){.fd-prog i,.fd-flow path{transition:none}}
</style>`);

page.innerHTML=`<div class="fd">
 <section class="card fd-card">
  <div class="fd-in"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="8" r="4"/><circle cx="10" cy="8" r="4"/></svg>비교할 영상</h3><p class="fd-desc" id="fdDesc">두 영상에 모두 댓글을 단 사람을 찾아, 반응이 어떻게 달라졌는지 보여 드려요.</p><input id="fdB" aria-describedby="fdDesc" aria-label="비교할 영상의 YouTube 주소" type="text" inputmode="url" autocomplete="off" placeholder="YouTube 주소"></div>
  <div class="fd-row"><div class="fd-cnt" role="group" aria-label="비교 영상에서 모을 댓글 수"></div><button class="fd-go" type="button">팬덤 비교하기</button></div>
  <div class="fd-err" role="alert"></div>
  <div class="fd-prog" hidden><div><i></i></div><p role="status"></p></div>
 </section>
 <div class="fd" id="fdOut"></div>
</div>`;

let max=1500,busy=false,cur='',NEED='대시보드에서 영상을 먼저 분석해 주세요.'; // cur: 대시보드에서 분석한 영상
function counts(){
  const o=cntOptions();if(!o.includes(max))max=1500; // 대시보드와 같은 목록
  $('.fd-cnt').innerHTML='<span>비교 영상 댓글 수</span>'+o.map(n=>`<button type="button" class="cnt-btn${n===max?' active':''}" data-n="${n}" aria-pressed="${n===max}">${n}</button>`).join('');
}
$('.fd-cnt').onclick=e=>{const b=e.target.closest('[data-n]');if(b&&!busy){max=+b.dataset.n;counts();warnCnt(max);}};
function prog(v,m){$('.fd-prog').hidden=v==null;if(v!=null){$('.fd-prog i').style.width=v+'%';$('.fd-prog p').textContent=m;}}

/* 최신순으로 원댓글을 모은다. 도중에 실패하면 모은 만큼만 쓴다 */
async function collect(vid,limit,tick){
  const list=[],seen=new Set();let token,empty=0,all=false,note='';
  while(list.length<limit){
    const d=await _ytFetch('comments',{vid,maxResults:100,order:'time',pageToken:token});
    if(d.error){const m=ytErrMsg(d.error);if(!list.length||d.error.code===401)throw new Error(m);note=m;break;}
    const had=list.length;
    for(const it of d.items||[]){const s=it.snippet?.topLevelComment?.snippet,id=s?.authorChannelId?.value;if(!s||!id||seen.has(it.id))continue;seen.add(it.id);
      list.push({id,text:s.textDisplay||'',likes:s.likeCount||0,at:Date.parse(s.publishedAt)||0,rc:it.snippet.totalReplyCount||0});if(list.length>=limit)break;}
    tick(list.length);
    if(list.length===had){if(++empty>=3)break;}else empty=0;
    if(!d.nextPageToken){all=true;break;}token=d.nextPageToken;
  }
  return {list,all,note};
}
function byPerson(list,owner){const m=new Map();for(const c of list){if(c.id===owner)continue;(m.get(c.id)||m.set(c.id,[]).get(c.id)).push(c);}return m;}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/* 부호검정: 좋아짐·나빠짐이 우연히 이 정도로 갈릴 확률(양측) */
function signP(u,d){const n=u+d;if(!n)return 1;const k=Math.min(u,d);let t=-n*Math.LN2,s=0;for(let i=0;i<=k;i++){s+=Math.exp(t);t+=Math.log((n-i)/(i+1));}return Math.min(1,2*s);}

async function start(){
  if(busy)return;const err=$('.fd-err');err.textContent='';
  const va=cur,vb=extractId($('#fdB').value);
  if(!_SESSION_TOKEN){err.textContent='로그인이 만료되었습니다. 새로고침한 뒤 다시 로그인해 주세요.';return;}
  if(!va){err.textContent=NEED;return;}
  if(!vb){err.textContent='비교할 영상의 YouTube 주소를 확인해 주세요.';$('#fdB').focus();return;}
  if(va===vb){err.textContent='서로 다른 영상 두 개를 넣어 주세요.';return;}
  if(document.getElementById('progSec').style.display==='block'){err.textContent='대시보드에서 분석이 진행 중이에요. 끝난 뒤 다시 눌러 주세요.';return;}
  if(_lsCurrentMode==='guest'){if(guestRemain()<=0){showGuestQuotaPopup();return;}incGuestUses();updateGuestUsageBadge();}
  busy=true;$('.fd-go').disabled=true;$('#fdOut').innerHTML='';
  try{
    prog(3,'영상 정보를 가져오는 중');
    let A={vid:va},B={vid:vb};[A.info,B.info]=await Promise.all([fetchVideoInfo(va),fetchVideoInfo(vb)]);
    /* 원본 = 대시보드 영상, 비교 = 주소를 넣은 영상. 비교 영상이 더 오래됐어도 자리를 바꾸지 않는다 */
    const older=!!(A.info.publishedAt&&B.info.publishedAt&&A.info.publishedAt>B.info.publishedAt);
    /* 대시보드 영상은 이미 분석한 댓글을 그대로 쓰고, 고른 수만큼은 비교 영상에서만 새로 모은다.
       기록에서 불러온 영상은 작성자 정보가 남아 있지 않아 분석했던 수만큼만 다시 받는다 */
    const dash=window._dash?.vid===va?{...window._dash,note:'',dash:true}:null,need=dash?0:Math.max(100,allData.length);
    let na=0,nb=0;const t=()=>prog(5+Math.round((na+nb)/(need+max)*60),`비교 영상 댓글 수집 중... ${num(nb)}/${num(max)}개`);t();
    const [ca,cb]=await Promise.all([dash||collect(va,need,n=>{na=n;t();}),collect(vb,max,n=>{nb=n;t();})]);
    A.c=ca;B.c=cb;A.m=byPerson(ca.list,A.info.channelId);B.m=byPerson(cb.list,B.info.channelId);
    const fans=[...A.m.keys()].filter(k=>B.m.has(k)),fs=new Set(fans);
    const onlyA=shuffle([...A.m.keys()].filter(k=>!fs.has(k))),onlyB=shuffle([...B.m.keys()].filter(k=>!fs.has(k)));
    const sa=onlyA.slice(0,SAMPLE),sb=onlyB.slice(0,SAMPLE);
    prog(68,`핵심 팬 ${num(fans.length)}명을 찾았어요. AI가 반응을 읽는 중`);
    const txt=[];fans.forEach(k=>[...A.m.get(k),...B.m.get(k)].forEach(c=>txt.push(c.text)));sa.forEach(k=>A.m.get(k).forEach(c=>txt.push(c.text)));sb.forEach(k=>B.m.get(k).forEach(c=>txt.push(c.text)));
    const ai=await aiSentimentBatch(txt,(d,n)=>prog(68+Math.round(d/n*28),`AI가 반응을 읽는 중 · ${d}/${n}`));
    const code=t=>CODE[ai.get(normCmt(t))||getSentiment(t)]||'U';
    /* 한 사람이 여러 번 썼으면 긍정·부정(강도 반영)을 평균 내 한 표로 만든다 */
    const vote=cs=>{let v=0;for(const c of cs){const s=code(c.text);v+=s==='U'?0:(s==='P'?1:-1)*(_aiStrength.get(normCmt(c.text))||1);}v/=cs.length;return v>.25?'P':v<-.25?'N':'U';};
    const rows=fans.map(k=>{const a=A.m.get(k),b=B.m.get(k),x=vote(a),y=vote(b);
      const pick=(cs,s)=>[...cs].sort((p,q)=>(code(q.text)===s)-(code(p.text)===s)||q.likes-p.likes||q.text.length-p.text.length)[0];
      return {x,y,d:ORD[y]-ORD[x],a:pick(a,x),b:pick(b,y),na:a.length,nb:b.length,ca:a,cb:b};});
    /* 세부 감정: 그 감정을 한 번이라도 드러낸 사람의 비율(댓글 분석 AI가 고른 값만 사용) */
    const emo=gs=>{const o={n:gs.length};Object.keys(EM).forEach(e=>o[e]=gs.filter(cs=>cs.some(c=>_aiEmotion.get(normCmt(c.text))===e)).length);return o;};
    const E=[sa.map(k=>A.m.get(k)),rows.map(r=>r.ca),rows.map(r=>r.cb),sb.map(k=>B.m.get(k))].map(emo);
    const newC=onlyB.flatMap(k=>B.m.get(k)),oldC=onlyA.flatMap(k=>A.m.get(k));
    const dist=v=>({P:v.filter(s=>s==='P').length,U:v.filter(s=>s==='U').length,N:v.filter(s=>s==='N').length,n:v.length});
    render({A,B,older,rows,E,newC,oldC,onlyA:onlyA.length,onlyB:onlyB.length,dA:dist(sa.map(k=>vote(A.m.get(k)))),dB:dist(sb.map(k=>vote(B.m.get(k)))),fA:dist(rows.map(r=>r.x)),fB:dist(rows.map(r=>r.y)),aiOk:ai.size>0});
  }catch(e){err.textContent=e.message||'비교하지 못했어요. 잠시 후 다시 시도해 주세요.';}
  finally{busy=false;$('.fd-go').disabled=false;prog(null);}
}

function flow(rows){
  const W=640,H=300,GX=112,BW=10,gap=14,n=rows.length,K=['P','U','N'],h=H-gap*2,c={},ya={},yb={};
  K.forEach(a=>K.forEach(b=>c[a+b]=rows.filter(r=>r.x===a&&r.y===b).length));
  const ta=a=>K.reduce((s,b)=>s+c[a+b],0),tb=b=>K.reduce((s,a)=>s+c[a+b],0);
  let y=0,o='';K.forEach(a=>{ya[a]=y;const z=ta(a)/n*h;if(z)o+=`<rect x="${GX}" y="${y}" width="${BW}" height="${z}" rx="3" fill="${COL[a]}"/><text x="${GX-14}" y="${y+z/2+1}" text-anchor="end">${L[a]} <tspan class="s">${num(ta(a))}명</tspan></text>`;y+=z+gap;});
  y=0;K.forEach(b=>{yb[b]=y;const z=tb(b)/n*h;if(z)o+=`<rect x="${W-GX-BW}" y="${y}" width="${BW}" height="${z}" rx="3" fill="${COL[b]}"/><text x="${W-GX+14}" y="${y+z/2+1}">${L[b]} <tspan class="s">${num(tb(b))}명</tspan></text>`;y+=z+gap;});
  const pa={...ya},pb={...yb},x0=GX+BW,x1=W-GX-BW,m=(x0+x1)/2;let q='';
  K.forEach(a=>K.forEach(b=>{const v=c[a+b];if(!v)return;const z=v/n*h,s=pa[a],e=pb[b];pa[a]+=z;pb[b]+=z;
    q+=`<path d="M${x0} ${s}C${m} ${s} ${m} ${e} ${x1} ${e}V${e+z}C${m} ${e+z} ${m} ${s+z} ${x0} ${s+z}Z" fill="${COL[b]}" fill-opacity="${a===b?.22:.55}"${tip(`${L[a]} → ${L[b]}`,`${num(v)}명 (${pct(v,n)}%)`)}></path>`;}));
  return `<svg class="fd-flow" viewBox="0 -8 ${W} ${H+16}" role="img" aria-label="핵심 팬의 반응이 원본 영상에서 비교 영상으로 어떻게 옮겨 갔는지">${q}${o}</svg>`;
}
const EN=new Set('the and you for that this with are was have but not she her his him they them your what when from who how all can will just out has our its were been more than then here there because would could about into only very much even also like some this\'s https www com quot amp href watch youtube'.split(' '));
function words(rows,k){
  const stop=getStopAll(),f=new Map();
  rows.forEach(r=>{const s=new Set();r[k].forEach(c=>(c.text.replace(/<[^>]*>|&[#\w]+;/g,' ').toLowerCase().match(/[가-힣]{2,}|[a-z]{3,}/g)||[]).forEach(w=>{if(!stop.has(w)&&!EN.has(w))s.add(w);}));s.forEach(w=>f.set(w,(f.get(w)||0)+1));});
  return f;
}
/* 마우스를 올리거나 누르면 정확한 값을 보여 준다 */
const tip=(t,v)=>` data-tip="${t}|${v}"`;
const showTip=e=>{const m=e.target.closest&&e.target.closest('[data-tip]');if(!m||!page.contains(m))return dsTipHide();const [t,v]=m.dataset.tip.split('|');dsTipShow(e,`<b>${esc(t)}</b><br>${esc(v||'')}`);};
page.addEventListener('mousemove',showTip);page.addEventListener('click',showTip);page.addEventListener('mouseleave',()=>dsTipHide());
/* 전체 댓글 기준 예상 핵심 팬.
   유튜브가 알려주는 전체 수에는 답글이 섞여 있어, 모은 댓글의 답글 비율로 원댓글 수를 추산한 뒤 표본 비율만큼 늘린다.
   겹치는 사람은 모은 수에 거의 비례해 늘어난다(실측 두 쌍: 500~1500개로 3000개일 때를 예측해 6번 모두 범위 안).
   범위 = 두 영상의 배율 차이 + 표본 오차(95%). 둘 다 전부 모았거나 전체 수를 모르면 null */
function topLevel(v){const L=v.c.list,p=Math.min(v.c.pop||0,L.length),sum=a=>a.reduce((s,c)=>s+(c.rc||0),0);
  if(v.c.all)return L.length;if(!v.info.commentCount)return 0;
  const rest=L.slice(p),base=rest.length>=50?rest:L,left=v.info.commentCount-p-sum(L.slice(0,p));
  return Math.max(L.length,p+left*base.length/(base.length+sum(base)));}
function forecast(A,B,n){
  const ta=topLevel(A),tb=topLevel(B);if(!n||!ta||!tb||(A.c.all&&B.c.all))return null;
  const ka=ta/A.c.list.length,kb=tb/B.c.list.length,cap=Math.min(A.m.size*ka,B.m.size*kb),q=1.96*Math.sqrt(n);
  const f=x=>{x=Math.max(n,Math.min(cap,x));const d=x<100?1:10**(Math.floor(Math.log10(x))-1);return Math.round(x/d)*d;};
  return {v:f(n*Math.sqrt(ka*kb)),lo:f((n-q)*Math.min(ka,kb)),hi:f((n+q)*Math.max(ka,kb))};
}
function render(R){
  const {A,B,rows,fA,fB,dA,dB}=R,n=rows.length,out=$('#fdOut'),uA=A.m.size,uB=B.m.size;
  const vid=(v,t)=>`<div class="fd-vid"><img src="https://img.youtube.com/vi/${v.vid}/mqdefault.jpg" alt=""><div><b>${esc(v.info.title)}</b><small>${t} · ${day(v.info.publishedAt)}<br>${v.c.all?`댓글 ${num(v.c.list.length)}개 모두 수집`:`${v.c.dash?'대시보드':'최신'} 댓글 ${num(v.c.list.length)}개 ${v.c.dash?'사용':'수집'}${v.info.commentCount?` (답글 포함 전체 ${num(v.info.commentCount)}개)`:''}`}</small></div></div>`;
  let h=`<section class="card fd-card"><div class="fd-vids">${vid(A,'원본 영상')}${vid(B,'비교 영상')}</div></section>`;
  const partial=!A.c.all||!B.c.all,notes=[...new Set([A.c.note,B.c.note].filter(Boolean))];
  if(!n){out.innerHTML=h+`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="8" r="4"/><circle cx="10" cy="8" r="4"/></svg>겹치는 댓글 작성자를 찾지 못했어요</h3><p>${partial?'모으는 댓글 수를 늘리거나, ':''}같은 채널의 영상이나 올린 날짜가 가까운 영상으로 비교해 보세요.</p></section>`;return;}
  const cb=rows.reduce((s,r)=>s+r.nb,0),tb=[...B.m.values()].flat(),lk=tb.reduce((s,c)=>s+c.likes,0),flk=rows.reduce((s,r)=>s+r.cb.reduce((q,c)=>q+c.likes,0),0);
  const sumL=v=>v.reduce((s,c)=>s+c.likes,0),ta=[...A.m.values()].flat();
  const heavy=rows.filter(r=>r.na>1&&r.nb>1).length;
  const up=rows.filter(r=>r.d>0).length,dn=rows.filter(r=>r.d<0).length,same=n-up-dn,p=signP(up,dn),few=n<MIN_FANS,fc=forecast(A,B,n);
  const verdict=few?'인원이 적어 참고용으로 봐 주세요.':p<.05?`원본 영상보다 비교 영상에서 반응이 더 ${up>dn?'좋아요':'나빠요'}.`:'두 영상의 반응이 비슷해요.';
  const late=R.older?0:rows.filter(r=>r.a.at>r.b.at).length;
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="8" r="4"/><circle cx="10" cy="8" r="4"/></svg>${fc?'예상 핵심 팬':'핵심 팬'}</h3>
   ${fc?`<div class="fd-big"><small class="ab">약</small>${num(fc.v)}<small>명</small></div><p class="fd-lead">두 영상의 전체 댓글을 기준으로 예측한 인원이에요.</p><p class="fd-note">예상 범위 ${num(fc.lo)}~${num(fc.hi)}명${few?' · 확인된 인원이 적어 참고용으로 봐 주세요':''}</p>`
   :`<div class="fd-big">${num(n)}<small>명</small></div><p class="fd-lead">원본 영상 댓글 작성자의 ${pct(n,uA)<1?'1% 미만':pct(n,uA)+'%'}가 비교 영상에도 댓글을 남겼어요.</p>`}
   ${fc?'<h4 class="fd-sub">모은 댓글에서 확인한 사람</h4>':''}<div class="fd-ov"${fc?' style="margin-top:12px"':''} aria-hidden="true"><i style="flex:${R.onlyA}"></i><i class="k" style="flex:${n}"></i><i style="flex:${R.onlyB}"></i></div>
   <div class="fd-key"><span>원본 영상만<b>${num(R.onlyA)}명</b></span><span>핵심 팬<b>${num(n)}명</b></span><span>비교 영상만<b>${num(R.onlyB)}명</b></span></div>
   <h4 class="fd-sub">핵심 팬 비중 (원본 → 비교)</h4><div class="fd-kpi">${[['작성자',n,uA,n,uB],['댓글',rows.reduce((s,r)=>s+r.na,0),ta.length,cb,tb.length],['좋아요',sumL(rows.flatMap(r=>r.ca)),sumL(ta),flk,lk]].map(([t,a,x,b,y])=>`<div><b>${x?pct(a,x)+'%':'—'} → ${y?pct(b,y)+'%':'—'}</b><span>${t}</span></div>`).join('')}<div><b>${num(heavy)}명</b><span>열성 팬 · 영상마다 2개 이상</span></div></div></section>`;
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h9M8.5 2.5L11 5 8.5 7.5M14 11H5M7.5 8.5L5 11l2.5 2.5"/></svg>핵심 팬 반응 변화</h3>
   <div class="fd-chg"><div><b style="color:#3fc588">${pct(up,n)}%</b><span>긍정 변화 ${num(up)}명</span></div><div><b>${pct(same,n)}%</b><span>유지 ${num(same)}명</span></div><div><b style="color:#f0686d">${pct(dn,n)}%</b><span>부정 변화 ${num(dn)}명</span></div></div>
   <p class="fd-lead">${verdict}</p>${flow(rows)}<div class="fd-key" style="margin-top:12px"><span>원본 영상</span><span>비교 영상</span></div>
   ${late>n*.3?`<p class="fd-note" style="margin-top:18px">원본 영상을 나중에 다시 찾아와 남긴 댓글도 포함돼 있어요 (${num(late)}명)</p>`:''}</section>`;
  /* 핵심 팬 유형 */
  const types=[['꾸준한 팬','긍정 유지',r=>r.x==='P'&&r.y==='P',COL.P],[R.older?'비교 영상을 더 좋아한 팬':'호감이 커진 팬','비교 영상에 더 긍정적',r=>r.d>0,'#7fd4a8'],['지켜보는 팬','중립 유지',r=>r.x==='U'&&r.y==='U',COL.U],[R.older?'원본 영상을 더 좋아한 팬':'마음이 식은 팬','비교 영상에 더 부정적',r=>r.d<0,'#f0989b'],['비판적인 팬','부정 유지',r=>r.x==='N'&&r.y==='N',COL.N]]
    .map(([t,s,f,c])=>{const v=rows.filter(f),cs=v.flatMap(r=>r.cb);return {t,s,c,n:v.length,cm:cs.length,lk:cs.length?cs.reduce((a,x)=>a+x.likes,0)/cs.length:0};});
  const mt=Math.max(...types.map(t=>t.n)),dec=v=>v>=10?num(Math.round(v)):v.toFixed(1);
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="5" r="2.8"/><path d="M2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/></svg>핵심 팬 유형</h3><div class="fd-scroll"><table class="fd-tb fd-type"><thead><tr><th>유형</th><th class="w">사람 수</th><th>비중</th><th>평균 좋아요</th></tr></thead><tbody>
   ${types.map(t=>`<tr><th><b>${t.t}</b><small>${t.s}</small></th><td class="w"><div class="fd-hb"><i style="width:${t.n/mt*62}%;background:${t.c}"></i><span>${num(t.n)}명</span></div></td><td>${pct(t.n,n)}%</td><td>${t.cm?dec(t.lk):'—'}</td></tr>`).join('')}</tbody></table></div>
   <p class="fd-note" style="margin-top:16px">평균 좋아요는 비교 영상 댓글 하나가 받은 좋아요예요.</p></section>`;
  /* 세부 감정 표 */
  if(R.E&&R.E.some(e=>Object.keys(EM).some(k=>e[k]))){
    const cols=['원본 영상만','핵심 팬 · 원본','핵심 팬 · 비교','비교 영상만'],P=k=>R.E.map(e=>e.n?e[k]/e.n*100:null),keys=Object.keys(EM).filter(k=>R.E.some(e=>e[k])),mx=Math.max(...keys.flatMap(k=>P(k).map(v=>v||0)),1);
    const mv=keys.map(k=>({k,d:Math.round(P(k)[2])-Math.round(P(k)[1])})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))[0];
    h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M5.7 9.6c.6.8 1.4 1.2 2.3 1.2s1.7-.4 2.3-1.2M6 6.3v.4M10 6.3v.4"/></svg>세부 감정 변화</h3>${!few&&Math.abs(mv.d)>=5?`<p class="fd-lead" style="margin:-6px 0 18px">‘${EM[mv.k]}’ 감정이 가장 크게 ${mv.d>0?'늘었어요':'줄었어요'}.</p>`:''}
     <div class="fd-scroll"><table class="fd-tb fd-heat"><thead><tr><th>감정</th>${cols.map(c=>`<th>${c}</th>`).join('')}<th>변화</th></tr></thead><tbody>
     ${keys.map(k=>{const p=P(k),bad='DWAMH'.includes(k),rgb=bad?'224,74,80':'31,174,108',d=Math.round(p[2])-Math.round(p[1]);return `<tr><th><b>${EM[k]}</b></th>${p.map((v,i)=>`<td${tip(`${cols[i]} · ${EM[k]}`,v==null?'자료 없음':`${num(R.E[i][k])}명 / ${num(R.E[i].n)}명`)}><span style="background:rgba(${rgb},${v?(.1+v/mx*.62).toFixed(2):0})">${v==null?'—':Math.round(v)+'%'}</span></td>`).join('')}<td class="dl">${d?`${d>0?'▲':'▼'} ${Math.abs(d)}%p`:'—'}</td></tr>`;}).join('')}</tbody></table></div>
     <p class="fd-note" style="margin-top:16px">각 감정을 드러낸 사람의 비율이에요.</p></section>`;
  }
  /* 댓글 활동: 두 영상을 나란히. 모은 기간이 서로 달라 막대는 영상마다 자기 기간과 최댓값에 맞춘다 */
  {const V=[['원본',A,rows.flatMap(r=>r.ca),R.oldC||[],R.onlyA],['비교',B,rows.flatMap(r=>r.cb),R.newC||[],R.onlyB]],F='#f1f1f2',O='#62656d';
   const chart=([t,v,fan,oth])=>{const all=[...fan,...oth].map(c=>c.at).filter(Boolean);if(all.length<20)return '';
    const t0=all.reduce((a,b)=>Math.min(a,b)),t1=all.reduce((a,b)=>Math.max(a,b));if(t1<=t0)return '';
    const K=innerWidth<768?14:24,bn=[...Array(K)].map(()=>[0,0]),ix=x=>Math.min(K-1,Math.floor((x-t0)/(t1-t0)*K));fan.forEach(c=>c.at&&bn[ix(c.at)][0]++);oth.forEach(c=>c.at&&bn[ix(c.at)][1]++);
    const mx=Math.max(...bn.map(b=>b[0]+b[1])),fm=x=>new Date(x).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',...(t1-t0>864e5*3?{year:'numeric',month:'short',day:'numeric'}:{month:'short',day:'numeric',hour:'numeric'})});
    return `<div><p class="fd-vt"><b>${t}</b><span>${esc(v.info.title)}</span></p><div class="fd-col" role="img" aria-label="${t} 영상의 시간별 댓글 수. 핵심 팬과 그 외를 쌓은 막대그래프">${bn.map((b,i)=>`<div${tip(fm(t0+i*(t1-t0)/K)+'부터',`핵심 팬 ${num(b[0])}개 · 그 외 ${num(b[1])}개`)}>${b[1]?`<i style="height:${b[1]/mx*100}%"></i>`:''}${b[0]?`<i class="k" style="height:${b[0]/mx*100}%"></i>`:''}</div>`).join('')}</div><div class="fd-key" style="margin-top:10px"><span>${fm(t0)}</span><span>${fm(t1)}</span></div></div>`;};
   const avg=(v,f)=>v.length?v.reduce((s,c)=>s+f(c),0)/v.length:0,M=[['1인당 댓글 수','개',(c,k)=>k?c.length/k:0],['댓글당 좋아요','개',c=>avg(c,x=>x.likes)],['평균 댓글 길이','자',c=>avg(c,x=>x.text.length)]];
   const met=([t,u,f])=>{const d=V.map(([l,,fan,oth,k])=>[l,f(fan,n),f(oth,k)]),m=Math.max(...d.flatMap(x=>[x[1],x[2]]))||1,b=(v,c)=>`<div class="fd-hb"><i style="width:${v/m*68}%;background:${c}"></i><span>${dec(v)}${u}</span></div>`;
    return `<div><b>${t}</b>${d.map(([l,a,o])=>`<div class="fd-ab"><em>${l}</em><div>${b(a,F)}${b(o,O)}</div></div>`).join('')}</div>`;};
   h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13v-3M6.4 13V8M9.8 13V5.5M13.2 13V3"/></svg>댓글 활동</h3>
    <div class="fd-leg" style="margin:0 0 20px"><span><i style="background:${F}"></i>핵심 팬</span><span><i style="background:${O}"></i>그 외</span></div>
    <h4 class="fd-sub" style="margin:0 0 12px">시간별 댓글 수</h4><div class="fd-two">${V.map(chart).join('')}</div><div class="fd-act" style="margin-top:32px">${M.map(met).join('')}</div></section>`;}
  const bar=(t,d,e)=>`<div><span><b>${t}</b><em>긍정 ${pct(d.P,d.n)}% · 부정 ${pct(d.N,d.n)}%${e||''}</em></span><div class="fd-bar">${['P','U','N'].map(k=>`<i style="flex:${d[k]};background:${COL[k]}"></i>`).join('')}</div></div>`;
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h12M2 8h8M2 12h10"/></svg>긍/부정 감정 비교</h3><div class="fd-cmp">
   ${dA.n?bar('원본 영상만',dA):''}${bar('핵심 팬 · 원본',fA)}${bar('핵심 팬 · 비교',fB)}${dB.n?bar('비교 영상만',dB):''}</div>
   <div class="fd-leg">${['P','U','N'].map(k=>`<span><i style="background:${COL[k]}"></i>${L[k]}</span>`).join('')}</div></section>`;
  h+=`<section class="card fd-card" id="fdAiBox"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z"/></svg>AI 요약</h3><p class="fd-ai" id="fdAi">AI가 요약하는 중…</p></section>`;
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3h11v7.5H7L4 13v-2.5H2.5z"/></svg>핵심 팬 댓글 변화</h3><div class="fd-tabs"></div><div id="fdPairs"></div></section>`;
  /* 관심사 변화: 그 말을 쓴 핵심 팬 수의 차이 */
  const wa=words(rows,'ca'),wb=words(rows,'cb'),W=[...new Set([...wa.keys(),...wb.keys()])].map(w=>({w,a:wa.get(w)||0,b:wb.get(w)||0})).filter(x=>Math.max(x.a,x.b)>1);
  const wu=W.filter(x=>x.b>x.a).sort((x,y)=>(y.b-y.a)-(x.b-x.a)||y.b-x.b).slice(0,7),wd=W.filter(x=>x.a>x.b).sort((x,y)=>(y.a-y.b)-(x.a-x.b)||y.a-x.a).slice(0,7),wm=Math.max(1,...[...wu,...wd].map(x=>Math.max(x.a,x.b)));
  const wl=(t,v)=>`<div><h4>${t}</h4>${v.map(x=>`<div class="fd-wd"${tip(esc(x.w),`원본 ${num(x.a)}명 → 비교 ${num(x.b)}명`)}><span>${esc(x.w)}</span><div><i style="width:${x.a/wm*100}%"></i><i class="k" style="width:${x.b/wm*100}%"></i></div><em>${x.a} → ${x.b}명</em></div>`).join('')||'<p>해당하는 키워드가 없어요.</p>'}</div>`;
  if(wu.length||wd.length)h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5h10M3 10.5h10M6.5 2.5l-1.5 11M11 2.5l-1.5 11"/></svg>핵심 팬 키워드 변화</h3><div class="fd-wds">${wl('늘어난 키워드',wu)}${wl('줄어든 키워드',wd)}</div><div class="fd-leg"><span><i style="background:#62656d"></i>원본 영상</span><span><i style="background:#f1f1f2"></i>비교 영상</span></div></section>`;
  h+=`<p class="fd-note" style="padding:0 4px">핵심 팬은 두 영상에 모두 댓글을 남긴 사람이에요.${partial?' 반응과 감정은 모은 댓글을 기준으로 보여줘요.':''} 작성자 정보는 저장하지 않아요.${R.aiOk?'':' AI에 연결하지 못해 기본 분석으로 판정했어요.'}${notes.length?' '+esc(notes.join(' ')):''}</p>`;
  out.innerHTML=h;
  /* 전후 댓글 탭 */
  const score=r=>Math.abs(r.d)*3+Math.log10(1+r.a.likes+r.b.likes)+Math.min(1,(r.a.text.length+r.b.text.length)/120);
  const G={up:['긍정 변화',rows.filter(r=>r.d>0)],dn:['부정 변화',rows.filter(r=>r.d<0)],eq:['유지',rows.filter(r=>!r.d)]};
  const cut=t=>{t=t.replace(/\s+/g,' ').trim();return esc(t.length>160?t.slice(0,159)+'…':t);};
  const show=k=>{$('.fd-tabs').innerHTML=Object.entries(G).filter(g=>g[1][1].length).map(([q,[t,v]])=>`<button type="button" class="cnt-btn${q===k?' active':''}" data-k="${q}" aria-pressed="${q===k}">${t} ${num(v.length)}</button>`).join('');
    const side=(c,s,t)=>`<div><small><i style="background:${COL[s]}"></i>${t} · ${L[s]}</small>${cut(c.text)}</div>`;
    $('#fdPairs').innerHTML=[...G[k][1]].sort((a,b)=>score(b)-score(a)).slice(0,6).map(r=>`<div class="fd-pair">${side(r.a,r.x,'원본')}<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${side(r.b,r.y,'비교')}</div>`).join('');};
  $('.fd-tabs').onclick=e=>{const b=e.target.closest('[data-k]');if(b)show(b.dataset.k);};
  show(dn>=up&&dn?'dn':up?'up':'eq');
  $('#fdOut').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
  /* AI 해석: 바뀐 사람 위주로 최대 40쌍만 보낸다(작성자 정보 없음) */
  const pairs=[...rows].sort((a,b)=>score(b)-score(a)).slice(0,40).map(r=>({a:r.a.text,sa:r.x,b:r.b.text,sb:r.y}));
  const box=$('#fdAi'),inf=v=>({title:v.info.title,date:(v.info.publishedAt||'').slice(0,10)});
  fetch('/api/insight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'fandom',a:inf(A),b:inf(B),stats:{fans:n,up,same,down:dn,posA:pct(fA.P,n),posB:pct(fB.P,n)},pairs})})
   .then(r=>r.json()).then(d=>{if(!box.isConnected)return;if(!d.insight)throw 0;box.textContent=d.insight;}).catch(()=>{if(box.isConnected)box.textContent='AI 요약을 불러오지 못했어요.';});
}

$('.fd-go').onclick=start;
page.querySelectorAll('.fd-in input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')start();});
/* 화면을 열 때: 대시보드에서 분석한 영상을 기준으로 삼는다 */
window.Fandom={open(){counts();if(busy)return;const v=/^[\w-]{11}$/.test(window._fdVid||'')?window._fdVid:'';
  if(v!==cur){cur=v;const o=cntOptions();max=o.find(x=>x>=allData.length)||o[o.length-1];counts();$('#fdOut').innerHTML='';$('#fdB').value='';}
  $('.fd-err').textContent=v?'':NEED;$('.fd-go').disabled=!v;},render};
})();
