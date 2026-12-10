/* Attention training technique (ATT): six sounds play at once from different places;
   a voice tells you which one to focus on (selective), then to switch fast, then to take in all of them (divided). */
(function(){
const root=document.getElementById('app'), G='att';
const SOUNDS=[
 {id:'clock',name:'the ticking clock',short:'Clock',pan:-.8},
 {id:'bell',name:'the bell',short:'Bell',pan:.75},
 {id:'hum',name:'the low hum',short:'Hum',pan:0},
 {id:'birds',name:'the birds',short:'Birds',pan:.4},
 {id:'rain',name:'the rain',short:'Rain',pan:-.4},
 {id:'knock',name:'the knocking',short:'Knock',pan:-.15}];
const LEN={full:{sel:50,sw:300,div:120},short:{sel:25,sw:120,div:60}};
let mode=BT.get(G,'mode','full');
root.innerHTML=`<div class="tr-app" data-app>
 <div class="tr-top"><span class="chip hot">Phase <b data-phase>–</b></span><span class="chip">Focus on <b data-target>–</b></span><span class="chip">Time <b data-time>0:00</b> / <b data-len></b></span><span class="grow"></span><button class="tr-iconbtn" data-stop type="button" hidden>Stop</button><button class="tr-iconbtn" data-fs type="button">Full screen</button></div>
 <div class="tr-bar"><i data-prog></i></div>
 <div class="tr-stage" data-stage><div style="display:grid;gap:26px;justify-items:center;text-align:center;width:100%">
   <div data-ring style="position:relative;width:min(70vw,360px);aspect-ratio:1"></div>
   <p data-line style="margin:0;max-width:46ch;font-size:clamp(1.05rem,2.4vw,1.3rem)">Keep your eyes on the centre dot.</p></div>
   <div class="tr-overlay" data-ov></div></div>
 <details class="tr-set"><summary>Settings</summary><div class="grid">
  <label>Length<select data-mode><option value="full" ${mode==='full'?'selected':''}>Full session (about 12 minutes)</option><option value="short" ${mode==='short'?'selected':''}>Short practice (about 6 minutes)</option></select></label>
  <label>Sound volume<input type="range" min="0" max="100" value="${BT.get(G,'vol',60)}" data-vol></label>
  <label class="inline"><input type="checkbox" data-voice ${BT.get(G,'voice',BT.canSpeak)?'checked':''} ${BT.canSpeak?'':'disabled'}> Spoken instructions</label>
  <p class="tr-note">Use headphones so each sound comes from its own place.</p></div></details></div>`;
const $=s=>root.querySelector(s), ov=$('[data-ov]'), ring=$('[data-ring]'), line=$('[data-line]');
$('[data-fs]').onclick=()=>BT.fullscreen($('[data-app]'));
$('[data-mode]').onchange=e=>{mode=e.target.value;BT.put(G,'mode',mode);plan();$('[data-len]').textContent=BT.fmt(total)};
$('[data-voice]').onchange=e=>BT.put(G,'voice',e.target.checked);
const vol=$('[data-vol]');vol.oninput=()=>{BT.put(G,'vol',+vol.value);if(master)master.gain.value=vol.value/100*.9};
ring.innerHTML=`<div style="position:absolute;inset:0;border:1px dashed var(--line);border-radius:50%"></div><div style="position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px;border-radius:50%;background:var(--fill)"></div>`+
 SOUNDS.map((s,i)=>{const a=-Math.PI/2+i/SOUNDS.length*Math.PI*2,x=50+Math.cos(a)*44,y=50+Math.sin(a)*44;return `<div data-s="${s.id}" style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface-2);font:600 .8rem var(--body);transition:all .3s;white-space:nowrap">${s.short}</div>`}).join('');
/* ---- the soundscape ---- */
let a=null,master=null,nodes=[],sched=null,noiseBuf=null;
function noise(){const b=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function chan(p,g=1){const pn=a.createStereoPanner?a.createStereoPanner():a.createGain();if(pn.pan)pn.pan.value=p;const gn=a.createGain();gn.gain.value=g;gn.connect(pn).connect(master);return gn}
function startSound(){
  a=BT.ac();master=a.createGain();master.gain.value=vol.value/100*.9;master.connect(a.destination);noiseBuf=noise();
  const C={};SOUNDS.forEach(s=>C[s.id]=chan(s.pan));
  // hum: steady
  [110,165,220].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain(),lp=a.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=380;g.gain.value=[.05,.02,.015][i];o.connect(lp).connect(g).connect(C.hum);o.start();nodes.push(o)});
  // rain: filtered noise, steady
  const rs=a.createBufferSource();rs.buffer=noiseBuf;rs.loop=true;const bp=a.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2400;bp.Q.value=.6;const rg=a.createGain();rg.gain.value=.11;rs.connect(bp).connect(rg).connect(C.rain);rs.start();nodes.push(rs);
  let next={clock:a.currentTime+.2,bell:a.currentTime+1.2,birds:a.currentTime+2,knock:a.currentTime+3};
  const tick=t=>{const s=a.createBufferSource();s.buffer=noiseBuf;const hp=a.createBiquadFilter();hp.type='highpass';hp.frequency.value=3200;const g=a.createGain();g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.03);s.connect(hp).connect(g).connect(C.clock);s.start(t,Math.random(),.05)};
  const bell=t=>{[523,1046,1569,2093].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=f*(1+i*.002);g.gain.setValueAtTime(.12/(i+1),t);g.gain.exponentialRampToValueAtTime(.0008,t+2.6/(i*.5+1));o.connect(g).connect(C.bell);o.start(t);o.stop(t+3)})};
  const bird=t=>{const n=2+BT.rand(4);for(let k=0;k<n;k++){const o=a.createOscillator(),g=a.createGain(),s=t+k*.14,f=2600+Math.random()*1400;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(f*1.5,s+.09);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.07,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+.11);o.connect(g).connect(C.birds);o.start(s);o.stop(s+.13)}};
  const knock=t=>{[0,.22].forEach(d=>{const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(150,t+d);o.frequency.exponentialRampToValueAtTime(60,t+d+.12);g.gain.setValueAtTime(.45,t+d);g.gain.exponentialRampToValueAtTime(.001,t+d+.16);o.connect(g).connect(C.knock);o.start(t+d);o.stop(t+d+.2)})};
  sched=setInterval(()=>{const h=a.currentTime+.5;
    while(next.clock<h){tick(next.clock);next.clock+=1}
    while(next.bell<h){bell(next.bell);next.bell+=4.5+Math.random()*2}
    while(next.birds<h){bird(next.birds);next.birds+=2+Math.random()*3}
    while(next.knock<h){knock(next.knock);next.knock+=5+Math.random()*3}},150);
}
function stopSound(){clearInterval(sched);nodes.forEach(n=>{try{n.stop()}catch(e){}});nodes=[];if(master){master.disconnect();master=null}}
/* ---- the script ---- */
let steps=[],total=0;
function plan(){const L=LEN[mode];steps=[];let t=0;
  const add=(dur,phase,target,text)=>{steps.push({t,dur,phase,target,text});t+=dur};
  add(18,'Intro',null,"Keep your eyes on the dot. You'll hear several sounds. Don't try to block any out. Just move your attention where I ask.");
  BT.shuffle(SOUNDS).forEach(s=>add(L.sel,'Selective',s.id,`Focus only on ${s.name}. Give it all your attention. If other sounds or thoughts pull you away, bring your focus back to ${s.name}.`));
  const sw=Math.round(L.sw/9);let last=null;for(let k=0;k<9;k++){let s;do{s=BT.pick(SOUNDS)}while(s===last);last=s;add(sw,'Switching',s.id,k===0?`Now switch quickly. ${s.short}.`:`${s.short}.`)}
  add(L.div,'Divided','all','Now open your attention as wide as you can. Try to hear all the sounds at the same time. Count how many you can hold at once.');
  add(8,'End',null,'Slowly bring your attention back to the room. Well done.');total=t}
