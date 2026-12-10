/* Relational reasoning. Premises place items on a 2D map; decide whether a conclusion follows. */
(function(){
const root=document.getElementById('app'), G='rrt';
const S={p:BT.get(G,'p',2),space:BT.get(G,'space',true),linear:BT.get(G,'linear',true),emoji:BT.get(G,'emoji',false),q:BT.get(G,'q',20),hide:BT.get(G,'hide',false)};
const DIRS={'0,-1':'north','1,-1':'north-east','1,0':'east','1,1':'south-east','0,1':'south','-1,1':'south-west','-1,0':'west','-1,-1':'north-west'};
const EMO=['🐸','🍋','🚀','🎈','🌵','🦊','🍩','⚓','🪐','🐙','🍄','🎲','🔔','🦉','🌶️','🧊'];
const SY=['b','d','f','g','k','l','m','n','p','r','s','t','v','z'],VO=['a','e','i','o','u'];
const word=()=>{let w='';for(let i=0;i<2;i++)w+=BT.pick(SY)+BT.pick(VO);if(Math.random()<.5)w+=BT.pick(SY);return w.toUpperCase()};
root.innerHTML=`<div class="tr-app" data-app>
 <div class="tr-top"><span class="chip hot">Premises <b data-p>${S.p}</b></span><span class="chip">Question <b data-i>0</b> / <b>${S.q}</b></span><span class="chip">Correct <b data-ok>0</b></span><span class="chip">Time <b data-t>–</b></span><span class="grow"></span><button class="tr-iconbtn" data-fs type="button">Full screen</button></div>
 <div class="tr-bar"><i data-prog></i></div>
 <div class="tr-stage" data-stage><div data-q style="width:min(640px,100%)"></div><div class="tr-overlay" data-ov></div></div>
 <div class="tr-keys"><button class="tr-key" data-a="1" type="button">Yes, it follows<small>Y or ←</small></button><button class="tr-key" data-a="0" type="button">No<small>N or →</small></button></div>
 <details class="tr-set"><summary>Settings</summary><div class="grid">
  <label class="inline"><input type="checkbox" data-set="space" ${S.space?'checked':''}> Space 2D (compass directions)</label>
  <label class="inline"><input type="checkbox" data-set="linear" ${S.linear?'checked':''}> Linear (left/right, more/less)</label>
  <label class="inline"><input type="checkbox" data-set="emoji" ${S.emoji?'checked':''}> Use emoji instead of nonsense words</label>
  <label class="inline"><input type="checkbox" data-set="hide" ${S.hide?'checked':''}> Hide premises when the question appears</label>
  <label>Questions per session<input type="number" min="5" max="60" data-set="q" value="${S.q}"></label>
  <label>Starting premises<input type="number" min="2" max="9" data-set="p" value="${S.p}"></label>
  <p class="tr-note">Three right in a row adds a premise; two wrong in a row removes one.</p>
 </div></details></div>`;
const $=s=>root.querySelector(s), ov=$('[data-ov]'), Q=$('[data-q]');
$('[data-fs]').onclick=()=>BT.fullscreen($('[data-app]'));
root.querySelectorAll('[data-set]').forEach(c=>c.onchange=()=>{const k=c.dataset.set,v=c.type==='checkbox'?c.checked:+c.value;S[k]=v;BT.put(G,k,v);if(!S.space&&!S.linear){S.space=true;root.querySelector('[data-set=space]').checked=true;BT.put(G,'space',true)}$('[data-p]').textContent=S.p});
let cur=null,n=0,ok=0,streak=0,wrong=0,timer=null,deadline=0,startT=0,running=false;
function make(){
  const mode=S.space&&S.linear?BT.pick(['space','linear']):S.space?'space':'linear', k=S.p+1;
  for(let tries=0;tries<200;tries++){
    const names=[];while(names.length<k){const w=S.emoji?BT.pick(EMO):word();if(!names.includes(w))names.push(w)}
    const pos=[[0,0]],edges=[];
    for(let i=1;i<k;i++){const a=BT.rand(i);let d;if(mode==='space'){do{d=[BT.rand(3)-1,BT.rand(3)-1]}while(!d[0]&&!d[1])}else d=[BT.pick([-1,1]),0];pos.push([pos[a][0]+d[0],pos[a][1]+d[1]]);edges.push([i,a,d])}
    // pick a pair that are not directly linked, with a clear relation
    const direct=new Set(edges.map(e=>e[0]+','+e[1]).concat(edges.map(e=>e[1]+','+e[0])));
    const pairs=[];for(let x=0;x<k;x++)for(let y=0;y<k;y++)if(x!==y&&!direct.has(x+','+y)){const dx=Math.sign(pos[x][0]-pos[y][0]),dy=Math.sign(pos[x][1]-pos[y][1]);if(dx||dy)pairs.push([x,y,dx,dy])}
    if(!pairs.length&&k>2)continue;
    let [x,y,dx,dy]=pairs.length?BT.pick(pairs):[edges[0][0],edges[0][1],edges[0][2][0],edges[0][2][1]];
    const truth=Math.random()<.5;let cdx=dx,cdy=dy;
    if(!truth){if(mode==='linear'){cdx=-dx}else{const opts=Object.keys(DIRS).map(s=>s.split(',').map(Number)).filter(o=>o[0]!==dx||o[1]!==dy);[cdx,cdy]=BT.pick(opts)}}
    const rel=(dx,dy,a,b)=>{if(mode==='space')return `<b>${a}</b> is ${DIRS[dx+','+dy]} of <b>${b}</b>`;
      const v=BT.rand(2);return v?`<b>${a}</b> is ${dx>0?'right':'left'} of <b>${b}</b>`:`<b>${a}</b> is ${dx>0?'more':'less'} than <b>${b}</b>`};
    const prem=BT.shuffle(edges.map(([i,a,d])=>Math.random()<.5?rel(d[0],d[1],names[i],names[a]):rel(-d[0],-d[1],names[a],names[i])));
    return {mode,names,pos,prem,q:rel(cdx,cdy,names[x],names[y]),truth};
  }
}
function render(){
  Q.innerHTML=`<p class="tr-note" style="margin:0 0 8px;text-transform:uppercase;letter-spacing:.14em;font-size:.72rem">Premises</p>
   <div data-prem style="display:grid;gap:8px;font-size:clamp(1.05rem,2.4vw,1.3rem)">${cur.prem.map(p=>`<div style="padding:10px 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2)">${p}</div>`).join('')}</div>
   <p class="tr-note" style="margin:18px 0 8px;text-transform:uppercase;letter-spacing:.14em;font-size:.72rem">Does this follow?</p>
   <div style="padding:14px 16px;border:1px solid var(--accent);border-radius:12px;background:var(--accent-soft);font-size:clamp(1.15rem,2.8vw,1.5rem)">${cur.q.replace(/<b>/g,'<b style="color:var(--accent)">')}</div>`;
  if(S.hide){setTimeout(()=>{const p=Q.querySelector('[data-prem]');if(p&&running)p.style.filter='blur(9px)'},(4+S.p*3)*1000)}
}
function grid(){
  const xs=cur.pos.map(p=>p[0]),ys=cur.pos.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0+1,h=Math.max(...ys)-y0+1,cell={};
  cur.pos.forEach((p,i)=>{const k=(p[0]-x0)+','+(p[1]-y0);(cell[k]=cell[k]||[]).push(cur.names[i])});
  let html=`<div style="display:grid;grid-template-columns:repeat(${w},minmax(0,64px));gap:4px;justify-content:center;margin:12px auto">`;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=cell[x+','+y];html+=`<div style="min-height:44px;border-radius:8px;border:1px solid var(--line);background:${c?'var(--surface-2)':'transparent'};display:grid;place-items:center;font:600 .78rem var(--mono);padding:4px;text-align:center;line-height:1.2">${c?c.join('<br>'):''}</div>`}
  return html+`</div><p class="tr-note">${cur.mode==='space'?'North is up.':'Left/less is left, right/more is right.'}</p>`;
}
function next(){
  if(n>=S.q)return end();
  n++;$('[data-i]').textContent=n;$('[data-prog]').style.width=((n-1)/S.q*100)+'%';cur=make();render();running=true;startT=performance.now();
  const lim=10+8*S.p;deadline=performance.now()+lim*1000;clearInterval(timer);timer=setInterval(()=>{const s=(deadline-performance.now())/1000;$('[data-t]').textContent=Math.max(0,Math.ceil(s))+'s';if(s<=0)answer(null)},250);
}
function answer(a){
  if(!running)return;running=false;clearInterval(timer);const right=a!==null&&(a===1)===cur.truth;
  if(right){ok++;streak++;wrong=0;BT.good();if(streak>=3){S.p=Math.min(9,S.p+1);streak=0}}else{wrong++;streak=0;BT.bad();if(wrong>=2){S.p=Math.max(2,S.p-1);wrong=0}}
  BT.put(G,'p',S.p);$('[data-ok]').textContent=ok;$('[data-p]').textContent=S.p;
  ov.hidden=false;ov.innerHTML=`<div class="box"><h3 style="color:${right?'var(--ok)':'var(--warn)'}">${a===null?'Out of time':right?'Correct':'Not quite'}</h3><p>The answer was <b>${cur.truth?'yes':'no'}</b>. Here's the map your head should hold:</p>${grid()}<div class="btns" style="margin-top:12px"><button class="tr-go" data-n type="button">Next</button></div><p class="tr-note" style="margin-top:8px">Space or Enter for the next one.</p></div>`;
  ov.querySelector('[data-n]').onclick=()=>{ov.hidden=true;next()};
}
function end(){
  const secs=Math.round((performance.now()-sessionT)/1000);BT.log(G,{level:S.p,score:Math.round(ok/n*100),secs});
  ov.hidden=false;ov.innerHTML=`<div class="box"><h3>Session done</h3><p>${ok} of ${n} correct. Next time you start at ${S.p} premises.</p><div class="btns"><button class="tr-go" data-again type="button">Another session</button><a class="tr-go ghost" href="/train">See your progress</a></div></div>`;
  ov.querySelector('[data-again]').onclick=start;
}
let sessionT=0;
function start(){n=0;ok=0;streak=0;wrong=0;sessionT=performance.now();$('[data-ok]').textContent=0;ov.hidden=true;BT.ac();next()}
root.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>answer(+b.dataset.a));
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;const k=e.key.toLowerCase();
  if(running){if(k==='y'||k==='arrowleft'){e.preventDefault();answer(1)}if(k==='n'||k==='arrowright'){e.preventDefault();answer(0)}}
  else if(!ov.hidden&&(k===' '||k==='enter')){e.preventDefault();const b=ov.querySelector('button');b&&b.click()}});
ov.innerHTML=`<div class="box"><h3>Relational reasoning</h3><p>Read the premises, build a map of where everything sits, then decide if the conclusion must be true.</p><div class="btns"><button class="tr-go" data-go type="button">Start session</button></div><p class="tr-note" style="margin-top:12px">${S.q} questions. Research-based settings are on by default.</p></div>`;
ov.querySelector('[data-go]').onclick=start;
})();
