/* 팬덤(베타) — 영상 두 개에 모두 댓글을 단 사람 = 코어 팬
   · 같은 사람인지는 이름이 아니라 유튜브 채널 ID로 맞춘다(이름은 겹치거나 바뀔 수 있음).
   · 작성자 ID는 이 화면의 메모리에서만 쓰고 저장·전송·표시하지 않는다.
   · 최신순으로 모은다: 인기순보다 두 영상에 겹치는 사람이 4~9배 많이 나온다.
   · AI 감정 판정은 코어 팬 전원 + 비교용 무작위 표본(영상마다 최대 SAMPLE명)만 해서 비용을 아낀다.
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
.fd-core{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:32px 40px;align-items:center}.fd-fig{margin:0;min-width:0;text-align:center}.fd-fig figcaption{color:var(--t2);line-height:1.6;word-break:keep-all}
.fd-venn{display:block;width:100%;max-width:336px;height:auto;margin:0 auto 14px;font-family:inherit;overflow:visible}.fd-venn .c{fill:rgba(255,255,255,.05);stroke:rgba(255,255,255,.22);stroke-width:1.2}.fd-venn .k{fill:url(#fdSilver)}.fd-venn .glow{fill:#fff;filter:blur(11px);opacity:.3}.fd-venn .shine{fill:url(#fdShine);transform:translateX(-90px)}.fd-venn text{text-anchor:middle;fill:var(--t1)}.fd-venn .t{font-size:14px;font-weight:600}.fd-venn .s{font-size:13px;fill:rgba(255,255,255,.65)}.fd-venn .n{font-size:19px;font-weight:700}.fd-venn text.d{fill:#121314}
.fd-venn.wait .l,.fd-venn.wait .r,.fd-venn.wait .m{opacity:0}
.fd-venn.in .l{animation:fdL .9s cubic-bezier(.22,1,.36,1) both}.fd-venn.in .r{animation:fdR .9s cubic-bezier(.22,1,.36,1) both}.fd-venn.in .m{animation:fdM .6s ease-out .6s both}
.fd-venn.in .glow{animation:fdGlow 2.8s ease-in-out 1.2s infinite}.fd-venn.in .shine{animation:fdShine 3.6s ease-in-out 1.2s infinite}
@keyframes fdL{from{opacity:0;transform:translateX(-46px)}}@keyframes fdR{from{opacity:0;transform:translateX(46px)}}@keyframes fdM{from{opacity:0}}@keyframes fdGlow{50%{opacity:.75}}@keyframes fdShine{0%{transform:translateX(-90px)}55%,100%{transform:translateX(190px)}}
.fd-big .ab{margin:0 8px 0 0}.fd-sub{font-size:13px;font-weight:500;color:var(--t2);margin-top:28px}.fd-cnts{display:grid;gap:24px}.fd-cnts>div+div{border-top:1px solid rgba(255,255,255,.08);padding-top:24px}.fd-cnts .fd-sub{margin:0 0 8px}.fd-cnts .fd-note{margin-top:8px}.fd-big.est{color:var(--t2)}
.fd-key{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:var(--t2);line-height:1.5}
.fd-key b{display:block;color:var(--t1);font-size:15px;font-weight:600}.fd-key span:nth-child(2){text-align:center}.fd-key span:last-child{text-align:right}
.fd-chg{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:8px}
.fd-chg b{display:block;font-size:30px;font-weight:700;letter-spacing:-.6px}.fd-chg span{font-size:13px;color:var(--t2)}
.fd-flow{width:100%;height:auto;display:block;margin:18px 0 4px;font-family:inherit}
.fd-flow text{fill:var(--t1);font-size:13px;font-weight:600}.fd-flow .s{fill:rgba(255,255,255,.6);font-size:12px;font-weight:500}
.fd-flow path{transition:opacity .2s}.fd-flow:hover path{opacity:.35}.fd-flow path:hover{opacity:1}.fd-flow .hot{animation:fdHot 1.8s ease-in-out infinite}@keyframes fdHot{0%,100%{fill-opacity:.25}50%{fill-opacity:.95}}
.fd-cmp{display:grid;grid-template-columns:1fr 1fr;gap:28px}.fd-grp{display:grid;gap:18px;align-content:start;min-width:0}.fd-grp h4{font-size:13px;font-weight:500;color:var(--t2)}.fd-grp>div>span{display:flex;justify-content:space-between;gap:12px;font-size:14px;margin-bottom:8px}.fd-grp>div>span em{font-style:normal;color:var(--t2);font-size:13px}
.fd-bar{display:flex;height:12px;border-radius:6px;overflow:hidden;gap:1px;background:var(--fill)}
.fd-leg{display:flex;gap:16px;font-size:12px;color:var(--t2);margin-top:16px}.fd-leg i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.fd-tabs{display:flex;gap:6px;margin-bottom:16px;flex-wrap:wrap}.fd-tabs .cnt-btn{height:38px;padding:0 14px;border-radius:10px}
.fd-pair{display:grid;grid-template-columns:minmax(0,1fr) 32px minmax(0,1fr);align-items:stretch;gap:10px}.fd-pair+.fd-pair{margin-top:12px}.fd-pair>svg{align-self:center;justify-self:center;color:var(--t2)}
.fd-cmt{min-width:0;padding:16px 18px;border-radius:14px;background:var(--fill);color:var(--t1);font-size:14px;line-height:1.6;overflow-wrap:anywhere}.fd-cmt>span{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;font-size:12.5px;color:var(--t2)}.fd-cmt b{padding:4px 10px;border-radius:99px;font-size:12.5px;font-weight:600;line-height:1.3}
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
.fd-wd em{font-style:normal;text-align:right;color:var(--t2);font-size:13px}
.fd-note{font-size:13px !important}.fd-ai{font-size:15.5px !important;color:var(--t1) !important}.fd-ai1{margin-bottom:8px}.fd-ai1 b{font-weight:700}
@media(max-width:767px){
 .fd-vids,.fd-cmp,.fd-wds{grid-template-columns:1fr}
 .fd-go{width:100%}.fd-cnt span{width:100%}.fd-vid img{width:96px}.fd-big{font-size:42px}.fd-lead{font-size:15.5px !important}
 .fd-chg{gap:10px}.fd-chg b{font-size:24px}
 .fd-tb .w{width:44%}.fd-type th:nth-child(3),.fd-type td:nth-child(3),.fd-heat .gn{display:none}.fd-heat{min-width:0}.fd-heat thead th{white-space:normal;padding:0 4px 10px;vertical-align:bottom}.fd-heat .dl{width:84px}.fd-tb th:first-child{padding-right:10px}
 .fd-pair{grid-template-columns:minmax(0,1fr);gap:6px}.fd-pair+.fd-pair{margin-top:22px}.fd-pair>svg{transform:rotate(90deg)}.fd-cmt{padding:14px 16px}
 .fd-flow text{font-size:20px}.fd-flow .s{font-size:18px}
}
@media(prefers-reduced-motion:reduce){.fd-prog i,.fd-flow path{transition:none}.fd-venn *{animation:none !important}.fd-flow .hot{animation:none;fill-opacity:.85}}
</style>`);

page.innerHTML=`<div class="fd">
 <section class="card fd-card">
  <div class="fd-in"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="8" r="4"/><circle cx="10" cy="8" r="4"/></svg>비교할 영상</h3><p class="fd-desc" id="fdDesc">두 영상에 모두 댓글을 단 사람을 찾아, 반응이 어떻게 달라졌는지 보여 드려요.</p><input id="fdB" aria-describedby="fdDesc" aria-label="비교할 영상의 YouTube 주소" type="text" inputmode="url" autocomplete="off" placeholder="YouTube 주소"></div>
  <div class="fd-row"><div class="fd-cnt" role="group" aria-label="비교 영상에서 모을 댓글 수"></div><button class="fd-go" type="button">코어 팬 찾기</button></div>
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
  if(_lsCurrentMode==='guest'&&!await useGuest(m=>{err.textContent=m;addHelp(err,m);}))return;
  if(busy)return;
  window.Track&&Track.begin('fandom',max,'time');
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
    prog(68,`코어 팬 ${num(fans.length)}명을 찾았어요. AI가 반응을 읽는 중`);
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
    const dist=v=>({P:v.filter(s=>s==='P').length,U:v.filter(s=>s==='U').length,N:v.filter(s=>s==='N').length,n:v.length});
    render({A,B,older,rows,E,onlyA:onlyA.length,onlyB:onlyB.length,dA:dist(sa.map(k=>vote(A.m.get(k)))),dB:dist(sb.map(k=>vote(B.m.get(k)))),fA:dist(rows.map(r=>r.x)),fB:dist(rows.map(r=>r.y)),aiOk:ai.size>0});
    window.Track&&Track.end(ca.note||cb.note?'part':'ok',ca.list.length+cb.list.length,ca.note||cb.note);
  }catch(e){window.Track&&Track.end('fail',0,e.message);err.textContent=e.message||'비교하지 못했어요. 잠시 후 다시 시도해 주세요.';addHelp(err,err.textContent);}
  finally{busy=false;$('.fd-go').disabled=false;prog(null);}
}

function flow(rows){
  const W=640,H=300,GX=112,BW=4,gap=14,n=rows.length,K=['P','U','N'],h=H-gap*2,c={},ya={},yb={};
  K.forEach(a=>K.forEach(b=>c[a+b]=rows.filter(r=>r.x===a&&r.y===b).length));
  const ta=a=>K.reduce((s,b)=>s+c[a+b],0),tb=b=>K.reduce((s,a)=>s+c[a+b],0);
  let y=0,o='';K.forEach(a=>{ya[a]=y;const z=ta(a)/n*h;if(z)o+=`<rect x="${GX}" y="${y}" width="${BW}" height="${z}" fill="${COL[a]}"/><text x="${GX-14}" y="${y+z/2+1}" text-anchor="end">${L[a]} <tspan class="s">${num(ta(a))}명</tspan></text>`;y+=z+gap;});
  y=0;K.forEach(b=>{yb[b]=y;const z=tb(b)/n*h;if(z)o+=`<rect x="${W-GX-BW}" y="${y}" width="${BW}" height="${z}" fill="${COL[b]}"/><text x="${W-GX+14}" y="${y+z/2+1}">${L[b]} <tspan class="s">${num(tb(b))}명</tspan></text>`;y+=z+gap;});
  const pa={...ya},pb={...yb},x0=GX+BW,x1=W-GX-BW,m=(x0+x1)/2,mx=Math.max(...Object.values(c));let q='';
  K.forEach(a=>K.forEach(b=>{const v=c[a+b];if(!v)return;const z=v/n*h,s=pa[a],e=pb[b];pa[a]+=z;pb[b]+=z;
    q+=`<path${v===mx?' class="hot"':''} d="M${x0} ${s}C${m} ${s} ${m} ${e} ${x1} ${e}V${e+z}C${m} ${e+z} ${m} ${s+z} ${x0} ${s+z}Z" fill="${COL[b]}" fill-opacity="${a===b?.22:.55}"${tip(`${L[a]} → ${L[b]}`,`${num(v)}명 (${pct(v,n)}%)`)}></path>`;}));
  return `<svg class="fd-flow" viewBox="0 -8 ${W} ${H+16}" role="img" aria-label="코어 팬의 반응이 원본 영상에서 비교 영상으로 어떻게 옮겨 갔는지">${q}${o}</svg>`;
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
/* 전체 댓글 기준 코어 팬 추정.
   유튜브가 알려주는 전체 수에는 답글이 섞여 있어, 모은 댓글의 답글 비율로 원댓글 수를 추산한 뒤 표본 비율만큼 늘린다.
   늘리는 속도는 표본에서 잰다: 최신 절반만 봤을 때와 다 봤을 때 겹친 사람 수의 비(2배면 지수 1, 4배면 지수 2).
   모은 비율이 10%보다 낮거나 겹친 사람이 적어 오차가 크면 v 없이 {hide}만 돌려준다. 둘 다 전부 모았거나 전체 수를 모르면 null */
