/* Stop signal: press for the arrow's direction as fast as you can, but stop completely when it turns red. */
(function(){
const root=document.getElementById('app'), G='stop';
const S={trials:BT.get(G,'trials',64),ssd:BT.get(G,'ssd',250)};
root.innerHTML=`<div class="tr-app" data-app>
 <div class="tr-top"><span class="chip hot">Stop delay <b data-ssd>${S.ssd}</b> ms</span><span class="chip">Trial <b data-i>0</b> / <b>${S.trials}</b></span><span class="chip">Avg speed <b data-rt>–</b></span><span class="chip">Stopped <b data-st>–</b></span><span class="grow"></span><button class="tr-iconbtn" data-fs type="button">Full screen</button></div>
 <div class="tr-bar"><i data-prog></i></div>
 <div class="tr-stage" data-stage><div data-stim style="width:min(48vw,240px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;border:3px solid var(--line);transition:border-color .05s"></div><div class="tr-overlay" data-ov></div></div>
 <div class="tr-keys"><button class="tr-key" data-r="L" type="button">Left<small>F or ←</small></button><button class="tr-key" data-r="R" type="button">Right<small>J or →</small></button></div>
 <details class="tr-set"><summary>Settings</summary><div class="grid"><label>Trials per block<input type="number" min="16" max="160" step="8" data-set="trials" value="${S.trials}"></label><p class="tr-note">A quarter of trials are stop trials. The delay adjusts so you stop about half the time: that's what makes it train you.</p></div></details></div>`;
const $=s=>root.querySelector(s), ov=$('[data-ov]'), stim=$('[data-stim]');
$('[data-fs]').onclick=()=>BT.fullscreen($('[data-app]'));
root.querySelector('[data-set]').onchange=e=>{S.trials=+e.target.value;BT.put(G,'trials',S.trials)};
const ARROW={L:'<svg viewBox="0 0 100 100" width="62%"><path d="M62 18 30 50l32 32" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>',R:'<svg viewBox="0 0 100 100" width="62%"><path d="M38 18 70 50 38 82" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
let plan=[],i=0,cur=null,shownAt=0,resp=null,tm=[],rts=[],stopsOK=0,stops=0,goErr=0,ssds=[],running=false,t0=0;
function clear(){tm.forEach(clearTimeout);tm=[]}
function trial(){
  if(i>=plan.length)return end();
  cur=plan[i++];resp=null;$('[data-i]').textContent=i;$('[data-prog]').style.width=(i/plan.length*100)+'%';
  stim.innerHTML='<div style="width:10px;height:10px;border-radius:50%;background:var(--muted)"></div>';stim.style.borderColor='var(--line)';stim.style.color='var(--ink)';
  tm.push(setTimeout(()=>{stim.innerHTML=ARROW[cur.dir];shownAt=performance.now();
    if(cur.stop)tm.push(setTimeout(()=>{if(resp)return;stim.style.borderColor='var(--warn)';stim.style.color='var(--warn)';BT.tone(1000,.12,'sine',.12)},S.ssd));
    tm.push(setTimeout(done,1100))},600+Math.random()*300));
}
function respond(d){if(!running||!cur||resp||!shownAt)return;resp={d,rt:performance.now()-shownAt}}
function done(){
  shownAt=0;
  if(cur.stop){stops++;if(!resp){stopsOK++;S.ssd=Math.min(900,S.ssd+50)}else{S.ssd=Math.max(50,S.ssd-50)}ssds.push(S.ssd);$('[data-ssd]').textContent=S.ssd;BT.put(G,'ssd',S.ssd);$('[data-st]').textContent=Math.round(stopsOK/stops*100)+'%'}
  else{if(resp&&resp.d===cur.dir)rts.push(resp.rt);else{goErr++;BT.bad()}if(rts.length)$('[data-rt]').textContent=Math.round(rts.reduce((a,b)=>a+b,0)/rts.length)+' ms'}
  stim.innerHTML='';tm.push(setTimeout(trial,300));
}
function start(){BT.ac();ov.hidden=true;i=0;rts=[];stopsOK=stops=goErr=0;ssds=[];running=true;t0=performance.now();BT.awake(true);
  plan=BT.shuffle(Array.from({length:S.trials},(_,k)=>({stop:k%4===0,dir:k%2?'L':'R'})));trial()}
function end(){running=false;clear();BT.awake(false);const mrt=rts.length?rts.reduce((a,b)=>a+b,0)/rts.length:0,mssd=ssds.length?ssds.reduce((a,b)=>a+b,0)/ssds.length:S.ssd,ssrt=Math.round(mrt-mssd),pct=Math.round(stopsOK/Math.max(1,stops)*100);
  BT.log(G,{level:ssrt,score:pct,secs:Math.round((performance.now()-t0)/1000)});
  ov.hidden=false;ov.innerHTML=`<div class="box"><h3>Block done</h3><table class="tr-results"><tbody><tr><td>Average response</td><td class="n">${Math.round(mrt)} ms</td></tr><tr><td>Stopped on red</td><td class="n">${pct}%</td></tr><tr><td>Wrong or missed arrows</td><td class="n">${goErr}</td></tr><tr><td>Stopping speed (lower is better)</td><td class="n">${ssrt} ms</td></tr></tbody></table><div class="btns"><button class="tr-go" data-go type="button">Another block</button><a class="tr-go ghost" href="/train">See your progress</a></div><p class="tr-note" style="margin-top:12px">Don't slow down to wait for red. Go fast and try to stop.</p></div>`;
  ov.querySelector('[data-go]').onclick=start}
root.querySelectorAll('[data-r]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();respond(b.dataset.r)}));
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;const k=e.key.toLowerCase();
  if(running){if(k==='f'||k==='arrowleft'){e.preventDefault();respond('L')}if(k==='j'||k==='arrowright'){e.preventDefault();respond('R')}}
  else if(!ov.hidden&&(k===' '||k==='enter')){e.preventDefault();const b=ov.querySelector('button');b&&b.click()}});
ov.innerHTML=`<div class="box"><h3>Stop signal</h3><p>An arrow appears. Press its direction as fast as you can. If it turns red (with a beep), don't press at all.</p><div class="btns"><button class="tr-go" data-go type="button">Start block</button></div><p class="tr-note" style="margin-top:12px">${S.trials} trials, about ${Math.round(S.trials*2/60)} minutes.</p></div>`;
ov.querySelector('[data-go]').onclick=start;
})();
