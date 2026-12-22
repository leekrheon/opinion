/* 로그인 배경 — imby.team(2026-my-narrative)의 은빛 필드를 그대로 가져와 모양만 Opinion으로 바꾼 것.
   같은 것: 은색 램프(rampA/B), 흐르는 왜곡(warp), 그레인, 등고선째 녹는 장면 전환, 손길·물결 반응
   새 장면: 0 떠오르는 말풍선(댓글) · 1 엇갈리는 두 여론의 물결(긍정·부정) · 2 일렁이는 군중 */
(function(){
const FS=`precision highp float;
uniform vec2 uR;uniform float uU,uT,uG,uI,uF;uniform float uA,uB;
uniform sampler2D uN;uniform vec3 uPt;uniform vec2 uVel;uniform vec4 uRip[3];
float pm(float x){x=(x*34.+1.)*x;return x-floor((x+.5)/289.)*289.;}
float hi(vec2 p){p=floor(p+.5);p-=floor((p+.5)/289.)*289.;float a=pm(p.y);a+=p.x;a-=floor((a+.5)/289.)*289.;return (pm(pm(a))+.5)/289.;}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hi(i),hi(i+vec2(1,0)),f.x),mix(hi(i+vec2(0,1)),hi(i+1.),f.x),f.y)*2.-1.;}
vec2 warp(vec2 p,float s,float a,float t){return p+a*vec2(vn(p/s+vec2(0,t)),vn(p/s+vec2(7.3,-t)+3.1));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float st(float a,float b,float x){return smoothstep(a,b,x);}
float g1(float x){return exp(-x*x);}
float blob(vec2 p,vec2 c,float a,vec2 s){vec2 q=rot(-a)*(p-c)/s;return exp(-dot(q,q));}
float rampA(float f){float l=.075;l=mix(l,.33,st(.04,.30,f));l=mix(l,.93,st(.26,.50,f));l=mix(l,.50,st(.50,.70,f));l=mix(l,.99,st(.76,1.04,f));return l;}
float rampB(float f){float l=.075;l=mix(l,.27,st(.03,.20,f));l=mix(l,.68,st(.18,.30,f));l=mix(l,.46,st(.31,.44,f));l=mix(l,.98,st(.44,.66,f));l=mix(l,.72,st(.74,1.06,f));return l;}
/* 말풍선 한 겹: 열마다 다른 속도로 떠오른다 */
float bub(vec2 P,vec2 c,float sd,float t,float sp){
  float k=floor(P.x/c.x);float y=P.y+t*sp*(.7+.6*hi(vec2(k,sd)))+hi(vec2(k,sd+3.))*c.y*3.;
  float j=floor(y/c.y);vec2 id=vec2(k,j+sd*17.);if(hi(id+40.)<.34)return 0.;
  vec2 q=vec2(P.x-(k+.5)*c.x,y-(j+.5)*c.y)-vec2((hi(id+5.)-.5)*c.x*.2,(hi(id+9.)-.5)*c.y*.2);
  q=rot(.07*sin(t*.5+k*2.+j))*q;
  float side=hi(id+21.)<.5?-1.:1.;vec2 b=vec2(c.x*mix(.24,.35,hi(id+2.)),c.y*mix(.20,.27,hi(id+7.)));
  float r=b.y*.8;vec2 a=abs(q)-b+r;float d=length(max(a,0.))+min(max(a.x,a.y),0.)-r;
  vec2 z=q-vec2(side*b.x*.62,b.y);float w=max(1.-z.y/(b.y*.62),0.);
  float tail=max(abs(z.x-side*z.y*.45)-b.y*.34*w,max(-z.y-b.y*.4,z.y-b.y*.62));d=min(d,tail);
  float g=(q.y+b.y)/(2.*b.y),s=q.x*side/b.x;
  float v=exp(-max(g,0.)*1.35)*(.86+.28*sin(s*2.1+t*.45+hi(id)*6.));
  float f=st(1.5,-3.5,d)*v*1.12+.20*exp(-max(d,0.)/15.)*st(.2,-.6,q.y/b.y);
  /* 입력 중 점 세 개 */
  for(int i=0;i<3;i++){float x=float(i)-1.;float o=length(q-vec2(x*b.y*.52,-b.y*.10*max(0.,sin(t*2.4-x*.9))))-b.y*.13;f=mix(f,.05,st(2.,-2.,o)*st(1.,-4.,d));}
  return f;}
float s0(vec2 P,float t){
  float a=bub(P+vec2(60.,0.),vec2(250.,190.),1.,t,17.),b=bub(P,vec2(370.,290.),2.,t,27.);
  return max(b,a*.55);}
/* 긍정·부정 두 물결이 엎치락뒤치락 */
float s1(vec2 P,float t,float Hp){
  float f=0.;for(int i=0;i<6;i++){float k=float(i),m=mod(k,2.)*2.-1.,n=floor(k*.5);
    float a=P.x/(190.-n*26.)+n*1.3+t*(.20+.05*n);
    float y=Hp*.5+m*(Hp*.15*sin(a)+Hp*.05*sin(a*.47+k+t*.1))+(n-1.)*Hp*.24;
    float dep=.5+.5*cos(a*.9+m+n),sl=m*Hp*.15/(190.-n*26.)*cos(a),e=(P.y-y)/sqrt(1.+sl*sl)/mix(20.,50.,dep);
    float b=exp(-e*e*(e>0.?.7:2.6))*mix(.42,1.05,dep);f=mix(max(f,b),b+f*.15,st(.35,.75,b)*dep);}
  return f;}
/* 군중: 점마다 한 사람, 여론이 물결처럼 번진다 */
float s2(vec2 P,float t){
  float c=46.;vec2 u=P/c;u.x+=.5*mod(floor(u.y),2.);vec2 k=floor(u),q=(u-k-.5)*c;
  float v=st(.22,.84,.5+.5*vn(k*.17+vec2(t*.13,-t*.09))+.10*sin(k.x*.35-k.y*.2+t*.7));
  float R=mix(2.5,19.,v),r=length(q);
  float ball=st(R+1.5,R-2.5,r)*(.24+.90*v*exp(-length(q-vec2(-.35,-.45)*R)/(R*1.05)));
  return ball+.10*v*exp(-max(r-R,0.)/9.);}
float field(float id,vec2 P,float t,float Hp){return id<.5?s0(P,t):id<1.5?s1(P,t,Hp):s2(P,t);}
void main(){
  vec2 fc=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y),P=vec2((fc.x-uR.x*.5)/uU,fc.y/uU);float Hp=uR.y/uU;
  vec2 o=vec2(h1(vec2(uG,1.7)),h1(vec2(uG,9.2)));float n=(texture2D(uN,P*2./256.+o).r-.5)*6.;
  vec2 pp=P-uPt.xy;float near=exp(-dot(pp,pp)/(120.*120.))*uPt.z;vec2 Q=P-uVel*near;
  float rp=0.;for(int i=0;i<3;i++){float a=uRip[i].z;if(uRip[i].w>0.){float L=length(P-uRip[i].xy),z=(L-a*330.)/(16.+a*52.);rp+=exp(-z*z)*uRip[i].w*exp(-a*2.6);}}
  Q=warp(Q,240.,15.,uT*.12);
  float b=uF,mv=b*(1.-b);
  Q+=mv*70.*vec2(vn(P/150.+vec2(uT*.2,3.)),vn(P/150.+vec2(7.,-uT*.2)));
  float add=rp*.24+n*.0022,l=0.,la=.075,lb=.075,fa=0.,fb=0.;
  if(b<.999){fa=field(uA,Q,uT,Hp)*(1.-b)*(1.+mv*1.5)*uI;fa+=add+near*.10*(fa*2.+.28);la=mod(uA,2.)<.5?rampA(fa):rampB(fa);}
  if(b>.001){fb=field(uB,Q,uT,Hp)*b*(1.+mv*1.5);fb+=add+near*.10*(fb*2.+.28);lb=mod(uB,2.)<.5?rampA(fb):rampB(fb);}
  l=b<=.001?la:b>=.999?lb:mix(la,lb,st(-.07,.07,fb-fa));
  l*=mix(.62,.95,st(.15,.75,length((P-vec2(0.,Hp*.5))/vec2(uR.x/uU*.5,Hp*.5))));
  vec3 c=vec3(l*.985,l*.992,l*1.004);
  c+=n*mix(1.55,4.2,st(.10,.62,l))/255.;gl_FragColor=vec4(c,1.);}`;

const lock=document.getElementById('lockScreen');if(!lock)return;
const cv=document.createElement('canvas');cv.id='lockBg';cv.setAttribute('aria-hidden','true');lock.prepend(cv);
const gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl){cv.remove();return;}
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let U={},ok=false;
function init(){
  const mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);return h;};
  const p=gl.createProgram(),f=mk(gl.FRAGMENT_SHADER,FS);
  gl.attachShader(p,mk(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(p,f);
  gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error('login-bg',gl.getShaderInfoLog(f),gl.getProgramInfoLog(p));cv.style.display='none';return;}
  gl.useProgram(p);U={};['uR','uU','uT','uG','uI','uF','uA','uB','uPt','uVel','uRip[0]'].forEach(k=>U[k]=gl.getUniformLocation(p,k));
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  /* 필름 그레인 (원본과 같은 σ 0.79 가우시안) */
  const S=256,w=new Float32Array(S*S).map(()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random()));
  const K=[-2,-1,0,1,2].map(i=>Math.exp(-i*i/(2*.79*.79)));
  const bl=(s,dx,dy)=>s.map((_,i)=>{const x=i%S,y=i/S|0;let v=0;for(let k=-2;k<3;k++)v+=K[k+2]*s[((y+dy*k+S)%S)*S+(x+dx*k+S)%S];return v;});
  const n=bl(bl(w,1,0),0,1);let sd=0;n.forEach(v=>sd+=v*v);sd=Math.sqrt(sd/n.length);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,S,S,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,Uint8Array.from(n,v=>Math.max(0,Math.min(255,127.5+v/sd*42.5))));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  ok=true;
}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;});
cv.addEventListener('webglcontextrestored',init);