function topLevel(v){const L=v.c.list,p=Math.min(v.c.pop||0,L.length),sum=a=>a.reduce((s,c)=>s+(c.rc||0),0);
  if(v.c.all)return L.length;if(!v.info.commentCount)return 0;
  const rest=L.slice(p),base=rest.length>=50?rest:L,left=v.info.commentCount-p-sum(L.slice(0,p));
  return Math.max(L.length,p+left*base.length/(base.length+sum(base)));}
function newestHalf(v){const L=v.c.list;if(v.c.all)return new Set(L.map(c=>c.id));
  const p=Math.min(v.c.pop||0,L.length),R=L.length-p>=100?L.slice(p):L;return {all:new Set(R.map(c=>c.id)),half:new Set([...R].sort((a,b)=>b.at-a.at).slice(0,R.length>>1).map(c=>c.id))};}
function forecast(A,B,n){
  const ta=topLevel(A),tb=topLevel(B);if(!n||!ta||!tb||(A.c.all&&B.c.all))return null;
  const ka=ta/A.c.list.length,kb=tb/B.c.list.length,one=A.c.all||B.c.all,k=one?ka*kb:Math.sqrt(ka*kb);
  const ha=newestHalf(A),hb=newestHalf(B);let f=0,h=0;
  for(const id of A.m.keys())if(B.m.has(id)){if((ha.all||ha).has(id)&&(hb.all||hb).has(id))f++;if((ha.half||ha).has(id)&&(hb.half||hb).has(id))h++;}
  if(Math.max(ka,kb)>10||h<12)return {hide:true};
  const e=Math.max(one?.5:1,Math.min(one?1:2,Math.log2(f/h))),err=Math.log(k)*Math.sqrt(Math.max(0,1/h-1/f))/Math.LN2;
  if(err>.3)return {hide:true};
  const x=Math.max(n,Math.min(A.m.size*ka,B.m.size*kb,n*k**e)),d=x<100?1:10**(Math.floor(Math.log10(x))-1);
  return {v:Math.max(n,Math.round(x/d)*d)};
}
/* 두 원(중심 222·338, 반지름 100)이 겹치는 부분 */
const LENS='M280 60.5A100 100 0 0 1 280 223.5A100 100 0 0 1 280 60.5Z';
function render(R){
  const {A,B,rows,fA,fB,dA,dB}=R,n=rows.length,out=$('#fdOut'),uA=A.m.size,uB=B.m.size;
  const vid=(v,t)=>`<div class="fd-vid"><img src="https://img.youtube.com/vi/${v.vid}/mqdefault.jpg" alt=""><div><b>${esc(v.info.title)}</b><small>${t} · ${day(v.info.publishedAt)}<br>댓글 ${num(v.c.list.length)}개 수집</small></div></div>`;
  let h=`<section class="card fd-card"><div class="fd-vids">${vid(A,'원본 영상')}${vid(B,'비교 영상')}</div></section>`;
  const partial=!A.c.all||!B.c.all,notes=[...new Set([A.c.note,B.c.note].filter(Boolean))];
  if(!n){out.innerHTML=h+`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="8" r="4"/><circle cx="10" cy="8" r="4"/></svg>겹치는 댓글 작성자를 찾지 못했어요</h3><p>${partial?'모으는 댓글 수를 늘리거나, ':''}같은 채널의 영상이나 올린 날짜가 가까운 영상으로 비교해 보세요.</p></section>`;return;}
  const up=rows.filter(r=>r.d>0).length,dn=rows.filter(r=>r.d<0).length,same=n-up-dn,p=signP(up,dn),few=n<MIN_FANS,fz=forecast(A,B,n),fc=fz&&fz.v?fz:null;
  const verdict=few?'인원이 적어 참고용으로 봐 주세요.':p<.05?`원본 영상보다 비교 영상에서 반응이 더 ${up>dn?'좋아요':'나빠요'}.`:'두 영상의 반응이 비슷해요.';
  const late=R.older?0:rows.filter(r=>r.a.at>r.b.at).length;
  /* 요약 첫 문장은 AI에 맡기지 않고 계산한 값으로 항상 같은 형식으로 쓴다 */
  const lead=`두 영상에 공통으로 댓글을 단 코어 팬은 <b>${num(n)}명</b>${fc?`이고, 전체 댓글을 기준으로 보면 <b>약 ${num(fc.v)}명</b>으로 예상돼요.`:'이에요.'}`;
  h=`<section class="card fd-card" id="fdAiBox"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z"/></svg>AI 요약</h3><p class="fd-ai fd-ai1">${lead}</p><p class="fd-ai" id="fdAi" role="status">AI가 요약하는 중…</p></section>`+h;
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="8" r="4"/><circle cx="10" cy="8" r="4"/></svg>코어 팬</h3>
   <div class="fd-core"><div class="fd-cnts"><div><h4 class="fd-sub">댓글이 겹친 코어 팬</h4><div class="fd-big">${num(n)}<small>명</small></div><p class="fd-note">${partial?'모은 댓글에서':'두 영상의 모든 댓글에서'} 실제로 확인한 인원이에요.</p></div>
   ${fc?`<div><h4 class="fd-sub">전체 코어 팬</h4><div class="fd-big est"><small class="ab">약</small>${num(fc.v)}<small>명</small></div><p class="fd-note">모으지 않은 댓글까지 넓혀 계산한 추정치예요.${few?' 확인된 인원이 적어 참고용으로 봐 주세요.':''}</p></div>`:fz?'<div><h4 class="fd-sub">전체 코어 팬</h4><p class="fd-note">모은 댓글만으로는 믿을 만한 추정치를 내기 어려워 표시하지 않았어요. 댓글 수를 늘리면 나올 수 있어요.</p></div>':''}</div>
   <figure class="fd-fig"><svg class="fd-venn" viewBox="112 0 336 252" role="img" aria-label="원본 영상에만 댓글을 단 사람 ${num(R.onlyA)}명, 두 영상 모두에 단 코어 팬 ${num(n)}명, 비교 영상에만 단 사람 ${num(R.onlyB)}명">
    <defs><clipPath id="fdLens"><path d="${LENS}"/></clipPath><linearGradient id="fdSilver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cfd3db"/><stop offset="1" stop-color="#f4f5f7"/></linearGradient><linearGradient id="fdShine"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g class="l"><circle class="c" cx="222" cy="142" r="100"/><text class="t" x="222" y="24">원본 영상</text><text class="s" x="174" y="132">여기만</text><text class="n" x="174" y="158">${num(R.onlyA)}명</text></g>
    <g class="r"><circle class="c" cx="338" cy="142" r="100"/><text class="t" x="338" y="24">비교 영상</text><text class="s" x="386" y="132">여기만</text><text class="n" x="386" y="158">${num(R.onlyB)}명</text></g>
    <g class="m"><path class="glow" d="${LENS}"/><path class="k" d="${LENS}"/><g clip-path="url(#fdLens)"><g transform="skewX(-18)"><rect class="shine" x="250" y="50" width="46" height="190"/></g></g><text class="s d" x="280" y="132">코어 팬</text><text class="n d" x="280" y="158">${num(n)}명</text></g></svg>
   <figcaption class="fd-note">두 영상 모두에 댓글을 단 가운데 사람들을 코어 팬이라고 봤어요.</figcaption></figure></div></section>`;
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h9M8.5 2.5L11 5 8.5 7.5M14 11H5M7.5 8.5L5 11l2.5 2.5"/></svg>코어 팬 반응 변화</h3>
   <div class="fd-chg"><div><b style="color:#3fc588">${pct(up,n)}%</b><span>긍정 변화 ${num(up)}명</span></div><div><b>${pct(same,n)}%</b><span>유지 ${num(same)}명</span></div><div><b style="color:#f0686d">${pct(dn,n)}%</b><span>부정 변화 ${num(dn)}명</span></div></div>
   <p class="fd-lead">${verdict}</p>${flow(rows)}<div class="fd-key" style="margin-top:12px"><span>원본 영상</span><span>비교 영상</span></div>
   ${late>n*.3?`<p class="fd-note" style="margin-top:18px">원본 영상을 나중에 다시 찾아와 남긴 댓글도 포함돼 있어요 (${num(late)}명)</p>`:''}</section>`;
  /* 코어 팬 유형 */
  const types=[['꾸준한 팬','긍정 유지',r=>r.x==='P'&&r.y==='P',COL.P],[R.older?'비교 영상을 더 좋아한 팬':'호감이 커진 팬','비교 영상에 더 긍정적',r=>r.d>0,'#7fd4a8'],['지켜보는 팬','중립 유지',r=>r.x==='U'&&r.y==='U',COL.U],[R.older?'원본 영상을 더 좋아한 팬':'마음이 식은 팬','비교 영상에 더 부정적',r=>r.d<0,'#f0989b'],['비판적인 팬','부정 유지',r=>r.x==='N'&&r.y==='N',COL.N]]
    .map(([t,s,f,c])=>{const v=rows.filter(f),cs=v.flatMap(r=>r.cb);return {t,s,c,n:v.length,cm:cs.length,lk:cs.length?cs.reduce((a,x)=>a+x.likes,0)/cs.length:0};});
  const mt=Math.max(...types.map(t=>t.n)),dec=v=>v>=10?num(Math.round(v)):v.toFixed(1);
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="5" r="2.8"/><path d="M2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/></svg>코어 팬 유형</h3><div class="fd-scroll"><table class="fd-tb fd-type"><thead><tr><th>유형</th><th class="w">사람 수</th><th>비중</th><th>평균 좋아요</th></tr></thead><tbody>
   ${types.map(t=>`<tr><th><b>${t.t}</b><small>${t.s}</small></th><td class="w"><div class="fd-hb"><i style="width:${t.n/mt*62}%;background:${t.c}"></i><span>${num(t.n)}명</span></div></td><td>${pct(t.n,n)}%</td><td>${t.cm?dec(t.lk):'—'}</td></tr>`).join('')}</tbody></table></div>
   <p class="fd-note" style="margin-top:16px">평균 좋아요는 비교 영상 댓글 하나가 받은 좋아요예요.</p></section>`;
  /* 세부 감정 표 */
  if(R.E&&R.E.some(e=>Object.keys(EM).some(k=>e[k]))){
    const cols=[['원본 영상','일반'],['원본 영상','코어 팬'],['비교 영상','일반'],['비교 영상','코어 팬']],E=[R.E[0],R.E[1],R.E[3],R.E[2]],P=k=>E.map(e=>e.n?e[k]/e.n*100:null),keys=Object.keys(EM).filter(k=>R.E.some(e=>e[k])),mx=Math.max(...keys.flatMap(k=>P(k).map(v=>v||0)),1);
    const mv=keys.map(k=>({k,d:Math.round(P(k)[3])-Math.round(P(k)[1])})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))[0];
    h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M5.7 9.6c.6.8 1.4 1.2 2.3 1.2s1.7-.4 2.3-1.2M6 6.3v.4M10 6.3v.4"/></svg>세부 감정 변화</h3>${!few&&Math.abs(mv.d)>=5?`<p class="fd-lead" style="margin:-6px 0 18px">‘${EM[mv.k]}’ 감정이 가장 크게 ${mv.d>0?'늘었어요':'줄었어요'}.</p>`:''}
     <div class="fd-scroll"><table class="fd-tb fd-heat"><thead><tr><th>감정</th>${cols.map(([v,g])=>`<th${g==='일반'?' class="gn"':''}><small>${v}</small>${g}</th>`).join('')}<th><small>코어 팬</small>변화</th></tr></thead><tbody>
     ${keys.map(k=>{const p=P(k),bad='DWAMH'.includes(k),rgb=bad?'224,74,80':'31,174,108',d=Math.round(p[3])-Math.round(p[1]);return `<tr><th><b>${EM[k]}</b></th>${p.map((v,i)=>`<td${i%2?'':' class="gn"'}${tip(`${cols[i].join(' ')} · ${EM[k]}`,v==null?'자료 없음':`${num(E[i][k])}명 / ${num(E[i].n)}명`)}><span style="background:rgba(${rgb},${v?(.1+v/mx*.62).toFixed(2):0})">${v==null?'—':Math.round(v)+'%'}</span></td>`).join('')}<td class="dl">${d?`${d>0?'▲':'▼'} ${Math.abs(d)}%p`:'—'}</td></tr>`;}).join('')}</tbody></table></div>
     <p class="fd-note" style="margin-top:16px">각 감정을 드러낸 사람의 비율이에요.</p></section>`;
  }
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3h11v7.5H7L4 13v-2.5H2.5z"/></svg>코어 팬 댓글 변화</h3><div class="fd-tabs"></div><div id="fdPairs"></div></section>`;
  const bar=(t,d)=>`<div><span><b>${t}</b><em>긍정 ${pct(d.P,d.n)}% · 부정 ${pct(d.N,d.n)}%</em></span><div class="fd-bar">${['P','U','N'].map(k=>`<i style="flex:${d[k]};background:${COL[k]}"></i>`).join('')}</div></div>`;
  h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h12M2 8h8M2 12h10"/></svg>긍/부정 감정 비교</h3><div class="fd-cmp">
   ${[['원본 영상',dA,fA],['비교 영상',dB,fB]].map(([t,g,f])=>`<div class="fd-grp"><h4>${t}</h4>${g.n?bar('일반',g):''}${bar('코어 팬',f)}</div>`).join('')}</div>
   <div class="fd-leg">${['P','U','N'].map(k=>`<span><i style="background:${COL[k]}"></i>${L[k]}</span>`).join('')}</div><p class="fd-note" style="margin-top:12px">일반은 두 영상 중 한 곳에만 댓글을 남긴 사람이에요.</p></section>`;
  /* 관심사 변화: 그 말을 쓴 코어 팬 수의 차이 */
  const wa=words(rows,'ca'),wb=words(rows,'cb'),W=[...new Set([...wa.keys(),...wb.keys()])].map(w=>({w,a:wa.get(w)||0,b:wb.get(w)||0})).filter(x=>Math.max(x.a,x.b)>1);
  const wu=W.filter(x=>x.b>x.a).sort((x,y)=>(y.b-y.a)-(x.b-x.a)||y.b-x.b).slice(0,7),wd=W.filter(x=>x.a>x.b).sort((x,y)=>(y.a-y.b)-(x.a-x.b)||y.a-x.a).slice(0,7),wm=Math.max(1,...[...wu,...wd].map(x=>Math.max(x.a,x.b)));
  const wl=(t,v)=>`<div><h4>${t}</h4>${v.map(x=>`<div class="fd-wd"${tip(esc(x.w),`원본 ${num(x.a)}명 → 비교 ${num(x.b)}명`)}><span>${esc(x.w)}</span><div><i style="width:${x.a/wm*100}%"></i><i class="k" style="width:${x.b/wm*100}%"></i></div><em>${x.a} → ${x.b}명</em></div>`).join('')||'<p>해당하는 키워드가 없어요.</p>'}</div>`;
  if(wu.length||wd.length)h+=`<section class="card fd-card"><h3 class="sec-zone-title"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5h10M3 10.5h10M6.5 2.5l-1.5 11M11 2.5l-1.5 11"/></svg>코어 팬 키워드 변화</h3><div class="fd-wds">${wl('늘어난 키워드',wu)}${wl('줄어든 키워드',wd)}</div><div class="fd-leg"><span><i style="background:#62656d"></i>원본 영상</span><span><i style="background:#f1f1f2"></i>비교 영상</span></div></section>`;
  h+=`<p class="fd-note" style="padding:0 4px">코어 팬은 두 영상에 모두 댓글을 남긴 사람이에요.${partial?' 반응과 감정은 모은 댓글을 기준으로 보여줘요.':''} 작성자 정보는 저장하지 않아요.${R.aiOk?'':' AI에 연결하지 못해 기본 분석으로 판정했어요.'}${notes.length?' '+esc(notes.join(' ')):''}</p>`;
  out.innerHTML=h;
  /* 겹침 그래프는 화면에 들어올 때 움직이기 시작한다 */
  const vn=$('.fd-venn');if(window.IntersectionObserver){vn.classList.add('wait');new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){vn.classList.replace('wait','in');o.disconnect();}},{threshold:.35}).observe(vn);}
  /* 전후 댓글 탭 */
  const score=r=>Math.abs(r.d)*3+Math.log10(1+r.a.likes+r.b.likes)+Math.min(1,(r.a.text.length+r.b.text.length)/120);
  const G={up:['긍정 변화',rows.filter(r=>r.d>0)],dn:['부정 변화',rows.filter(r=>r.d<0)],eq:['유지',rows.filter(r=>!r.d)]};
  const cut=t=>{t=t.replace(/\s+/g,' ').trim();return esc(t.length>160?t.slice(0,159)+'…':t);};
  const show=k=>{$('.fd-tabs').innerHTML=Object.entries(G).filter(g=>g[1][1].length).map(([q,[t,v]])=>`<button type="button" class="cnt-btn${q===k?' active':''}" data-k="${q}" aria-pressed="${q===k}">${t} ${num(v.length)}</button>`).join('');
    const chip=s=>`<b style="background:${{P:'rgba(31,174,108,.2)',U:'rgba(140,144,152,.22)',N:'rgba(224,74,80,.2)'}[s]};color:${{P:'#5fd39e',U:'#c9cbd0',N:'#ff8f93'}[s]}">${L[s]}</b>`,side=(c,s,t)=>`<div class="fd-cmt"><span>${t}${chip(s)}</span>${cut(c.text)}</div>`;
    $('#fdPairs').innerHTML=[...G[k][1]].sort((a,b)=>score(b)-score(a)).slice(0,6).map(r=>`<div class="fd-pair">${side(r.a,r.x,'원본 영상')}<svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${side(r.b,r.y,'비교 영상')}</div>`).join('');};
  $('.fd-tabs').onclick=e=>{const b=e.target.closest('[data-k]');if(b)show(b.dataset.k);};
  show(dn>=up&&dn?'dn':up?'up':'eq');
  $('#fdOut').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
  /* AI 해석: 바뀐 사람 위주로 최대 40쌍만 보낸다(작성자 정보 없음) */
  const pairs=[...rows].sort((a,b)=>score(b)-score(a)).slice(0,40).map(r=>({a:r.a.text,sa:r.x,b:r.b.text,sb:r.y}));
  const box=$('#fdAi'),inf=v=>({title:v.info.title,date:(v.info.publishedAt||'').slice(0,10)});
  fetch('/api/insight',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:LANG(),mode:'fandom',a:inf(A),b:inf(B),stats:{fans:n,up,same,down:dn,posA:pct(fA.P,n),posB:pct(fB.P,n)},pairs})})
   .then(r=>r.json()).then(d=>{if(!box.isConnected)return;if(!d.insight)throw 0;box.textContent=d.insight;}).catch(()=>{if(box.isConnected){box.textContent='AI 요약을 불러오지 못했어요.';addHelp(box,'AI 요약 실패');}});
}

$('.fd-go').onclick=start;
page.querySelectorAll('.fd-in input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')start();});
/* 화면을 열 때: 대시보드에서 분석한 영상을 기준으로 삼는다 */
window.Fandom={open(){counts();if(busy)return;const v=/^[\w-]{11}$/.test(window._fdVid||'')?window._fdVid:'';
  if(v!==cur){cur=v;const o=cntOptions();max=o.find(x=>x>=allData.length)||o[o.length-1];counts();$('#fdOut').innerHTML='';$('#fdB').value='';}
  $('.fd-err').textContent=v?'':NEED;$('.fd-go').disabled=!v;},render};
})();