plan();$('[data-len]').textContent=BT.fmt(total);
let running=false,t0=0,idx=-1,raf=0;
function show(st){$('[data-phase]').textContent=st.phase;const tgt=st.target==='all'?'Everything':st.target?SOUNDS.find(s=>s.id===st.target).short:'–';$('[data-target]').textContent=tgt;
  line.textContent=st.text;ring.querySelectorAll('[data-s]').forEach(el=>{const on=st.target==='all'||el.dataset.s===st.target;el.style.background=on?'var(--fill)':'var(--surface-2)';el.style.color=on?'var(--accent-ink)':'var(--ink)';el.style.borderColor=on?'var(--fill)':'var(--line)';el.style.transform=`translate(-50%,-50%) scale(${on?1.12:1})`});
  if($('[data-voice]').checked)BT.say(st.text,{rate:st.phase==='Switching'?1.1:.95,volume:1})}
function loop(){if(!running)return;const el=(performance.now()-t0)/1000;$('[data-time]').textContent=BT.fmt(el);$('[data-prog]').style.width=Math.min(100,el/total*100)+'%';
  let k=steps.findIndex(s=>el>=s.t&&el<s.t+s.dur);if(k===-1&&el>=total){finish(true);return}if(k!==idx&&k>=0){idx=k;show(steps[k])}raf=requestAnimationFrame(loop)}
function start(){ov.hidden=true;plan();startSound();running=true;t0=performance.now();idx=-1;$('[data-stop]').hidden=false;BT.awake(true);loop()}
function finish(done){running=false;cancelAnimationFrame(raf);stopSound();BT.hush();BT.awake(false);$('[data-stop]').hidden=true;const el=(performance.now()-t0)/1000;
  if(el>60)BT.log(G,{level:mode==='full'?12:6,score:Math.round(Math.min(1,el/total)*100),secs:Math.round(el)});
  ov.hidden=false;ov.innerHTML=`<div class="box"><h3>${done?'Session done':'Stopped'}</h3><p>${done?'That was one full round of selective, switching and divided attention.':`You trained for ${BT.fmt(el)}.`} Once a day is plenty.</p><div class="btns"><button class="tr-go" data-go type="button">Start again</button><a class="tr-go ghost" href="/train">See your progress</a></div></div>`;
  ov.querySelector('[data-go]').onclick=start}
$('[data-stop]').onclick=()=>finish(false);
ov.innerHTML=`<div class="box"><h3>Attention training</h3><p>Six sounds play at once. A voice tells you which one to focus on, then asks you to switch fast between them, then to hear them all at once. Eyes on the dot the whole time.</p><div class="btns"><button class="tr-go" data-go type="button">Start (${BT.fmt(total)})</button></div><p class="tr-note" style="margin-top:12px">Headphones help a lot. Thoughts will pull you away; noticing and coming back is the exercise.</p></div>`;
ov.querySelector('[data-go]').onclick=start;
})();
