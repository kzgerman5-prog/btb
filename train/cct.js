/* Cognitive control training: adaptive paced serial addition (PASAT).
   You hear (or see) a digit every few seconds; add it to the one before and answer before the next one. */
(function(){
const root=document.getElementById('app'), G='cct';
const S={isi:BT.get(G,'isi',3.0),mins:BT.get(G,'mins',15),visual:BT.get(G,'visual',!BT.canSpeak),audio:BT.get(G,'audio',BT.canSpeak),shuffle:BT.get(G,'shuffle',true),jitter:BT.get(G,'jitter',false),fb:BT.get(G,'fb',true)};
root.innerHTML=`<div class="tr-app" data-app>
 <div class="tr-top"><span class="chip hot">Pace <b data-isi>${S.isi.toFixed(1)}</b>s</span><span class="chip">Correct <b data-ok>0</b></span><span class="chip">Wrong / missed <b data-bad>0</b></span><span class="chip">Time <b data-time>0:00</b> / <b>${S.mins}:00</b></span><span class="grow"></span><button class="tr-iconbtn" data-pause type="button" hidden>Pause</button><button class="tr-iconbtn" data-fs type="button">Full screen</button></div>
 <div class="tr-bar"><i data-prog></i></div>
 <div class="tr-stage" data-stage><div style="display:grid;gap:18px;justify-items:center;width:100%">
   <div data-num style="font-family:var(--display);font-weight:var(--display-weight);font-size:clamp(5rem,18vw,9rem);line-height:1;min-height:1em;color:var(--accent)">&nbsp;</div>
   <div data-typed class="tr-note" style="min-height:1.4em;font:600 1.1rem var(--mono)"></div>
   <div data-pad style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;width:min(560px,100%)"></div></div>
   <div class="tr-overlay" data-ov></div></div>
 <details class="tr-set"><summary>Settings</summary><div class="grid">
  <label class="inline"><input type="checkbox" data-set="audio" ${S.audio?'checked':''} ${BT.canSpeak?'':'disabled'}> Hear the numbers</label>
  <label class="inline"><input type="checkbox" data-set="visual" ${S.visual?'checked':''}> Show the numbers</label>
  <label class="inline"><input type="checkbox" data-set="shuffle" ${S.shuffle?'checked':''}> Shuffle voices</label>
  <label class="inline"><input type="checkbox" data-set="jitter" ${S.jitter?'checked':''}> Variable timing (±0.3 s)</label>
  <label class="inline"><input type="checkbox" data-set="fb" ${S.fb?'checked':''}> Right/wrong sounds</label>
  <label>Session length (minutes)<input type="number" min="3" max="45" data-set="mins" value="${S.mins}"></label>
  <label>Starting pace (seconds)<input type="number" min="1" max="5" step=".1" data-set="isi" value="${S.isi.toFixed(1)}"></label>
  <p class="tr-note">Four right in a row speeds it up by 0.1 s; four wrong or missed in a row slows it down. Type answers on the keyboard or tap them.</p></div></details></div>`;
const $=s=>root.querySelector(s), ov=$('[data-ov]'), num=$('[data-num]'), pad=$('[data-pad]'), typed=$('[data-typed]');
$('[data-fs]').onclick=()=>BT.fullscreen($('[data-app]'));
root.querySelectorAll('[data-set]').forEach(c=>c.onchange=()=>{const k=c.dataset.set,v=c.type==='checkbox'?c.checked:+c.value;S[k]=v;BT.put(G,k,v);if(!S.audio&&!S.visual){S.visual=true;root.querySelector('[data-set=visual]').checked=true;BT.put(G,'visual',true)}$('[data-isi]').textContent=S.isi.toFixed(1)});
for(let v=2;v<=18;v++)pad.insertAdjacentHTML('beforeend',`<button class="tr-key" style="min-width:0;min-height:52px;font:700 1.2rem var(--mono)" data-v="${v}" type="button">${v}</button>`);
pad.insertAdjacentHTML('afterbegin','<span></span>');
let prev=null,curN=null,answered=true,ok=0,bad=0,runOk=0,runBad=0,timer=null,running=false,paused=false,elapsed=0,lastTick=0,buf='',total=0,minIsi=S.isi;
function judgeMissing(){if(prev!==null&&curN!==null&&!answered){bad++;runBad++;runOk=0;if(S.fb)BT.bad();adapt();$('[data-bad]').textContent=bad}}
function adapt(){if(runOk>=4){S.isi=Math.max(1,+(S.isi-.1).toFixed(1));runOk=0}if(runBad>=4){S.isi=Math.min(5,+(S.isi+.1).toFixed(1));runBad=0}minIsi=Math.min(minIsi,S.isi);BT.put(G,'isi',S.isi);$('[data-isi]').textContent=S.isi.toFixed(1)}
function tick(){
  if(!running||paused)return;
  judgeMissing();
  prev=curN;let n;do{n=1+BT.rand(9)}while(n===curN&&Math.random()<.6);curN=n;answered=prev===null;total++;buf='';typed.textContent='';
  if(S.audio)BT.say(String(n),{rate:1.3,shuffle:S.shuffle});
  if(S.visual){num.textContent=n;clearTimeout(num._t);num._t=setTimeout(()=>{num.innerHTML='&nbsp;'},Math.min(900,S.isi*1000*.6))}else{num.innerHTML='<span style="font-size:.3em;color:var(--muted)">listen</span>'}
  const gap=S.isi+(S.jitter?(Math.random()-.5)*.6:0);timer=setTimeout(tick,gap*1000);
}
function answer(v){
  if(!running||paused||answered||prev===null)return;answered=true;buf='';typed.textContent=v;
  const right=v===prev+curN, b=pad.querySelector(`[data-v="${v}"]`);
  if(right){ok++;runOk++;runBad=0;if(S.fb)BT.tone(988,.06,'sine',.1)}else{bad++;runBad++;runOk=0;if(S.fb)BT.bad()}
  if(b){b.classList.add(right?'ok':'bad');setTimeout(()=>b.classList.remove('ok','bad'),300)}
  adapt();$('[data-ok]').textContent=ok;$('[data-bad]').textContent=bad;
}
pad.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();answer(+b.dataset.v)}));
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;
  if(!running){if(!ov.hidden&&(e.key===' '||e.key==='Enter')){e.preventDefault();const b=ov.querySelector('button');b&&b.click()}return}
  if(e.key==='p'||e.key==='Escape'){togglePause();return}
  if(/^[0-9]$/.test(e.key)){e.preventDefault();buf+=e.key;typed.textContent=buf;const v=+buf;
    if(buf.length===2||(buf!=='1'&&v>=2)){answer(v)}else if(buf==='0'){buf=''}}});
