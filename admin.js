/* 관리자 대시보드 — 멤버스(관리자)로 로그인했을 때만 불러온다. 볼 권한은 서버(/api/admin)가 확인한다.
   그래프는 흰색·회색 한 가지로 양만 보여 주고, 빨간색은 실패·오류에만 쓴다. */
(()=>{
const page=document.getElementById('subpage-admin');if(!page)return;
const $=s=>page.querySelector(s),num=n=>Math.round(n||0).toLocaleString(),h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const MODE={guest:'게스트',byok:'BYOK',members:'멤버스',none:'로그인 전'},DEV={pc:'PC',mobile:'모바일',tablet:'태블릿'},LG={ko:'한국어',en:'영어'};
const PG={dashboard:'대시보드',summary:'요약',wordcloud:'워드클라우드',timeseries:'시계열',sentiment:'감정 분석',fandom:'팬덤',export:'내보내기 및 데이터'};
const BR={chrome:'Chrome',safari:'Safari',edge:'Edge',samsung:'삼성 인터넷',firefox:'Firefox',whale:'웨일',kakao:'카카오톡',instagram:'인스타그램',naver:'네이버 앱',other:'기타'};
const OS={ios:'iOS',android:'Android',windows:'Windows',mac:'macOS',linux:'Linux',other:'기타'},BK={new:'처음 방문',day:'같은 날 다시 방문',week:'7일 안에 다시 방문',later:'7일 지나 다시 방문',none:'알 수 없음'};
const CK={run:'분석 시작',count:'댓글 수 고르기',order:'인기순·최신순',history:'히스토리 열기',history_open:'지난 분석 열기',history_clear:'히스토리 지우기',terms:'이용약관',guide:'키 발급 안내',byok:'BYOK 로그인',guest:'게스트 로그인',members:'멤버스 로그인',logout:'로그아웃',lang:'언어 바꾸기',csv:'CSV 내려받기',json:'JSON 내려받기',pdf:'PDF 보고서',word:'단어 눌러 보기',wc_filter:'워드클라우드 필터',ts_filter:'시계열 필터',ts_chart:'시계열 그래프',crowd:'군중 화면',crowd_zoom:'군중 확대·축소',block:'차단어 추가',comment_filter:'댓글 필터',more:'댓글 더 보기',stream:'댓글 흐름 조작',reply_copy:'답글 예시 복사',video:'유튜브 영상 열기',fandom_run:'코어 팬 찾기',fandom_tab:'팬덤 탭',contact:'문의하기',contact_error:'오류에서 문의하기'};
const ER={yt_quota:'YouTube 할당량 소진',yt_perm:'YouTube 권한 오류',yt_off:'댓글이 막힌 영상',yt_missing:'없는 영상',yt_conn:'YouTube 연결 불안정',yt_bad:'YouTube 요청 거절',ai_down:'AI 분석 실패',ai_key:'사용자 AI 키 문제',ai_solution:'AI 솔루션 실패',ai_summary:'AI 요약 실패',expired:'로그인 만료',network:'인터넷 끊김',busy:'요청이 너무 많음',guest_quota:'게스트 횟수 소진',guest_login:'게스트 로그인 실패',member_code:'멤버스 코드 틀림',member_login:'멤버스 로그인 실패',byok_login:'BYOK 키 확인 실패',url_bad:'잘못된 주소',js:'화면 코드 오류',other:'기타'};
/* 사용자가 스스로 풀 수 있거나 정상적인 제한 */
const SOFT=new Set(['yt_off','yt_missing','url_bad','guest_quota','member_code','expired','network','byok_login','ai_key']);
const RS={ok:'완료',part:'일부 수집',fail:'실패',left:'도중에 나감'};
const ST={ok:['정상','g'],quota:['할당량 소진','r'],bad:['키 오류','r'],none:['설정 안 됨','n'],unknown:['확인 못 함','n']};

document.head.insertAdjacentHTML('beforeend',`<style>
body.admin-on #videoInfoSec,body.admin-on #errBox,body.admin-on #floatingSearchBar,body.admin-on #analysisZoneDivider,body.admin-on #progSec{display:none !important}
.ad{display:grid;gap:14px;word-break:keep-all;font-variant-numeric:tabular-nums}.ad .card{min-width:0}
.ad h3{margin-bottom:16px}.ad p{font-size:14px;line-height:1.7;color:var(--t2)}
.ad-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.ad-top h2{font-size:22px;font-weight:700;letter-spacing:-.5px}.ad-top small{display:block;margin-top:4px;font-size:12.5px;color:var(--t2)}
.ad-seg{display:flex;gap:6px;flex-wrap:wrap}.ad-seg .cnt-btn{height:38px;padding:0 14px;border-radius:10px}
.ad-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.ad-kpi .card{padding:20px}
.ad-kpi span{font-size:13px;color:var(--t2)}.ad-kpi b{display:block;margin-top:8px;font-size:30px;font-weight:700;letter-spacing:-.8px;line-height:1.15}.ad-kpi em{display:block;margin-top:6px;font-style:normal;font-size:12px;color:var(--t2);min-height:18px}
.ad-st{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.ad-st>div{min-width:0}.ad-st span{font-size:13px;color:var(--t2)}.ad-st b{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:15px;font-weight:600}.ad-st small{display:block;margin-top:4px;font-size:12px;color:var(--t2);line-height:1.6}
.ad-dot{flex:none;width:8px;height:8px;border-radius:50%;background:#6b7280}.ad-dot.g{background:var(--green)}.ad-dot.r{background:var(--red)}
.ad-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}.ad-hd h3{margin:0}
.ad-plot{position:relative;height:200px;margin-left:40px;border-bottom:1px solid var(--line2)}
.ad-plot .y{position:absolute;left:0;right:0;height:0;border-top:1px solid var(--line)}.ad-plot .y span{position:absolute;right:100%;margin-right:8px;top:-8px;text-align:right;font-size:11px;line-height:16px;color:var(--t2)}
.ad-cols{position:absolute;inset:0;display:flex;gap:2px}.ad-col{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;border:0;padding:0;background:none;font:inherit;outline-offset:-2px}
.ad-col:hover,.ad-col:focus-visible{background:rgba(255,255,255,.05)}.ad-col i{display:block;width:100%;max-width:24px;min-height:2px;background:#e4e5e8}.ad-col i:first-child{border-radius:4px 4px 0 0}.ad-col i.r{background:var(--red)}.ad-col i+i{margin-top:2px}
.ad-x{display:flex;gap:2px;margin:8px 0 0 40px;font-size:11px;color:var(--t2)}.ad-x span{flex:1;min-width:0;text-align:center;white-space:nowrap;overflow:visible;display:flex;justify-content:center}
.ad-tip{position:absolute;z-index:5;bottom:calc(100% - 26px);padding:9px 12px;border-radius:9px;background:#2a2b2f;color:var(--t1);font-size:12px;line-height:1.7;white-space:nowrap;pointer-events:none;transform:translateX(-50%);box-shadow:0 6px 20px rgba(0,0,0,.4)}
.ad-leg{display:flex;gap:16px;margin:14px 0 0 40px;font-size:12px;color:var(--t2)}.ad-leg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;background:#e4e5e8}.ad-leg i.r{background:var(--red)}
.ad-2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ad-3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.ad-bars{display:grid;gap:12px}.ad-bars>div{display:grid;gap:6px}.ad-bars span{display:flex;justify-content:space-between;gap:12px;font-size:13.5px}.ad-bars span>:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ad-bars em{flex:none;font-style:normal;color:var(--t2);font-size:13px}
.ad-bars i{display:block;height:6px;border-radius:0 3px 3px 0;background:#d4d5d9;min-width:2px}.ad-bars i.r{background:var(--red)}
.ad-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}.ad-tb{width:100%;border-collapse:collapse;font-size:13.5px}.ad-tb th{padding:0 14px 10px 0;text-align:left;font-size:12px;font-weight:500;color:var(--t2);white-space:nowrap}.ad-tb td{padding:11px 14px 11px 0;border-top:1px solid var(--line);white-space:nowrap}.ad-tb .n{text-align:right}.ad-tb td .ad-dot{display:inline-block;margin-right:8px}
.ad-more{margin-top:14px;height:40px;padding:0 16px;border:0;border-radius:10px;background:var(--fill);color:var(--t1);font:500 13px/1 inherit;font-family:inherit;cursor:pointer}
.ad-none{font-size:13.5px !important}.ad-steps{margin:10px 0 0;padding-left:20px;font-size:14px;line-height:1.9;color:var(--t2)}
@media(max-width:900px){.ad-kpi,.ad-st{grid-template-columns:1fr 1fr}.ad-3{grid-template-columns:1fr 1fr}}
@media(max-width:640px){.ad-2,.ad-3{grid-template-columns:1fr}.ad-kpi{gap:10px}.ad-kpi .card{padding:16px}.ad-kpi b{font-size:24px}.ad-plot,.ad-x,.ad-leg{margin-left:32px}}
</style>`);

const IC=d=>`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={st:'<path d="M2 8h3l2-5 3 10 2-5h2"/>',tr:'<path d="M3 13V8M8 13V3M13 13v-7"/>',pg:'<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6h12"/>',ck:'<path d="M5 2.5l8 6-3.6.7-1.6 3.6z"/>',us:'<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.4-2.6 2.4-4 5-4s4.600 1.400 5 4"/>',er:'<path d="M8 2.500l6 11H2zM8 6.500v3.200M8 11.600v.1"/>',li:'<path d="M3 4h10M3 8h10M3 12h6"/>',ck2:'<circle cx="8" cy="8" r="6"/><path d="M8 5v3.500l2 2"/>'};
const T3=(ic,t)=>`<h3 class="sec-zone-title">${IC(I[ic])}${t}</h3>`,none=t=>`<p class="ad-none">${t||'아직 기록이 없어요.'}</p>`;
const secs=s=>s>=60?`${Math.floor(s/60)}분 ${Math.round(s%60)}초`:`${Math.round(s)}초`;
const when=t=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(t),g=k=>p.find(x=>x.type===k).value;return `${g('month')}.${g('day')} ${g('hour')}:${g('minute')}`;};
const sum=(ds,k)=>ds.reduce((a,d)=>a+(d.c[k]||0),0);
const group=(ds,p)=>{const o={};ds.forEach(d=>{for(const k in d.c)if(k.startsWith(p+'|'))o[k.slice(p.length+1)]=(o[k.slice(p.length+1)]||0)+d.c[k];});return o;};
/* 많은 순 막대 목록. 막대 길이는 가장 큰 값 기준, 오른쪽 숫자는 횟수와 비율 */
function bars(o,names,{max=8,red,others=true}={}){
  const l=Object.entries(o).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),all=l.reduce((a,x)=>a+x[1],0);if(!l.length)return none();
  const top=l.slice(0,max),rest=l.slice(max).reduce((a,x)=>a+x[1],0);if(rest&&others)top.push(['_',rest]);const mx=Math.max(...top.map(x=>x[1]));
  return `<div class="ad-bars">${top.map(([k,v])=>`<div><span><b style="font-weight:500">${k==='_'?'그 밖에':h(names?names[k]||k:k)}</b><em>${num(v)} · ${Math.round(v/all*100)}%</em></span><i class="${red&&red(k)?'r':''}" style="width:${v/mx*100}%"></i></div>`).join('')}</div>`;
}
let D=null,days=7,metric='run',busy=false,moreR=15,moreE=15;

/* 추이: 오늘은 시간대별, 그 밖에는 날짜별 */
function plot(ds,m){
  const P={run:[['rh','run'],'분석 횟수'],visit:[['vh','visit'],'방문'],err:[['eh','err'],'오류']}[m];
  let L;
  if(days===1){const g=group(ds,P[0][0]);L=Array.from({length:24},(_,i)=>({x:`${i}시`,s:i%3===0?String(i):'',v:g[String(i).padStart(2,'0')]||0}));}
  else L=[...ds].reverse().map((d,i,a)=>{const s=`${+d.d.slice(4,6)}.${+d.d.slice(6)}`,st=Math.ceil(a.length/7);return {x:s,s:(a.length-1-i)%st===0?s:'',v:d.c[P[0][1]]||0,bad:m==='run'?d.c['run|fail']||0:0};});
  if(!L.some(x=>x.v))return none();
  const mx=Math.max(...L.map(x=>x.v)),p=10**Math.floor(Math.log10(mx)),top=mx<=4?4:[1,2,4,5,8,10].map(k=>k*p).find(k=>k>=mx),H=v=>v/top*100;
  return `<div class="ad-plot">${[1,.5].map(k=>`<div class="y" style="top:${(1-k)*100}%"><span>${num(top*k)}</span></div>`).join('')}<div class="ad-cols">${L.map((x,i)=>{const red=m==='err'?x.v:x.bad||0,ok=x.v-red;
    return `<button type="button" class="ad-col" data-i="${i}" aria-label="${x.x} ${P[1]} ${num(x.v)}">${red?`<i class="r" style="height:${H(red)}%"></i>`:''}${ok>0?`<i style="height:${H(ok)}%"></i>`:''}</button>`;}).join('')}</div></div>
  <div class="ad-x" aria-hidden="true">${L.map(x=>`<span>${x.s}</span>`).join('')}</div>${m==='run'&&days>1?'<div class="ad-leg"><span><i></i>완료·일부 수집·도중에 나감</span><span><i class="r"></i>실패</span></div>':''}`.replace('<div class="ad-plot">',()=>{plot.L=L;plot.n=P[1];return '<div class="ad-plot">';});
}
function tips(){
  const box=$('.ad-plot');if(!box)return;let tip=null;const off=()=>{tip&&tip.remove();tip=null;};
  const on=e=>{const c=e.target.closest('.ad-col');off();if(!c)return;const x=plot.L[c.dataset.i];tip=document.createElement('div');tip.className='ad-tip';
    tip.innerHTML=`<b>${x.x}</b><div><span>${plot.n}</span> <span>${num(x.v)}회</span></div>${x.bad?`<div><span>실패</span> <span>${num(x.bad)}회</span></div>`:''}`;box.append(tip);
    const w=tip.offsetWidth/2,cx=c.offsetLeft+c.offsetWidth/2;tip.style.left=Math.min(Math.max(cx,w-30),box.clientWidth-w)+'px';};
  box.addEventListener('pointerover',on);box.addEventListener('focusin',on);box.addEventListener('pointerleave',off);box.addEventListener('focusout',off);
}
function health(x){
  const c=(t,s,sub='')=>`<div><span>${t}</span><b><i class="ad-dot ${ST[s][1]}"></i><span style="font-size:15px;color:var(--t1)">${ST[s][0]}</span></b>${sub}</div>`,usd=v=>'$'+(v<1?v.toFixed(3):v.toFixed(2)),a=x.ai;
  return `<section class="card">${T3('st','API 상태')}<div class="ad-st">${c('게스트 YouTube 키',x.g1)}${c('게스트 예비 키',x.g2)}${c('멤버스 YouTube 키',x.mem)}${c('AI 키',a.state,`${a.left!=null?`<small><span>남은 한도</span> <span>${usd(a.left)}</span></small>`:''}${a.day!=null?`<small><span>오늘 사용</span> <span>${usd(a.day)}</span></small>`:''}${a.month!=null?`<small><span>이번 달 사용</span> <span>${usd(a.month)}</span></small>`:''}`)}</div></section>`;
}
function head(){
  return `<div class="ad-top"><div><h2>관리자 대시보드</h2>${D?`<small><span>한국 시간 기준</span> · <span>${when(D.now)}</span> <span>업데이트</span></small>`:''}</div>
  <div class="ad-seg" role="group" aria-label="기간">${[[1,'오늘'],[7,'7일'],[30,'30일'],[90,'90일']].map(([n,t])=>`<button type="button" class="cnt-btn${n===days?' active':''}" data-d="${n}" aria-pressed="${n===days}">${t}</button>`).join('')}<button type="button" class="cnt-btn" data-r>새로고침</button></div></div>`;
}
function draw(){
  if(!D)return;
  if(!D.ready||D.failed){
    page.innerHTML=`<div class="ad">${head()}${health(D.health)}<section class="card">${T3('li',D.failed?'기록을 불러오지 못했어요':'기록 저장소를 연결해 주세요')}${D.failed?'<p>저장소가 응답하지 않아요. 잠시 후 새로고침해 주세요.</p>':'<p>이용 내역과 오류를 쌓아 둘 저장소가 아직 없어요. 연결한 뒤부터 기록이 쌓여요.</p><ol class="ad-steps"><li>Vercel에서 opinion 프로젝트의 Storage 메뉴를 열어요.</li><li>Upstash의 Redis를 골라 무료 요금제로 만들어요.</li><li>opinion 프로젝트에 연결하고 다시 배포해요.</li></ol>'}</section></div>`;return;
  }
  const ds=D.days.slice(0,days),pv=D.days.slice(days,days*2),cmp=(days===7||days===30)&&pv.length===days;
  const u=a=>a.reduce((s,d)=>s+d.u,0),fin=a=>sum(a,'run|ok')+sum(a,'run|part'),rate=a=>sum(a,'run')?fin(a)/sum(a,'run')*100:0;
  const df=(a,b)=>!cmp||!b?'':`<span>앞 기간보다</span> <span>${a>=b?'+':'−'}${Math.abs(Math.round((a-b)/b*100))}%</span>`;
  const K=(t,v,s='')=>`<div class="card"><span>${t}</span><b>${v}</b><em>${s}</em></div>`;
  const runs=sum(ds,'run'),sn=sum(ds,'secn'),er=group(ds,'err'),hard=Object.entries(er).reduce((a,[k,v])=>a+(SOFT.has(k)?0:v),0),ck=group(ds,'click'),pg=group(ds,'page'),sy=group(ds,'stay');
  const since=Date.parse(ds[ds.length-1].d.replace(/(....)(..)(..)/,'$1-$2-$3T00:00:00+09:00')),R=D.runs.filter(x=>x.t>=since),E=D.errs.filter(x=>x.t>=since);
  const vs=sum(ds,'visit'),sp=group(ds,'step'),steps=[['방문',vs],['로그인',sp.in||0],['분석 시작',sp.run||0],['분석 완료',sp.done||0]];
  const mx=Math.max(1,...Object.values(pg));
  let geo={};try{const nm=new Intl.DisplayNames([LANG()==='en'?'en':'ko'],{type:'region'});Object.entries(group(ds,'geo')).forEach(([k,v])=>geo[nm.of(k)]=v);}catch(e){geo=group(ds,'geo');}
  page.innerHTML=`<div class="ad">${head()}
  <div class="ad-kpi">${K('방문자',num(u(ds)),days>1?'날마다 센 수의 합':'')}${K('방문',num(sum(ds,'visit')),df(sum(ds,'visit'),sum(pv,'visit')))}${K('분석 횟수',num(runs),df(runs,sum(pv,'run')))}${K('분석 완료율',runs?Math.round(rate(ds))+'%':'–')}
  ${K('평균 분석 시간',sn?secs(sum(ds,'sec')/sn):'–')}${K('모은 댓글',num(sum(ds,'got')),df(sum(ds,'got'),sum(pv,'got')))}${K('확인이 필요한 오류',num(hard),`<span>전체 오류</span> <span>${num(sum(ds,'err'))}회</span>`)}${K('문의 버튼 클릭',num((ck.contact||0)+(ck.contact_error||0)),`<span>오류 화면에서</span> <span>${num(ck.contact_error)}회</span>`)}
  ${K('방문당 이용 시간',vs?secs(Object.values(sy).reduce((a,b)=>a+b,0)/vs):'–')}${K('방문당 분석',vs?(runs/vs).toFixed(1):'–')}${K('분석당 모은 댓글',fin(ds)?num(sum(ds,'got')/fin(ds)):'–')}${K('화면 여는 시간',sum(ds,'msn')?(sum(ds,'ms')/sum(ds,'msn')/1000).toFixed(1)+'초':'–')}</div>
  ${health(D.health)}
  <section class="card"><div class="ad-hd">${T3('tr',days===1?'시간대별 추이':'날짜별 추이')}<div class="ad-seg" role="group">${[['run','분석 횟수'],['visit','방문'],['err','오류']].map(([k,t])=>`<button type="button" class="cnt-btn${k===metric?' active':''}" data-m="${k}" aria-pressed="${k===metric}">${t}</button>`).join('')}</div></div>${plot(ds,metric)}</section>
  <section class="card">${T3('us','방문 한 번에 어디까지 갔는지')}${vs?`<div class="ad-bars">${steps.map(([t,v])=>`<div><span><b style="font-weight:500">${t}</b><em>${num(v)} · ${Math.round(v/vs*100)}%</em></span><i style="width:${Math.min(100,v/vs*100)}%"></i></div>`).join('')}</div>`:none()}</section>
  <div class="ad-2"><section class="card">${T3('pg','화면별 이용')}${Object.keys(pg).length?`<div class="ad-scroll"><table class="ad-tb"><thead><tr><th>화면</th><th style="width:38%"></th><th class="n">열어 본 횟수</th><th class="n">평균 머문 시간</th></tr></thead><tbody>${Object.entries(pg).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<tr><td>${PG[k]||h(k)}</td><td><div class="ad-bars"><i style="width:${v/mx*100}%"></i></div></td><td class="n">${num(v)}</td><td class="n">${sy[k]?secs(sy[k]/v):'–'}</td></tr>`).join('')}</tbody></table></div>`:none()}</section>
  <section class="card">${T3('ck','많이 누른 버튼')}${bars(ck,CK,{max:20})}</section></div>
  <div class="ad-3"><section class="card">${T3('us','로그인 방식별 분석')}${bars(group(ds,'rm'),MODE)}</section><section class="card">${T3('li','고른 댓글 수')}${bars(group(ds,'cnt'))}</section><section class="card">${T3('st','분석 결과')}${bars(group(ds,'run'),RS,{red:k=>k==='fail'})}</section>
  <section class="card">${T3('us','로그인 횟수')}${bars(group(ds,'login'),MODE)}</section><section class="card">${T3('li','분석 종류')}${bars(group(ds,'rp'),{video:'영상 분석',fandom:'팬덤'})}</section><section class="card">${T3('li','댓글 정렬')}${bars(group(ds,'order'),{top:'인기순',time:'최신순'})}</section>
  <section class="card">${T3('us','처음·다시 방문')}${bars(group(ds,'back'),BK)}</section><section class="card">${T3('pg','운영체제')}${bars(group(ds,'os'),OS)}</section><section class="card">${T3('ck2','분석이 많은 시간대')}${bars(Object.fromEntries(Object.entries(group(ds,'rh')).map(([k,v])=>[`${+k}시`,v])),null,{max:6,others:false})}</section>
  <section class="card">${T3('pg','기기')}${bars(group(ds,'dev'),DEV)}</section><section class="card">${T3('pg','브라우저')}${bars(group(ds,'br'),BR,{max:5})}</section><section class="card">${T3('pg','언어')}${bars(group(ds,'lang'),LG)}</section>
  <section class="card">${T3('us','유입 경로')}${bars(group(ds,'ref'),{direct:'직접 방문·알 수 없음'},{max:6})}</section><section class="card">${T3('us','국가')}${bars(geo,null,{max:6})}</section><section class="card">${T3('ck2','많이 쓰는 시간대')}${bars(Object.fromEntries(Object.entries(group(ds,'vh')).map(([k,v])=>[`${+k}시`,v])),null,{max:6,others:false})}</section></div>
  <section class="card">${T3('er','오류 종류')}${bars(er,ER,{max:12,red:k=>!SOFT.has(k)})}${Object.keys(er).length?'<div class="ad-leg" style="margin-left:0"><span><i class="r"></i>확인이 필요한 오류</span><span><i></i>사용자가 해결할 수 있거나 정상적인 제한</span></div>':''}</section>
  <section class="card">${T3('er','최근 오류')}${E.length?`<div class="ad-scroll"><table class="ad-tb"><thead><tr><th>시각</th><th>오류</th><th>로그인</th><th>기기</th><th>언어</th><th>위치</th></tr></thead><tbody>${E.slice(0,moreE).map(x=>`<tr><td>${when(x.t)}</td><td><i class="ad-dot ${SOFT.has(x.k)?'':'r'}"></i><span>${ER[x.k]||h(x.k)}</span></td><td>${MODE[x.m]||'–'}</td><td>${DEV[x.d]||'–'}</td><td>${LG[x.l]||'–'}</td><td>${h(x.at||'–')}</td></tr>`).join('')}</tbody></table></div>${E.length>moreE?'<button type="button" class="ad-more" data-e>더 보기</button>':''}`:none('이 기간에는 오류가 없어요.')}</section>
  <section class="card">${T3('li','최근 분석 내역')}${R.length?`<div class="ad-scroll"><table class="ad-tb"><thead><tr><th>시각</th><th>종류</th><th>결과</th><th>로그인</th><th>기기</th><th>언어</th><th>정렬</th><th class="n">고른 수</th><th class="n">모은 댓글</th><th class="n">걸린 시간</th></tr></thead><tbody>${R.slice(0,moreR).map(x=>`<tr><td>${when(x.t)}</td><td>${x.p==='fandom'?'팬덤':'영상 분석'}</td><td><i class="ad-dot ${x.r==='ok'?'g':x.r==='fail'?'r':''}"></i><span>${RS[x.r]}</span>${x.e?` · <span>${ER[x.e]||''}</span>`:''}</td><td>${MODE[x.m]||'–'}</td><td>${DEV[x.d]||'–'}</td><td>${LG[x.l]||'–'}</td><td>${x.p==='fandom'?'–':x.o==='time'?'최신순':'인기순'}</td><td class="n">${num(x.n)}</td><td class="n">${num(x.g)}</td><td class="n">${secs(x.s)}</td></tr>`).join('')}</tbody></table></div>${R.length>moreR?'<button type="button" class="ad-more" data-l>더 보기</button>':''}`:none()}</section></div>`;
  tips();
}
async function load(){
  if(busy)return;busy=true;const seg=$('.ad-seg');if(seg)seg.style.opacity='.5';else page.innerHTML=`<div class="ad">${head()}<section class="card"><p role="status">기록을 불러오는 중이에요.</p></section></div>`;
  const want=days;let msg='';
  try{const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({days})}),d=await r.json();if(!r.ok)msg=typeof d.error==='string'?d.error:'기록을 불러오지 못했어요';else D=d;}catch(e){msg='⚠️ 네트워크 오류가 발생했습니다.';}
  busy=false;
  if(msg){D=null;page.innerHTML=`<div class="ad">${head()}<section class="card"><p role="alert">${h(msg)}</p></section></div>`;return;}
  draw();if(want!==days)load();
}
page.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset;
  if(x.d){days=+x.d;moreR=moreE=15;page.querySelectorAll('[data-d]').forEach(q=>q.classList.toggle('active',q===b));load();}
  else if('r' in x)load();else if(x.m){metric=x.m;const y=scrollY;draw();scrollTo(0,y);}
  else if('e' in x){moreE+=30;const y=scrollY;draw();scrollTo(0,y);}else if('l' in x){moreR+=30;const y=scrollY;draw();scrollTo(0,y);}
});
/* 국가 이름은 브라우저가 언어별로 주므로, 언어를 바꾸면 다시 그린다 */
const sl=window.setLang;if(sl)window.setLang=function(...x){const r=sl.apply(this,x);if(D&&document.body.classList.contains('admin-on'))draw();return r;};
window.Admin={open(){scrollTo(0,0);load();}};
})();
