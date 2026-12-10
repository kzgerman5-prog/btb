/* 3D multiple object tracking. 8 balls in a box, 4 are targets; track them with attention while staring at the centre. */
(function(){
const root=document.getElementById('app'), G='mot';
const S={speed:BT.get(G,'speed',.55),trials:BT.get(G,'trials',20),secs:BT.get(G,'secs',8),balls:8,targets:4};
root.innerHTML=`<div class="tr-app" data-app>
 <div class="tr-top"><span class="chip hot">Speed <b data-speed>${S.speed.toFixed(2)}</b></span><span class="chip">Trial <b data-trial>0</b> / <b>${S.trials}</b></span><span class="chip">Correct <b data-ok>0</b></span><span class="chip">Best <b data-best>${BT.get(G,'best',0).toFixed(2)}</b></span><span class="grow"></span><button class="tr-iconbtn" data-fs type="button">Full screen</button></div>
 <div class="tr-bar"><i data-prog></i></div>
 <div class="tr-stage" data-stage style="padding:0"><canvas data-cv style="width:100%;height:min(68vh,620px);display:block;touch-action:none"></canvas><div class="tr-overlay" data-ov></div></div>
 <details class="tr-set"><summary>Settings</summary><div class="grid">
  <label>Trials per session<input type="number" min="5" max="60" data-set="trials" value="${S.trials}"></label>
  <label>Tracking time (seconds)<input type="number" min="4" max="15" data-set="secs" value="${S.secs}"></label>
  <label>Starting speed<input type="number" min=".1" max="4" step=".05" data-set="speed" value="${S.speed.toFixed(2)}"></label>
  <p class="tr-note">Speed goes up 5% after a fully correct trial and down 5% after a miss, so it settles at the fastest speed you can track.</p>
 </div></details></div>`;
const $=s=>root.querySelector(s), cv=$('[data-cv]'), cx=cv.getContext('2d'), ov=$('[data-ov]'), app=$('[data-app]');
$('[data-fs]').onclick=()=>{BT.fullscreen(app);setTimeout(size,200)};
root.querySelectorAll('[data-set]').forEach(c=>c.onchange=()=>{S[c.dataset.set]=+c.value;BT.put(G,c.dataset.set,+c.value);$('[data-speed]').textContent=S.speed.toFixed(2)});
let W=0,H=0,dpr=1,F=1;const R=.13,BOX=1;
function size(){dpr=Math.min(devicePixelRatio||1,2);const r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;F=Math.min(W,H)*.62}
addEventListener('resize',size);
const proj=p=>{const z=p[2]+3.2,s=F*2.2/z;return [W/2+p[0]*s,H/2+p[1]*s,s]};
let balls=[],phase='idle',t0=0,trial=0,ok=0,pick=[],last=0,speeds=[];
const isDark=()=>getComputedStyle(document.documentElement).colorScheme!=='light';
function newBalls(){balls=[];let tries=0;while(balls.length<S.balls&&tries++<5000){const p=[(Math.random()*2-1)*(BOX-R),(Math.random()*2-1)*(BOX-R),(Math.random()*2-1)*(BOX-R)];
  if(balls.every(b=>Math.hypot(b.p[0]-p[0],b.p[1]-p[1],b.p[2]-p[2])>2.4*R)){const v=[Math.random()-.5,Math.random()-.5,Math.random()-.5],l=Math.hypot(...v);balls.push({p,v:v.map(x=>x/l),t:false})}}
  BT.shuffle([...balls.keys()]).slice(0,S.targets).forEach(k=>balls[k].t=true)}
function move(dt){const sp=S.speed;
  balls.forEach(b=>{if(Math.random()<dt*.8){const j=[Math.random()-.5,Math.random()-.5,Math.random()-.5].map(x=>x*.6);b.v=b.v.map((x,k)=>x+j[k]);const l=Math.hypot(...b.v);b.v=b.v.map(x=>x/l)}
    for(let k=0;k<3;k++){b.p[k]+=b.v[k]*sp*dt;if(b.p[k]>BOX-R){b.p[k]=BOX-R;b.v[k]=-Math.abs(b.v[k])}if(b.p[k]<-BOX+R){b.p[k]=-BOX+R;b.v[k]=Math.abs(b.v[k])}}});
  for(let a=0;a<balls.length;a++)for(let c=a+1;c<balls.length;c++){const A=balls[a],B=balls[c],d=[0,1,2].map(k=>B.p[k]-A.p[k]),dist=Math.hypot(...d);
    if(dist<2*R&&dist>0){const n=d.map(x=>x/dist),va=A.v[0]*n[0]+A.v[1]*n[1]+A.v[2]*n[2],vb=B.v[0]*n[0]+B.v[1]*n[1]+B.v[2]*n[2];
      if(va-vb>0){for(let k=0;k<3;k++){A.v[k]+=(vb-va)*n[k];B.v[k]+=(va-vb)*n[k]}}const push=(2*R-dist)/2;for(let k=0;k<3;k++){A.p[k]-=n[k]*push;B.p[k]+=n[k]*push}}}}
function draw(){
  cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);const dark=isDark();
  // box edges
  const C=[-1,1],V=[];C.forEach(x=>C.forEach(y=>C.forEach(z=>V.push([x,y,z]))));
  cx.strokeStyle=dark?'rgba(244,238,227,.12)':'rgba(20,17,13,.14)';cx.lineWidth=1;
  V.forEach((a,i)=>V.forEach((b,j)=>{if(j>i&&[0,1,2].filter(k=>a[k]!==b[k]).length===1){const p=proj(a),q=proj(b);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke()}}));
  // floor grid
  cx.strokeStyle=dark?'rgba(244,238,227,.05)':'rgba(20,17,13,.06)';for(let g=-1;g<=1;g+=.25){let p=proj([g,1,-1]),q=proj([g,1,1]);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke();p=proj([-1,1,g]);q=proj([1,1,g]);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke()}
  const order=balls.map((b,k)=>k).sort((a,b)=>balls[b].p[2]-balls[a].p[2]);
  order.forEach(k=>{const b=balls[k],[x,y,s]=proj(b.p),r=R*s;
    let col=dark?['#e9e2d4','#8a8274']:['#ffffff','#9b917f'];
    const cue=phase==='cue'&&b.t, sel=pick.includes(k);
    if(cue)col=['#ffd27a','#d98a00'];
    if(phase==='result'){if(b.t&&sel)col=['#b8e6a6','#4f9a3c'];else if(b.t)col=['#ffd27a','#d98a00'];else if(sel)col=['#ff9b85','#c43d1c']}
    else if(phase==='respond'&&sel)col=['#9ec3ff','#3e63dd'];
    const g=cx.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);
    cx.fillStyle=dark?'rgba(0,0,0,.35)':'rgba(0,0,0,.12)';const sh=proj([b.p[0],1,b.p[2]]);cx.beginPath();cx.ellipse(sh[0],sh[1],r*.9,r*.28,0,0,6.283);cx.fill();
    cx.fillStyle=g;cx.beginPath();cx.arc(x,y,r,0,6.283);cx.fill();
    if(phase==='respond'||phase==='result'){cx.fillStyle='rgba(20,17,13,.8)';cx.font=`700 ${Math.max(11,r*.8)}px Inter, system-ui, sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(String(k+1),x,y+1)}});
  // fixation
  cx.fillStyle=dark?'#f2a40c':'#a86200';cx.beginPath();cx.arc(W/2,H/2,4,0,6.283);cx.fill();cx.strokeStyle=cx.fillStyle;cx.lineWidth=1.5;cx.beginPath();cx.arc(W/2,H/2,10,0,6.283);cx.stroke();
}
function loop(ts){const dt=last?Math.min(.05,(ts-last)/1000):0;last=ts;const el=(performance.now()-t0)/1000;
  if(phase==='show'&&el>1){phase='cue';t0=performance.now()}
  else if(phase==='cue'&&el>2.2){phase='move';t0=performance.now()}
  else if(phase==='move'){move(dt);if(el>S.secs){phase='respond';pick=[]}}
  if(phase==='cue'){move(dt*.15)}
  $('[data-prog]').style.width=((trial-1+(phase==='move'?Math.min(1,el/S.secs):phase==='respond'||phase==='result'?1:0))/S.trials*100)+'%';
  draw();if(phase!=='idle')requestAnimationFrame(loop)}
function startTrial(){trial++;$('[data-trial]').textContent=trial;newBalls();phase='show';t0=performance.now();ov.hidden=true;last=0;BT.awake(true);requestAnimationFrame(loop)}
function choose(k){if(phase!=='respond')return;const i=pick.indexOf(k);if(i>=0)pick.splice(i,1);else if(pick.length<S.targets)pick.push(k);BT.tone(660,.04,'sine',.06);if(pick.length===S.targets)finish()}
function finish(){phase='result';const hit=pick.filter(k=>balls[k].t).length,all=hit===S.targets;speeds.push(S.speed);
  if(all){ok++;BT.good();S.speed*=1.05}else{BT.bad();S.speed*=.95}S.speed=Math.max(.1,Math.min(5,S.speed));BT.put(G,'speed',S.speed);
  $('[data-ok]').textContent=ok;$('[data-speed]').textContent=S.speed.toFixed(2);
  setTimeout(()=>{if(trial>=S.trials)endSession();else startTrial()},1300)}
function endSession(){phase='idle';BT.awake(false);const last6=speeds.slice(-6),thr=last6.reduce((a,b)=>a+b,0)/last6.length;const best=Math.max(BT.get(G,'best',0),thr);BT.put(G,'best',best);$('[data-best]').textContent=best.toFixed(2);
  BT.log(G,{level:+thr.toFixed(2),score:Math.round(ok/trial*100),secs:Math.round(trial*(S.secs+4.5))});
  ov.hidden=false;ov.innerHTML=`<div class="box"><h3>Session done</h3><p>${ok} of ${trial} trials fully correct. Your speed settled around <b>${thr.toFixed(2)}</b>${thr>=best-1e-6?' (a new best)':''}.</p><div class="btns"><button class="tr-go" data-again type="button">Another session</button><a class="tr-go ghost" href="/train">See your progress</a></div></div>`;
  ov.querySelector('[data-again]').onclick=()=>{trial=0;ok=0;speeds=[];$('[data-ok]').textContent=0;startTrial()}}
cv.addEventListener('pointerdown',e=>{if(phase!=='respond')return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=-1,bd=1e9;
  balls.forEach((b,k)=>{const [px,py,s]=proj(b.p),d=Math.hypot(px-x,py-y);if(d<R*s*1.3&&d<bd){bd=d;best=k}});if(best>=0)choose(best)});
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;const n=+e.key;if(n>=1&&n<=S.balls){e.preventDefault();choose(n-1)}
  if(phase==='idle'&&!ov.hidden&&(e.key===' '||e.key==='Enter')){e.preventDefault();const b=ov.querySelector('button');b&&b.click()}});
size();newBalls();draw();
ov.innerHTML=`<div class="box"><h3>3D object tracking</h3><p>Four balls light up. Keep your eyes on the centre dot and track those four with your attention while all eight move. Then click them, or press their numbers.</p><div class="btns"><button class="tr-go" data-go type="button">Start session</button></div><p class="tr-note" style="margin-top:12px">${S.trials} trials, about ${Math.round(S.trials*(S.secs+4.5)/60)} minutes.</p></div>`;
ov.querySelector('[data-go]').onclick=()=>{BT.ac();trial=0;ok=0;speeds=[];startTrial()};
})();
