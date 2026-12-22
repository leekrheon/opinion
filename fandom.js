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
const L={P:'긍정',U:'중립',N:'부정'},ORD={N:0,U:1,P:2},CODE={Positive:'P',Negative:'N',Neutral:'U'};
const COL={P:'#1fae6c',U:'#8c9098',N:'#e04a50'};

document.head.insertAdjacentHTML('beforeend',`<style>
.on-fandom #floatingSearchBar,.on-fandom #videoInfoSec,.on-fandom #analysisZoneDivider,.on-fandom #errBox{display:none !important}
.nav-beta{margin-left:auto;font-size:10px;font-weight:600;line-height:1;padding:4px 6px;border-radius:6px;background:var(--fill-h);color:var(--t2)}
.fd{display:grid;gap:16px;word-break:keep-all}
.fd-card{background:#18191b;border-radius:16px;padding:28px;min-width:0}
.fd h2{font-size:22px;font-weight:700;letter-spacing:-.4px;display:flex;align-items:center;gap:8px}
.fd h2 .nav-beta{margin:0;font-size:11px}
.fd h3{font-size:15px;font-weight:700;margin-bottom:18px}
.fd p{font-size:14px;line-height:1.7;color:var(--t2)}
.fd-in{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0 14px}
.fd-in label{display:block;font-size:13px;color:var(--t2);margin-bottom:8px}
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
.fd-wd{display:grid;grid-template-columns:minmax(64px,auto) 1fr 44px;gap:12px;align-items:center;font-size:14px;height:32px}
.fd-wd i{display:block;height:6px;border-radius:3px;background:#c7c8cb}.fd-wd em{font-style:normal;text-align:right;color:var(--t2);font-size:13px}
.fd-note{font-size:13px !important}.fd-ai{font-size:15.5px !important;color:var(--t1) !important}
@media(max-width:767px){
 .fd-card{padding:20px 18px}.fd h2{font-size:20px}.fd-in,.fd-vids,.fd-wds{grid-template-columns:1fr}.fd-in{margin-top:18px}
 .fd-go{width:100%}.fd-cnt span{width:100%}.fd-vid img{width:96px}.fd-big{font-size:42px}.fd-lead{font-size:15.5px !important}
 .fd-kpi{grid-template-columns:1fr 1fr}.fd-chg{gap:10px}.fd-chg b{font-size:24px}
 .fd-pair{grid-template-columns:1fr;gap:8px}.fd-pair>svg{transform:rotate(90deg)}
 .fd-flow text{font-size:20px}.fd-flow .s{font-size:18px}
}
@media(prefers-reduced-motion:reduce){.fd-prog i,.fd-flow path{transition:none}}
</style>`);

page.innerHTML=`<div class="fd">
 <section class="fd-card">
  <h2>팬덤 분석 <span class="nav-beta">BETA</span></h2>
  <p style="margin-top:8px">영상 두 개를 넣으면 양쪽에 모두 댓글을 단 사람을 찾아, 핵심 팬이 얼마나 되고 반응이 어떻게 변했는지 보여줘요.</p>
  <div class="fd-in">
   <div><label for="fdA">이전 영상</label><input id="fdA" type="text" inputmode="url" autocomplete="off" placeholder="YouTube 주소"></div>
   <div><label for="fdB">이후 영상</label><input id="fdB" type="text" inputmode="url" autocomplete="off" placeholder="YouTube 주소"></div>
  </div>
  <div class="fd-row"><div class="fd-cnt" role="group" aria-label="영상마다 모을 댓글 수"></div><button class="fd-go" type="button">팬덤 비교하기</button></div>
  <div class="fd-err" role="alert"></div>
  <div class="fd-prog" hidden><div><i></i></div><p role="status"></p></div>
 </section>
 <div class="fd" id="fdOut"></div>
</div>`;

let max=2000,busy=false;
function counts(){
  const g=_lsCurrentMode==='guest',o=g?[1000,2000]:[1000,2000,5000,10000];if(!o.includes(max))max=2000;
  $('.fd-cnt').innerHTML='<span>영상마다 모을 댓글</span>'+o.map(n=>`<button type="button" class="cnt-btn${n===max?' active':''}" data-n="${n}" aria-pressed="${n===max}">${num(n)}</button>`).join('');
}
$('.fd-cnt').onclick=e=>{const b=e.target.closest('[data-n]');if(b&&!busy){max=+b.dataset.n;counts();}};
function prog(v,m){$('.fd-prog').hidden=v==null;if(v!=null){$('.fd-prog i').style.width=v+'%';$('.fd-prog p').textContent=m;}}