function clock(ts){if(!running)return;if(!paused&&lastTick)elapsed+=(ts-lastTick)/1000;lastTick=ts;$('[data-time]').textContent=BT.fmt(elapsed);$('[data-prog]').style.width=Math.min(100,elapsed/(S.mins*60)*100)+'%';if(elapsed>=S.mins*60){end();return}requestAnimationFrame(clock)}
function togglePause(){paused=!paused;$('[data-pause]').textContent=paused?'Resume':'Pause';if(paused){clearTimeout(timer);BT.hush();num.innerHTML='<span style="font-size:.3em;color:var(--muted)">paused</span>'}else{prev=null;curN=null;lastTick=0;tick()}}
$('[data-pause]').onclick=togglePause;
function start(){BT.ac();ok=bad=runOk=runBad=total=0;elapsed=0;lastTick=0;prev=curN=null;minIsi=S.isi;running=true;paused=false;ov.hidden=true;$('[data-pause]').hidden=false;$('[data-ok]').textContent=0;$('[data-bad]').textContent=0;BT.awake(true);
  let c=3;num.textContent=c;const iv=setInterval(()=>{c--;if(c>0)num.textContent=c;else{clearInterval(iv);num.innerHTML='&nbsp;';tick();requestAnimationFrame(clock)}},700)}
function end(){running=false;clearTimeout(timer);BT.hush();BT.awake(false);$('[data-pause]').hidden=true;
  const acc=Math.round(ok/Math.max(1,ok+bad)*100);BT.log(G,{level:+minIsi.toFixed(1),score:acc,secs:Math.round(elapsed)});
  ov.hidden=false;ov.innerHTML=`<div class="box"><h3>Session done</h3><p>${ok} right, ${bad} wrong or missed (${acc}%). Fastest pace you held: <b>${minIsi.toFixed(1)} s</b>. You'll start at ${S.isi.toFixed(1)} s next time.</p><div class="btns"><button class="tr-go" data-go type="button">Go again</button><a class="tr-go ghost" href="/train">See your progress</a></div><p class="tr-note" style="margin-top:12px">Doing the coin-flip routine? Heads: go again. Tails: you're done.</p></div>`;
  ov.querySelector('[data-go]').onclick=start}
ov.innerHTML=`<div class="box"><h3>Cognitive control</h3><p>A digit every ${S.isi.toFixed(1)} seconds. Add it to the digit before and answer before the next one arrives. Then forget the sum: always add the last two digits you heard.</p><div class="btns"><button class="tr-go" data-go type="button">Start ${S.mins}-minute session</button></div><p class="tr-note" style="margin-top:12px">Example: 3, 5 → answer 8. Then 2 → answer 7 (5 + 2), not 10. Press P to pause.${BT.canSpeak?'':' This browser cannot speak, so the numbers are shown instead.'}</p></div>`;
ov.querySelector('[data-go]').onclick=start;
})();