let W=1,H=1,u=1,q=1;
function size(){W=lock.clientWidth||innerWidth;H=lock.clientHeight||innerHeight;u=Math.max(.62,Math.min(1.25,Math.min(W/900,H/860)));
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(2.2e6/(W*H)))*q;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv._d=cv.width/W;}
addEventListener('resize',()=>{if(shown()){size();if(RM)draw();}});
/* 손길: 스프링으로 따라온다 */
const sp=(k,c)=>({v:0,t:0,s:0,step(h){this.s+=((this.t-this.v)*k-this.s*c)*h;this.v+=this.s*h;}});
const on=sp(40,13),vx=sp(50,10),vy=sp(50,10),pt={x:0,y:0,t:0},rip=[[0,0,9,0],[0,0,9,0],[0,0,9,0]];let ri=0;
lock.addEventListener('pointermove',e=>{const x=(e.clientX-W/2)/u,y=e.clientY/u;if(on.t){const c=v=>Math.max(-60,Math.min(60,v));vx.t=c((x-pt.x)*3);vy.t=c((y-pt.y)*3);}pt.x=x;pt.y=y;pt.t=T;on.t=1;},{passive:true});
lock.addEventListener('pointerdown',e=>{rip[ri++%3]=[(e.clientX-W/2)/u,e.clientY/u,0,1];},{passive:true});