/* 최신순으로 원댓글을 모은다. 도중에 실패하면 모은 만큼만 쓴다 */
async function collect(vid,limit,tick){
  const list=[],seen=new Set();let token,empty=0,all=false,note='';
  while(list.length<limit){
    const d=await _ytFetch('comments',{vid,maxResults:100,order:'time',pageToken:token});
    if(d.error){const m=ytErrMsg(d.error);if(!list.length||d.error.code===401)throw new Error(m);note=m;break;}
    const had=list.length;
    for(const it of d.items||[]){const s=it.snippet?.topLevelComment?.snippet,id=s?.authorChannelId?.value;if(!s||!id||seen.has(it.id))continue;seen.add(it.id);
      list.push({id,text:s.textDisplay||'',likes:s.likeCount||0,at:Date.parse(s.publishedAt)||0});if(list.length>=limit)break;}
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
  const va=extractId($('#fdA').value),vb=extractId($('#fdB').value);
  if(!_SESSION_TOKEN){err.textContent='로그인이 만료되었습니다. 새로고침한 뒤 다시 로그인해 주세요.';return;}
  if(!va||!vb){err.textContent=(va?'이후':'이전')+' 영상의 YouTube 주소를 확인해 주세요.';$(va?'#fdB':'#fdA').focus();return;}
  if(va===vb){err.textContent='서로 다른 영상 두 개를 넣어 주세요.';return;}
  if(document.getElementById('progSec').style.display==='block'){err.textContent='대시보드에서 분석이 진행 중이에요. 끝난 뒤 다시 눌러 주세요.';return;}
  if(_lsCurrentMode==='guest'){if(guestRemain()<=0){showGuestQuotaPopup();return;}incGuestUses();updateGuestUsageBadge();}
  busy=true;$('.fd-go').disabled=true;$('#fdOut').innerHTML='';
  try{
    prog(3,'영상 정보를 가져오는 중');
    let A={vid:va},B={vid:vb};[A.info,B.info]=await Promise.all([fetchVideoInfo(va),fetchVideoInfo(vb)]);
    if(A.info.publishedAt&&B.info.publishedAt&&A.info.publishedAt>B.info.publishedAt){[A,B]=[B,A];const x=$('#fdA').value;$('#fdA').value=$('#fdB').value;$('#fdB').value=x;} // 먼저 올라온 영상이 '이전'
    let na=0,nb=0;const t=()=>prog(5+Math.round((na+nb)/(max*2)*60),`댓글 모으는 중 · 이전 ${num(na)}개 · 이후 ${num(nb)}개`);t();
    const [ca,cb]=await Promise.all([collect(A.vid,max,n=>{na=n;t();}),collect(B.vid,max,n=>{nb=n;t();})]);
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
    const dist=v=>({P:v.filter(s=>s==='P').length,U:v.filter(s=>s==='U').length,N:v.filter(s=>s==='N').length,n:v.length});
    render({A,B,rows,onlyA:onlyA.length,onlyB:onlyB.length,dA:dist(sa.map(k=>vote(A.m.get(k)))),dB:dist(sb.map(k=>vote(B.m.get(k)))),fA:dist(rows.map(r=>r.x)),fB:dist(rows.map(r=>r.y)),aiOk:ai.size>0});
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
    q+=`<path d="M${x0} ${s}C${m} ${s} ${m} ${e} ${x1} ${e}V${e+z}C${m} ${e+z} ${m} ${s+z} ${x0} ${s+z}Z" fill="${COL[b]}" fill-opacity="${a===b?.22:.55}"><title>${L[a]} → ${L[b]} ${num(v)}명</title></path>`;}));
  return `<svg class="fd-flow" viewBox="0 -8 ${W} ${H+16}" role="img" aria-label="핵심 팬의 반응이 이전 영상에서 이후 영상으로 어떻게 옮겨 갔는지">${q}${o}</svg>`;
}
function words(rows,k){
  const stop=getStopAll(),f=new Map();
  rows.forEach(r=>{const s=new Set();r[k].forEach(c=>c.text.replace(/[^\uAC00-\uD7A3\s]/g,' ').split(/\s+/).forEach(w=>{if(w.length>1&&!stop.has(w))s.add(w);}));s.forEach(w=>f.set(w,(f.get(w)||0)+1));});
  return [...f].filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,6);
}
function render(R){
  const {A,B,rows,fA,fB,dA,dB}=R,n=rows.length,out=$('#fdOut'),uA=A.m.size,uB=B.m.size;
  const vid=(v,t)=>`<div class="fd-vid"><img src="https://img.youtube.com/vi/${v.vid}/mqdefault.jpg" alt=""><div><b>${esc(v.info.title)}</b><small>${t} · ${day(v.info.publishedAt)}<br>${v.c.all?`댓글 ${num(v.c.list.length)}개 모두 수집`:`최신 댓글 ${num(v.c.list.length)}개 수집${v.info.commentCount?` (답글 포함 전체 ${num(v.info.commentCount)}개)`:''}`}</small></div></div>`;
  let h=`<section class="fd-card"><div class="fd-vids">${vid(A,'이전')}${vid(B,'이후')}</div></section>`;
  const partial=!A.c.all||!B.c.all,notes=[...new Set([A.c.note,B.c.note].filter(Boolean))];
  if(!n){out.innerHTML=h+`<section class="fd-card"><h3>양쪽에 모두 댓글을 단 사람을 찾지 못했어요</h3><p>${partial?'모으는 댓글 수를 늘리거나, ':''}같은 채널의 영상이나 올린 날짜가 가까운 영상으로 비교해 보세요.</p></section>`;return;}
  const cb=rows.reduce((s,r)=>s+r.nb,0),tb=[...B.m.values()].flat(),lk=tb.reduce((s,c)=>s+c.likes,0),flk=rows.reduce((s,r)=>s+r.cb.reduce((q,c)=>q+c.likes,0),0);
  const heavy=rows.filter(r=>r.na>1&&r.nb>1).length;
  const up=rows.filter(r=>r.d>0).length,dn=rows.filter(r=>r.d<0).length,same=n-up-dn,p=signP(up,dn),few=n<MIN_FANS;
  const verdict=few?`핵심 팬이 ${num(n)}명뿐이라 변화는 참고만 해 주세요.`:p<.05?(up>dn?'핵심 팬의 반응이 뚜렷하게 좋아졌어요.':'핵심 팬의 반응이 뚜렷하게 나빠졌어요.'):'핵심 팬의 반응은 뚜렷한 방향 없이 비슷해요.';
  const late=rows.filter(r=>r.a.at>r.b.at).length;
  h+=`<section class="fd-card"><h3>핵심 팬층</h3>
   <div class="fd-big">${num(n)}<small>명</small></div><p class="fd-lead">이전 영상에 댓글을 단 사람 100명 중 ${pct(n,uA)<1?'1명 미만':`약 ${pct(n,uA)}명`}이 이후 영상에도 댓글을 달았어요.</p>
   <div class="fd-ov" aria-hidden="true"><i style="flex:${R.onlyA}"></i><i class="k" style="flex:${n}"></i><i style="flex:${R.onlyB}"></i></div>
   <div class="fd-key"><span>이전에만<b>${num(R.onlyA)}명</b></span><span>핵심 팬<b>${num(n)}명</b></span><span>이후에만<b>${num(R.onlyB)}명</b></span></div>
   <div class="fd-kpi"><div><b>${pct(n,uB)}%</b><span>이후 영상 댓글 작성자 중 핵심 팬</span></div><div><b>${pct(cb,tb.length)}%</b><span>이후 영상 댓글 중 핵심 팬이 쓴 댓글</span></div><div><b>${lk?pct(flk,lk)+'%':'—'}</b><span>이후 영상 좋아요 중 핵심 팬이 받은 좋아요</span></div><div><b>${num(heavy)}명</b><span>두 영상 모두 댓글을 2개 이상 쓴 열성 팬</span></div></div>
   ${partial?'<p class="fd-note" style="margin-top:22px">댓글을 전부 모은 결과가 아니라서 실제 핵심 팬은 이보다 많을 수 있어요.</p>':''}</section>`;
  h+=`<section class="fd-card"><h3>같은 사람들의 반응 변화</h3>
   <div class="fd-chg"><div><b style="color:#3fc588">${pct(up,n)}%</b><span>더 긍정적 ${num(up)}명</span></div><div><b>${pct(same,n)}%</b><span>그대로 ${num(same)}명</span></div><div><b style="color:#f0686d">${pct(dn,n)}%</b><span>더 부정적 ${num(dn)}명</span></div></div>
   <p class="fd-lead">${verdict}</p>${flow(rows)}<div class="fd-key" style="margin-top:12px"><span>이전 영상에서</span><span>이후 영상에서</span></div>
   ${late>n*.3?`<p class="fd-note" style="margin-top:18px">핵심 팬 ${num(late)}명은 이전 영상의 댓글을 이후 영상보다 나중에 썼어요. 옛 영상을 다시 찾아본 반응이 섞여 있다는 뜻이에요.</p>`:''}</section>`;
  const bar=(t,d,e)=>`<div><span><b>${t}</b><em>긍정 ${pct(d.P,d.n)}% · 부정 ${pct(d.N,d.n)}%${e||''}</em></span><div class="fd-bar">${['P','U','N'].map(k=>`<i style="flex:${d[k]};background:${COL[k]}"></i>`).join('')}</div></div>`;
  h+=`<section class="fd-card"><h3>핵심 팬과 다른 사람들</h3><div class="fd-cmp">
   ${dA.n?bar('이전에만 댓글을 단 사람',dA):''}${bar('핵심 팬, 이전 영상',fA)}${bar('핵심 팬, 이후 영상',fB)}${dB.n?bar('이후에만 댓글을 단 사람',dB):''}</div>
   <div class="fd-leg">${['P','U','N'].map(k=>`<span><i style="background:${COL[k]}"></i>${L[k]}</span>`).join('')}</div></section>`;
  h+=`<section class="fd-card" id="fdAiBox"><h3>AI 해석</h3><p class="fd-ai" id="fdAi">핵심 팬의 전후 댓글을 읽고 있어요.</p></section>`;
  h+=`<section class="fd-card"><h3>같은 사람의 전후 댓글</h3><div class="fd-tabs"></div><div id="fdPairs"></div></section>`;
  const wa=words(rows,'ca'),wb=words(rows,'cb'),wl=(t,w)=>`<div><h4>${t}</h4>${w.map(([x,c])=>`<div class="fd-wd"><span>${esc(x)}</span><i style="width:${c/w[0][1]*100}%"></i><em>${num(c)}명</em></div>`).join('')||'<p>두 명 이상이 함께 쓴 단어가 없어요.</p>'}</div>`;
  if(wa.length||wb.length)h+=`<section class="fd-card"><h3>핵심 팬이 많이 쓴 말</h3><div class="fd-wds">${wl('이전 영상',wa)}${wl('이후 영상',wb)}</div></section>`;
  h+=`<p class="fd-note" style="padding:0 4px">두 영상에 모두 원댓글을 쓴 채널을 핵심 팬으로 셌고, 영상 주인과 답글은 뺐어요. 누구인지 알 수 있는 정보는 표시하거나 저장하지 않아요.${R.aiOk?'':' AI에 연결하지 못해 기본 분석으로 판정했어요.'}${notes.length?' '+esc(notes.join(' ')):''}</p>`;
  out.innerHTML=h;
  /* 전후 댓글 탭 */
  const score=r=>Math.abs(r.d)*3+Math.log10(1+r.a.likes+r.b.likes)+Math.min(1,(r.a.text.length+r.b.text.length)/120);
  const G={up:['더 긍정적',rows.filter(r=>r.d>0)],dn:['더 부정적',rows.filter(r=>r.d<0)],eq:['그대로',rows.filter(r=>!r.d)]};
  const cut=t=>{t=t.replace(/\s+/g,' ').trim();return esc(t.length>160?t.slice(0,159)+'…':t);};
  const show=k=>{$('.fd-tabs').innerHTML=Object.entries(G).filter(g=>g[1][1].length).map(([q,[t,v]])=>`<button type="button" class="cnt-btn${q===k?' active':''}" data-k="${q}" aria-pressed="${q===k}">${t} ${num(v.length)}</button>`).join('');
    const side=(c,s,t)=>`<div><small><i style="background:${COL[s]}"></i>${t} · ${L[s]}</small>${cut(c.text)}</div>`;
    $('#fdPairs').innerHTML=[...G[k][1]].sort((a,b)=>score(b)-score(a)).slice(0,6).map(r=>`<div class="fd-pair">${side(r.a,r.x,'이전')}<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${side(r.b,r.y,'이후')}</div>`).join('');};
  $('.fd-tabs').onclick=e=>{const b=e.target.closest('[data-k]');if(b)show(b.dataset.k);};
  show(dn>=up&&dn?'dn':up?'up':'eq');
  $('#fdOut').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
  /* AI 해석: 바뀐 사람 위주로 최대 40쌍만 보낸다(작성자 정보 없음) */
  const pairs=[...rows].sort((a,b)=>score(b)-score(a)).slice(0,40).map(r=>({a:r.a.text,sa:r.x,b:r.b.text,sb:r.y}));
  const box=$('#fdAi'),inf=v=>({title:v.info.title,date:(v.info.publishedAt||'').slice(0,10)});
  fetch('/api/insight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'fandom',a:inf(A),b:inf(B),stats:{fans:n,up,same,down:dn,posA:pct(fA.P,n),posB:pct(fB.P,n)},pairs})})
   .then(r=>r.json()).then(d=>{if(!box.isConnected)return;if(!d.insight)throw 0;box.textContent=d.insight;}).catch(()=>{if(box.isConnected)box.textContent='AI 해석을 불러오지 못했어요. 나머지 결과는 그대로 볼 수 있어요.';});
}

$('.fd-go').onclick=start;
page.querySelectorAll('.fd-in input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')start();});
/* 화면을 열 때: 방금 분석한 영상이 있으면 '이후 영상'에 채워 둔다 */
window.Fandom={open(){counts();const b=$('#fdB');if(!b.value&&!$('#fdA').value&&window._curVid)b.value='https://youtu.be/'+window._curVid;},render};
})();
