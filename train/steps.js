/* Equal steps (relational integration): is there a row, column or diagonal where one feature
   changes in equal steps from one item to the next? */
(function(){
const root=document.getElementById('app'), G='steps';
const S={lvl:BT.get(G,'lvl',1),q:BT.get(G,'q',20)};
const FEAT=['size','shade','turn'], NAME={size:'size',shade:'shade',turn:'rotation'};
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const LNAME=['top row','middle row','bottom row','left column','middle column','right column','diagonal from top-left','diagonal from top-right'];
root.innerHTML=`<div class="tr-app" data-app>
 <div class="tr-top"><span class="chip hot">Level <b data-l>${S.lvl}</b></span><span class="chip">Question <b data-i>0</b> / <b>${S.q}</b></span><span class="chip">Correct <b data-ok>0</b></span><span class="chip">Time <b data-t>–</b></span><span class="grow"></span><button class="tr-iconbtn" data-fs type="button">Full screen</button></div>
 <div class="tr-bar"><i data-prog></i></div>
 <div class="tr-stage" data-stage><div style="display:grid;gap:14px;justify-items:center;width:100%">
   <p class="tr-note" data-ask style="margin:0;text-align:center;max-width:52ch">Is there a row, column or diagonal where one feature changes in <b>equal steps</b>?</p>
   <div data-m style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(6px,1.4vw,12px);width:min(78vw,400px,52vh);aspect-ratio:1"></div></div>
   <div class="tr-overlay" data-ov></div></div>
 <div class="tr-keys"><button class="tr-key" data-a="1" type="button">Yes, there is<small>Y or ←</small></button><button class="tr-key" data-a="0" type="button">No<small>N or →</small></button></div>
 <details class="tr-set"><summary>Settings</summary><div class="grid">
  <label>Questions per session<input type="number" min="5" max="60" data-set="q" value="${S.q}"></label>
  <label>Starting level (1–6)<input type="number" min="1" max="6" data-set="lvl" value="${S.lvl}"></label>
  <p class="tr-note">Level 1: only size changes. Level 2 adds shade, level 3 adds rotation. Higher levels add near-misses (steps that are almost equal) and less time. Three right in a row levels up; two wrong levels down.</p></div></details></div>`;
const $=s=>root.querySelector(s), ov=$('[data-ov]'), M=$('[data-m]');
$('[data-fs]').onclick=()=>BT.fullscreen($('[data-app]'));
root.querySelectorAll('[data-set]').forEach(c=>c.onchange=()=>{S[c.dataset.set]=+c.value;BT.put(G,c.dataset.set,+c.value);$('[data-l]').textContent=S.lvl});
const eq=(a,b,c)=>b-a===c-b&&b!==a;
function make(){
  const nf=Math.min(3,S.lvl), feats=FEAT.slice(0,nf), decoys=S.lvl>=4, yes=Math.random()<.5;
  for(let tries=0;tries<4000;tries++){
    const it=Array.from({length:9},()=>({size:2,shade:2,turn:0}));
    feats.forEach(f=>it.forEach(o=>o[f]=BT.rand(5)));
    let line=-1,feat=null;
    if(yes){line=BT.rand(8);feat=BT.pick(feats);const d=BT.pick([-2,-1,1,2]),st=d>0?BT.rand(5-2*d):(-2*d)+BT.rand(5+2*d);LINES[line].forEach((k,j)=>it[k][feat]=st+j*d)}
    // count equal-step lines
    const hits=[];LINES.forEach((L,li)=>feats.forEach(f=>{if(eq(it[L[0]][f],it[L[1]][f],it[L[2]][f]))hits.push([li,f])}));
    if(yes&&!(hits.length===1&&hits[0][0]===line&&hits[0][1]===feat))continue;
    if(!yes&&hits.length)continue;
    if(decoys){ // need at least one near-miss line (steps of 1 and 2)
      const near=LINES.some(L=>feats.some(f=>{const a=it[L[0]][f],b=it[L[1]][f],c=it[L[2]][f];return Math.sign(b-a)===Math.sign(c-b)&&b!==a&&c!==b&&Math.abs((b-a)-(c-b))===1}));if(!near)continue}
    return {it,yes,line,feat,feats};
  }
  return make();
}
const SH=['#3a3631','#6b6358','#9b9284','#cfc5b3','#f3ecdf'];
function cellSVG(o,feats){const r=14+o.size*7.5,sh=feats.includes('shade')?SH[o.shade]:'var(--fill)',rot=feats.includes('turn')?o.turn*30:0;
  return `<svg viewBox="0 0 100 100" width="100%" height="100%"><g transform="rotate(${rot} 50 50)"><path d="M50 ${50-r} L${50+r*.87} ${50+r*.5} L${50-r*.87} ${50+r*.5}Z" fill="${sh}" stroke="var(--ink)" stroke-opacity=".35" stroke-width="2"/><circle cx="50" cy="${50-r*.55}" r="${Math.max(2.5,r*.12)}" fill="var(--surface)"/></g></svg>`}
let cur=null,n=0,ok=0,streak=0,wrong=0,timer=null,deadline=0,running=false,sessionT=0;
function render(hl){M.innerHTML=cur.it.map((o,k)=>`<div style="border-radius:12px;border:1px solid ${hl&&hl.includes(k)?'var(--accent)':'var(--line)'};background:${hl&&hl.includes(k)?'var(--accent-soft)':'var(--surface-2)'};display:grid;place-items:center;padding:8%">${cellSVG(o,cur.feats)}</div>`).join('')}
function next(){if(n>=S.q)return end();n++;$('[data-i]').textContent=n;$('[data-prog]').style.width=((n-1)/S.q*100)+'%';cur=make();render();running=true;
  const lim=Math.max(6,24-S.lvl*2.5);deadline=performance.now()+lim*1000;clearInterval(timer);timer=setInterval(()=>{const s=(deadline-performance.now())/1000;$('[data-t]').textContent=Math.max(0,Math.ceil(s))+'s';if(s<=0)answer(null)},200)}
function answer(a){if(!running)return;running=false;clearInterval(timer);const right=a!==null&&(a===1)===cur.yes;
  if(right){ok++;streak++;wrong=0;BT.good();if(streak>=3){S.lvl=Math.min(6,S.lvl+1);streak=0}}else{wrong++;streak=0;BT.bad();if(wrong>=2){S.lvl=Math.max(1,S.lvl-1);wrong=0}}
  BT.put(G,'lvl',S.lvl);$('[data-ok]').textContent=ok;$('[data-l]').textContent=S.lvl;
  if(cur.yes)render(LINES[cur.line]);
  const why=cur.yes?`Yes: ${NAME[cur.feat]} changes in equal steps along the ${LNAME[cur.line]} (highlighted).`:'No: no line changes in equal steps.';
  ov.hidden=false;ov.style.background='transparent';ov.style.alignItems='end';ov.innerHTML=`<div class="box" style="background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 18px;box-shadow:var(--shadow)"><p style="margin:0 0 10px"><b style="color:${right?'var(--ok)':'var(--warn)'}">${a===null?'Out of time.':right?'Correct.':'Not quite.'}</b> ${why}</p><div class="btns"><button class="tr-go" data-n type="button">Next</button></div></div>`;
  ov.querySelector('[data-n]').onclick=()=>{ov.hidden=true;next()}}
function end(){ov.style.background='';ov.style.alignItems='';BT.log(G,{level:S.lvl,score:Math.round(ok/n*100),secs:Math.round((performance.now()-sessionT)/1000)});
  ov.hidden=false;ov.innerHTML=`<div class="box"><h3>Session done</h3><p>${ok} of ${n} correct. Next time you start at level ${S.lvl}.</p><div class="btns"><button class="tr-go" data-again type="button">Another session</button><a class="tr-go ghost" href="/train">See your progress</a></div></div>`;
  ov.querySelector('[data-again]').onclick=start}
function start(){n=ok=streak=wrong=0;sessionT=performance.now();$('[data-ok]').textContent=0;ov.hidden=true;ov.style.background='';ov.style.alignItems='';BT.ac();next()}
root.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>answer(+b.dataset.a));
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;const k=e.key.toLowerCase();
  if(running){if(k==='y'||k==='arrowleft'){e.preventDefault();answer(1)}if(k==='n'||k==='arrowright'){e.preventDefault();answer(0)}}
  else if(!ov.hidden&&(k===' '||k==='enter')){e.preventDefault();const b=ov.querySelector('button');b&&b.click()}});
cur={it:Array.from({length:9},(_,k)=>({size:k%5,shade:2,turn:0})),feats:['size']};render();
ov.innerHTML=`<div class="box"><h3>Equal steps</h3><p>Nine shapes. Look for a row, column or diagonal where one feature (size, shade or rotation) changes by the same amount from one shape to the next, like small, medium, large.</p><div class="btns"><button class="tr-go" data-go type="button">Start session</button></div><p class="tr-note" style="margin-top:12px">${S.q} questions. Starts with size only.</p></div>`;
ov.querySelector('[data-go]').onclick=start;
})();