const N=3,HOLD=9,MORPH=3.2;let T=20,age=0,last=0,raf=0,acc=0,cnt=0;
const ease=x=>x*x*(3-2*x);
function draw(){
  if(!ok)return;const c=HOLD+MORPH,i=Math.floor(age/c),f=Math.max(0,(age%c-HOLD)/MORPH);
  gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(U.uR,cv.width,cv.height);gl.uniform1f(U.uU,u*cv._d);gl.uniform1f(U.uT,T);
  gl.uniform1f(U.uG,Math.floor(T*12)%997);gl.uniform1f(U.uI,RM||i?1:1-Math.pow(1-Math.min(1,age/1.9),3));
  gl.uniform1f(U.uA,i%N);gl.uniform1f(U.uB,(i+1)%N);gl.uniform1f(U.uF,ease(f));
  gl.uniform3f(U.uPt,pt.x,pt.y,on.v);gl.uniform2f(U.uVel,vx.v,vy.v);gl.uniform4fv(U['uRip[0]'],rip.flat());
  gl.drawArrays(gl.TRIANGLES,0,3);
}
function frame(ms){
  raf=requestAnimationFrame(frame);const gap=ms-last;if(gap<30)return; /* 초당 30장이면 충분 */
  const dt=Math.min(.05,gap/1000);last=ms;T+=dt;age+=dt;
  if(T-pt.t>.12){vx.t=vy.t=0;}if(T-pt.t>1.5)on.t=0;
  for(let i=0;i<4;i++)for(const s of[on,vx,vy])s.step(dt/4);
  for(const r of rip)if(r[3]>0){r[2]+=dt;if(r[2]>2.2)r[3]=0;}
  draw();
  if(gap<1000){acc+=gap;if(++cnt>=20){if(acc/cnt>60&&q>.45){q*=.75;size();}acc=cnt=0;}} /* 느린 기기는 해상도를 낮춘다 */
}
const shown=()=>lock.style.display!=='none'&&!document.documentElement.classList.contains('resume');
/* 로그인 화면이 보일 때만 돈다 */
function sync(){
  if(shown()){if(raf||document.hidden)return;if(!ok)init();if(!ok)return;size();last=performance.now();if(RM){draw();return;}raf=requestAnimationFrame(frame);}
  else if(raf){cancelAnimationFrame(raf);raf=0;}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else sync();});
new MutationObserver(sync).observe(lock,{attributes:true,attributeFilter:['style','class']});
new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
window.__loginBg={go(i){age=i*(HOLD+MORPH)+2;}};
sync();
})();
