/* 이용 통계 — 어떤 화면과 버튼을 얼마나 쓰는지 "횟수"만 모아 /api/track으로 보낸다.
   영상 주소·제목·댓글·검색한 단어·키는 보내지 않는다. 버튼은 아래 목록에 있는 것만 센다. */
(()=>{
const q=[];let sent=0,seen=new Map(),page='dashboard',from=0,cur=null;
const ua=navigator.userAgent,w=innerWidth;
const dev=/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'tablet':/Mobi|Android|iPhone/i.test(ua)||w<=640?'mobile':'pc';
const br=(([[/KAKAOTALK/i,'kakao'],[/Instagram/i,'instagram'],[/NAVER\(/i,'naver'],[/Whale\//,'whale'],[/SamsungBrowser/,'samsung'],[/Edg/,'edge'],[/Firefox|FxiOS/,'firefox'],[/Chrome|CriOS/,'chrome'],[/Safari/,'safari']]).find(x=>x[0].test(ua))||[0,'other'])[1];
const os=(([[/iPhone|iPad/,'ios'],[/Android/,'android'],[/Windows/,'windows'],[/Macintosh/,navigator.maxTouchPoints>1?'ios':'mac'],[/Linux|CrOS/,'linux']]).find(x=>x[0].test(ua))||[0,'other'])[1];
/* 처음 온 기기인지: 이 기기에 마지막 방문 날짜만 적어 두고, 서버에는 구간만 보낸다 */
function back(){try{const K='opinion_seen',d=Math.floor((Date.now()+324e5)/864e5),o=+localStorage.getItem(K);localStorage.setItem(K,d);return !o?'new':d-o<1?'day':d-o<=7?'week':'later';}catch(e){return 'none';}}
/* 방문 한 번에 어디까지 갔는지: 단계마다 한 번만 센다 */
const steps=new Set(),step=s=>{if(!steps.has(s)){steps.add(s);put('step',s);}};
let ref='';try{const h=new URL(document.referrer).hostname.replace(/^www\./,'');if(h!==location.hostname.replace(/^www\./,''))ref=h;}catch(e){}
function flush(){
  if(!q.length||sent>60)return;sent++;
  const body=JSON.stringify({dev,br,ref,lang:window.LANG?LANG():'ko',ev:q.splice(0,40)});
  /* 창을 닫거나 다른 곳으로 갈 때도 전달되도록 sendBeacon을 먼저 쓴다 */
  try{if(navigator.sendBeacon&&navigator.sendBeacon('/api/track',new Blob([body],{type:'application/json'})))return;}catch(e){}
  try{fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});}catch(e){}
}
const put=(...e)=>{q.push(e);if(q.length>=30)flush();};
/* 화면별 머문 시간: 창을 보고 있는 동안만 센다 */
const inApp=()=>document.getElementById('mainApp')?.style.display==='block';
function stay(){if(from&&page){const s=Math.round((Date.now()-from)/1000);if(s>=2)put('stay',page,Math.min(s,1800));}from=0;}
function go(p){stay();page=p;if(p){put('page',p);from=document.hidden?0:Date.now();}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stay();flush();}else if(page&&inApp())from=Date.now();});
addEventListener('pagehide',()=>{if(cur)end('left');stay();flush();});
setInterval(flush,20000);

/* 오류 문구 → 종류. 문구 자체는 보내지 않는다 */
const KIND=[[/할당량을 모두 썼/,'yt_quota'],[/권한 오류/,'yt_perm'],[/댓글이 비활성화/,'yt_off'],[/영상을 찾을 수 없/,'yt_missing'],[/유튜브 연결이/,'yt_conn'],[/유튜브가 요청을/,'yt_bad'],[/AI 키/,'ai_key'],[/솔루션/,'ai_solution'],[/AI 요약/,'ai_summary'],[/^AI (API|분석)/,'ai_down'],[/만료/,'expired'],[/네트워크/,'network'],[/요청이 너무 많/,'busy'],[/게스트 서비스/,'guest_login'],[/멤버스 서비스/,'member_login'],[/멤버스 코드/,'member_code'],[/BYOK/,'byok_login'],[/올바른 YouTube/,'url_bad'],[/무료 횟수/,'guest_quota']];
const kind=m=>(KIND.find(x=>x[0].test(m))||[0,'other'])[1];
function err(m,at){const k=at?'js':kind(String(m||'')),id=k+(at||''),t=Date.now();if(t-(seen.get(id)||0)<30000)return;seen.set(id,t);put('err',k,at||'');}
addEventListener('error',e=>{if(!e.filename||!e.filename.startsWith(location.origin))return;err('',(new URL(e.filename).pathname.split('/').pop()||'index.html')+':'+(e.lineno||0));});

/* 분석 한 번: 시작 → 끝(ok 완료 · part 일부만 수집 · fail 실패 · left 도중에 나감) */
function begin(p,n,o){step('run');cur={p,n,o,t:Date.now()};}
function end(r,g,m){if(!cur)return;const c=cur;cur=null;if(r==='ok'||r==='part')step('done');put('run',{p:c.p,r,n:c.n,o:c.o,g:g||0,s:Math.round((Date.now()-c.t)/1000),...(m?{e:kind(m)}:{})});flush();}
window.Track={err,begin,end};

/* 버튼: onclick에 적힌 함수 이름으로 알아본다 */
const FN={runFromBar:'run',setCnt:'count',setOrder:'order',toggleHistoryPanel:'history',loadHistory:'history_open',clearHistory:'history_clear',openTermsModal:'terms',showApiGuide:'guide',openByok:'byok',tryGuestQuick:'guest',tryMembersUnlock:'members',logout:'logout',setLang:'lang',dlCSV:'csv',dlJSON:'json',printReport:'pdf',toggleWordComments:'word',wcFilter:'wc_filter',tsSentFilter:'ts_filter',addBlockWord:'block',filterCmt:'comment_filter',showMore:'more',setStreamFilter:'stream',toggleStreamPause:'stream'};
const SEL=[['.help-box a','contact_error'],['#contactBtn','contact'],['.sol-copy','reply_copy'],['.vinfo-card[href]','video'],['.fd-go','fandom_run'],['.fd-tabs .cnt-btn','fandom_tab'],['#wcStage','word'],['#subpage-timeseries canvas','ts_chart'],['#crowdStage button','crowd_zoom'],['#crowdStage','crowd']];
document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest)return;
  const s=SEL.find(x=>t.closest(x[0]));if(s)return put('click',s[1]);
  const b=t.closest('[onclick]'),f=b&&(b.getAttribute('onclick').match(/^\s*(\w+)\(/)||[])[1];if(f&&Object.hasOwn(FN,f))put('click',FN[f]);
},true);

/* 화면 이동과 로그인 */
const wrap=(n,f)=>{const o=window[n];if(typeof o==='function')window[n]=function(...a){try{f(...a);}catch(e){}return o.apply(this,a);};};
wrap('openSubPage',n=>{const p=n==='admin'?'':n;if(p!==page||!from)go(p);});
wrap('showDashboard',()=>{if(page!=='dashboard')go('dashboard');});
wrap('doUnlock',()=>{put('login');step('in');go('dashboard');setTimeout(flush,300);});
wrap('showGuestQuotaPopup',()=>err('무료 횟수'));
function start(){const n=performance.getEntriesByType('navigation')[0];put('visit',{os,back:back(),ms:n?Math.round(n.domContentLoadedEventEnd):0});if(inApp()){step('in');go('dashboard');}setTimeout(flush,1500);}
document.readyState==='complete'?start():addEventListener('load',start);
})();
