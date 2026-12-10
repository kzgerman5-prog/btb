/* BTB trainers: shared helpers, training log and the n-back engine.
   Everything runs in the browser; progress is saved on this device only. */
(function(){
const BT=window.BT={};
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
BT.store=LS;
BT.NAMES={mot:'3D object tracking',rrt:'Relational reasoning',steps:'Equal steps',nback:'N-back',words:'Word power',cct:'Cognitive control (CCT)',ewmt:'Emotional n-back (eWMT)',att:'Attention training (ATT)',stop:'Stop signal'};
BT.log=(game,e)=>{const L=LS.get('btb-train-log',[]);L.push(Object.assign({game,at:Date.now()},e));LS.set('btb-train-log',L.slice(-3000));};
BT.logs=()=>LS.get('btb-train-log',[]);
BT.get=(game,key,def)=>{const s=LS.get('btb-train-'+game,{});return key in s?s[key]:def};
BT.put=(game,key,val)=>{const s=LS.get('btb-train-'+game,{});s[key]=val;LS.set('btb-train-'+game,s)};
BT.rand=n=>Math.floor(Math.random()*n);
BT.pick=a=>a[BT.rand(a.length)];
BT.shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=BT.rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
BT.fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
BT.esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
BT.dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
BT.streak=()=>{const days=new Set(BT.logs().map(l=>BT.dayKey(l.at)));let n=0,d=new Date();if(!days.has(BT.dayKey(d)))d.setDate(d.getDate()-1);while(days.has(BT.dayKey(d))){n++;d.setDate(d.getDate()-1)}return n};
/* sound */
let ac=null;
BT.ac=()=>{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C()}if(ac.state==='suspended')ac.resume();return ac};
BT.tone=(f=880,d=.09,type='sine',vol=.14,when=0)=>{const a=BT.ac();if(!a)return;const t=a.currentTime+when,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.03)};
BT.good=()=>{BT.tone(880,.07,'sine',.12);BT.tone(1320,.09,'sine',.1,.06)};
BT.bad=()=>BT.tone(170,.2,'square',.06);
/* speech */
BT.canSpeak='speechSynthesis' in window;
let voices=[];
const loadV=()=>{try{voices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang))}catch(e){}};
if(BT.canSpeak){loadV();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',loadV)}
BT.voices=()=>voices;
BT.say=(text,o={})=>{if(!BT.canSpeak)return;try{if(o.cancel!==false)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=o.rate||1.15;u.pitch=o.pitch||1;u.volume=o.volume==null?1:o.volume;
  if(voices.length){u.voice=o.shuffle?BT.pick(voices):(voices.find(v=>/Google UK English|Google US English|Samantha|Daniel|Natural/i.test(v.name))||voices[0])}
  speechSynthesis.speak(u)}catch(e){}};
BT.hush=()=>{if(BT.canSpeak)try{speechSynthesis.cancel()}catch(e){}};
/* full screen */
BT.fullscreen=el=>{if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{})};
/* wake lock while training */
let lock=null;BT.awake=on=>{try{if(on&&navigator.wakeLock&&!lock)navigator.wakeLock.request('screen').then(l=>lock=l).catch(()=>{});if(!on&&lock){lock.release();lock=null}}catch(e){}};

/* ---------- stimuli ---------- */
BT.COLOURS=[['red','#e5484d'],['orange','#f2a40c'],['yellow','#f5d90a'],['green','#46a758'],['teal','#12a594'],['blue','#3e63dd'],['purple','#8e4ec6'],['pink','#d6409f']];
BT.SHAPES=['<circle cx="50" cy="50" r="40"/>','<rect x="13" y="13" width="74" height="74" rx="6"/>','<path d="M50 8 92 86H8z"/>','<path d="M50 5 93 50 50 95 7 50z"/>',
 '<path d="M50 5l12.4 31 33 2.4-25.4 21.3 8 32.3L50 74.4 22 92l8-32.3L4.6 38.4l33-2.4z"/>','<path d="M27 10h46l23 40-23 40H27L4 50z"/>','<path d="M36 6h28v30h30v28H64v30H36V64H6V36h30z"/>','<path d="M62 6a44 44 0 1 0 0 88 36 36 0 1 1 0-88z"/>'];
BT.LETTERS=['C','H','K','L','Q','R','S','T'];
BT.WORDS_NEG=['rape','abuse','assault','murder','torture','victim','violence','corpse'];
BT.EMOTIONS=['neutral','angry','sad','afraid','disgusted','contempt'];
BT.face=(emo)=>{
  const brow={neutral:[0,0],angry:[14,-4],sad:[-14,-6],afraid:[-10,-12],disgusted:[10,-2],contempt:[0,-2]}[emo];
  const eyeR={afraid:7.5,angry:4.5,disgusted:4.5}[emo]||5.5;
  const mouth={neutral:'M36 72 Q50 72 64 72',angry:'M37 75 Q50 67 63 75',sad:'M36 78 Q50 66 64 78',afraid:'',disgusted:'M36 72 Q44 66 52 72 Q58 76 64 70',contempt:'M38 73 Q50 73 63 66'}[emo];
  const L=`M28 ${36+brow[1]+(-brow[0]/3)} L44 ${36+brow[1]+brow[0]/3}`, R=`M56 ${36+brow[1]+brow[0]/3} L72 ${36+brow[1]+(-brow[0]/3)}`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="52" rx="34" ry="42" fill="#d9c7b4"/><ellipse cx="50" cy="52" rx="34" ry="42" fill="none" stroke="#2b241c" stroke-width="2.5"/>
  <path d="${L}" stroke="#2b241c" stroke-width="4" stroke-linecap="round"/><path d="${R}" stroke="#2b241c" stroke-width="4" stroke-linecap="round"/>
  <circle cx="36" cy="46" r="${eyeR}" fill="#fff" stroke="#2b241c" stroke-width="2"/><circle cx="64" cy="46" r="${eyeR}" fill="#fff" stroke="#2b241c" stroke-width="2"/>
  <circle cx="36" cy="46" r="2.6" fill="#2b241c"/><circle cx="64" cy="46" r="2.6" fill="#2b241c"/>
  <path d="M50 50 L46 62 L53 62" fill="none" stroke="#6b5a49" stroke-width="2"/>
  ${emo==='disgusted'?'<path d="M42 58 l-4 -3 M58 58 l4 -3" stroke="#6b5a49" stroke-width="2"/>':''}
  ${emo==='afraid'?'<ellipse cx="50" cy="75" rx="8" ry="10" fill="#3a2a22"/>':`<path d="${mouth}" fill="none" stroke="#3a2a22" stroke-width="4" stroke-linecap="round"/>`}</svg>`;
};

/* recorded clips (letters, study words in two voices) for exact timing and left/right ears */
BT.clips=null;let clipP=null;
BT.loadClips=()=>{if(clipP)return clipP;const A=window.BTB_AUDIO,a=BT.ac();if(!A||!a)return Promise.resolve(null);
  const dec=u=>{const b=Uint8Array.from(atob(u.split(',')[1]),c=>c.charCodeAt(0)).buffer;return new Promise(r=>{try{a.decodeAudioData(b,r,()=>r(null))}catch(e){r(null)}})};
  const out={},jobs=[];for(const g in A){out[g]={};for(const k in A[g])jobs.push(dec(A[g][k]).then(buf=>{out[g][k]=buf}))}
  clipP=Promise.all(jobs).then(()=>BT.clips=out);return clipP};
BT.play=(buf,pan=0,gain=1)=>{const a=BT.ac();if(!a||!buf)return false;const s=a.createBufferSource();s.buffer=buf;const g=a.createGain();g.gain.value=gain;s.connect(g);
  if(a.createStereoPanner){const p=a.createStereoPanner();p.pan.value=pan;g.connect(p).connect(a.destination)}else g.connect(a.destination);s.start();return true};
BT.DIR8=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
/* ---------- n-back engine (used by N-back and eWMT) ---------- */
const STREAMS={
  position:{label:'Position',key:'a',n:9},
  audio:{label:'Letter (sound)',key:'l',n:8,speak:v=>BT.LETTERS[v]},
  shape:{label:'Shape',key:'s',n:8},
  colour:{label:'Colour',key:'k',n:8},
  word:{label:'Word (sound)',key:'l',n:8},
  face:{label:'Face',key:'s',n:6},
  relation:{label:'Relation',key:'d',n:8}
};
BT.NBack=function(root,cfg){
  const G=cfg.game;
  const S={n:BT.get(G,'n',cfg.n||2),streams:BT.get(G,'streams',cfg.streams),ms:BT.get(G,'ms',cfg.ms||3000),fb:BT.get(G,'fb',true),beep:BT.get(G,'beep',cfg.beep||false),adapt:BT.get(G,'adapt',true),mins:BT.get(G,'mins',cfg.mins||20),custom:BT.get(G,'custom',''),grid3d:BT.get(G,'grid3d',false),dichotic:BT.get(G,'dichotic',false),ear:BT.get(G,'ear','left')};
  const opts=cfg.offer;
  root.innerHTML=`<div class="tr-app" data-app>
   <div class="tr-top"><span class="chip hot">Level <b data-n>${S.n}</b>-back</span><span class="chip">Block <b data-blk>0</b></span><span class="chip">Session <b data-time>0:00</b> / <b data-goal>${S.mins}:00</b></span><span class="chip">Last <b data-last>–</b></span><span class="grow"></span><button class="tr-iconbtn" data-fs type="button">Full screen</button></div>
   <div class="tr-bar"><i data-prog></i></div>
   <div class="tr-stage" data-stage></div>
   <div class="tr-keys" data-keys></div>
   <details class="tr-set"><summary>Settings</summary><div class="grid">
     <fieldset style="border:0;padding:0;margin:0;display:grid;gap:8px"><legend class="tr-note" style="margin-bottom:6px">Streams</legend>${opts.map(s=>`<label class="inline"><input type="checkbox" data-stream="${s}" ${S.streams.includes(s)?'checked':''}> ${STREAMS[s].label} <span class="kbd">${STREAMS[s].key.toUpperCase()}</span></label>`).join('')}</fieldset>
     <label>Starting level (n)<input type="number" min="1" max="12" data-set="n" value="${S.n}"></label>
     <label>Time per item (ms)<input type="number" min="1500" max="5000" step="100" data-set="ms" value="${S.ms}"></label>
     <label>Session length (minutes)<input type="number" min="5" max="60" data-set="mins" value="${S.mins}"></label>
     <label class="inline"><input type="checkbox" data-set="fb" ${S.fb?'checked':''}> Show right/wrong after each item</label>
     <label class="inline"><input type="checkbox" data-set="beep" ${S.beep?'checked':''}> Error beep</label>
     <label class="inline"><input type="checkbox" data-set="adapt" ${S.adapt?'checked':''}> Change level automatically</label>
     ${opts.includes('position')?`<label class="inline"><input type="checkbox" data-set="grid3d" ${S.grid3d?'checked':''}> 3D grid (27 positions in three layers)</label>`:''}
     ${opts.includes('word')?`<label class="inline"><input type="checkbox" data-set="dichotic" ${S.dichotic?'checked':''}> Dichotic mode: a different word in each ear, track only one ear (headphones)</label>
     <label>Ear to track in dichotic mode<select data-set="ear" style="background:var(--surface-2);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px 10px;font:inherit"><option value="left" ${S.ear==='left'?'selected':''}>Left ear</option><option value="right" ${S.ear==='right'?'selected':''}>Right ear</option><option value="switch" ${S.ear==='switch'?'selected':''}>Switch every block</option></select></label>`:''}
     ${opts.includes('word')?`<label>Custom word list (comma separated, at least 4 words; leave empty for the study words)<input type="text" data-set="custom" value="${BT.esc(S.custom)}" placeholder="e.g. exam, deadline, rejected, alone" style="background:var(--surface-2);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px 10px;font:inherit"></label>`:''}
   </div></details>
   <div class="tr-overlay" data-ov></div></div>`;
  const $=s=>root.querySelector(s), app=$('[data-app]'), stage=$('[data-stage]'), keys=$('[data-keys]'), ov=$('[data-ov]');
  $('[data-fs]').onclick=()=>BT.fullscreen(app);
  root.querySelectorAll('[data-stream]').forEach(c=>c.onchange=()=>{const on=[...root.querySelectorAll('[data-stream]:checked')].map(x=>x.dataset.stream);
    // shape/face and audio/word share a key: keep only one of each pair
    if(c.checked){if(c.dataset.stream==='shape')uncheck('face');if(c.dataset.stream==='face')uncheck('shape');if(c.dataset.stream==='audio')uncheck('word');if(c.dataset.stream==='word')uncheck('audio')}
    S.streams=[...root.querySelectorAll('[data-stream]:checked')].map(x=>x.dataset.stream);if(!S.streams.length){c.checked=true;S.streams=[c.dataset.stream]}BT.put(G,'streams',S.streams);layout()});
  function uncheck(s){const e=root.querySelector(`[data-stream="${s}"]`);if(e)e.checked=false}
  root.querySelectorAll('[data-set]').forEach(c=>c.onchange=()=>{const k=c.dataset.set,v=c.type==='checkbox'?c.checked:(c.type==='text'||c.tagName==='SELECT')?c.value:+c.value;S[k]=v;BT.put(G,k,v);if(k==='grid3d')layout();$('[data-n]').textContent=S.n;$('[data-goal]').textContent=S.mins+':00'});
  let rel=null,ear=0,cells=[],single=null,running=false,timer=null,seq={},i=0,pressed={},res={},blk=0,elapsed=BT.get(G,'today',{d:'',s:0}).d===BT.dayKey(Date.now())?BT.get(G,'today',{s:0}).s:0,blockStart=0;
  function layout(){
    const pos=S.streams.includes('position'), relOn=S.streams.includes('relation');
    const main=pos?(S.grid3d?`<div class="nb-3d"><div class="nb-3d-in">${[0,1,2].map(l=>`<div class="nb-layer" style="--k:${1-l}">${Array.from({length:9},()=>'<div class="nb-cell"></div>').join('')}</div>`).join('')}</div></div>`
      :`<div class="nb-grid">${Array.from({length:9},(_,k)=>`<div class="nb-cell${k===4?' mid':''}"></div>`).join('')}</div>`):`<div class="nb-single"></div>`;
    const relHTML=relOn?`<div class="nb-rel"><div class="nb-rel-g">${Array.from({length:9},()=>'<i></i>').join('')}</div><span>Relation: where is ○ from ●?</span></div>`:'';
    stage.innerHTML=`<div class="nb-row">${main}${relHTML}</div><div class="nb-ear" data-ear hidden></div>`;
    cells=[...stage.querySelectorAll('.nb-cell')];single=stage.querySelector('.nb-single');rel=[...stage.querySelectorAll('.nb-rel-g i')];
    keys.innerHTML=S.streams.map(s=>`<button class="tr-key" type="button" data-k="${s}">${STREAMS[s].label}<small>${STREAMS[s].key.toUpperCase()}</small></button>`).join('');
    keys.querySelectorAll('[data-k]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();press(b.dataset.k)}));
  }
  function stimHTML(t){
    const st=S.streams, col=st.includes('colour')?BT.COLOURS[seq.colour[t]][1]:'var(--fill)';
    if(st.includes('shape')) return `<svg viewBox="0 0 100 100" style="fill:${col}">${BT.SHAPES[seq.shape[t]]}</svg>`;
    if(st.includes('face')) return `<svg viewBox="0 0 100 100" style="position:absolute;inset:6%;width:88%;height:88%"><rect x="2" y="2" width="96" height="96" rx="14" fill="${st.includes('colour')?col:'transparent'}"/></svg><div style="position:relative;width:78%;height:78%">${BT.face(BT.EMOTIONS[seq.face[t]]).replace('<svg ','<svg style="width:100%;height:100%" ')}</div>`;
    return `<svg viewBox="0 0 100 100"><rect x="8" y="8" width="84" height="84" rx="16" fill="${col}"/></svg>`;
  }
  function show(t){
    const host=S.streams.includes('position')?cells[seq.position[t]]:single;
    host.style.position='relative';host.innerHTML=stimHTML(t);host.classList.add('has');
    setTimeout(()=>{host.innerHTML='';host.classList.remove('has')},Math.min(600,S.ms-300));
    if(S.streams.includes('relation')){const d=BT.DIR8[seq.relation[t]];let x,y;do{x=BT.rand(3);y=BT.rand(3)}while(x+d[0]<0||x+d[0]>2||y+d[1]<0||y+d[1]>2);
      rel.forEach(c=>c.className='');rel[y*3+x].className='a';rel[(y+d[1])*3+x+d[0]].className='b';setTimeout(()=>rel.forEach(c=>c.className=''),Math.min(600,S.ms-300))}
    if(S.streams.includes('audio')){const L=BT.LETTERS[seq.audio[t]];if(!(BT.clips&&BT.play(BT.clips.letters[L])))BT.say(L,{rate:1})}
    if(S.streams.includes('word')){const W=words(),w=W[seq.word[t]],study=!useCustom();
      if(S.dichotic&&study&&BT.clips){let d;do{d=BT.pick(W)}while(d===w);BT.play(BT.clips.a[w],ear,1);BT.play(BT.clips.b[d],-ear,1)}
      else if(!(study&&BT.clips&&BT.play(BT.clips.a[w])))BT.say(w,{rate:1.05})}
  }
  function customList(){return String(S.custom||'').split(',').map(w=>w.trim()).filter(Boolean)}
  function useCustom(){return customList().length>=4}
  function words(){return useCustom()?customList().slice(0,12):BT.WORDS_NEG}
  function gen(len){const n=S.n;seq={};S.streams.forEach(s=>{const V=s==='word'?words().length:(s==='position'&&S.grid3d)?27:STREAMS[s].n,a=[];for(let t=0;t<len;t++){if(t>=n&&Math.random()<.27)a.push(a[t-n]);else{let v;do{v=BT.rand(V)}while(t>=n&&v===a[t-n]);a.push(v)}}seq[s]=a})}
  function press(s){if(!running||i<0||pressed[s])return;pressed[s]=true;const b=keys.querySelector(`[data-k="${s}"]`);b&&b.classList.add('on')}
  function judge(t){
    S.streams.forEach(s=>{const target=t>=S.n&&seq[s][t]===seq[s][t-S.n], p=!!pressed[s], r=res[s];
      if(target){r.targets++;if(p)r.hits++;else r.miss++}else if(p)r.fa++;
      const b=keys.querySelector(`[data-k="${s}"]`);if(!b)return;b.classList.remove('on');
      if(S.fb&&(target||p)){b.classList.add(target&&p?'ok':'bad');setTimeout(()=>b.classList.remove('ok','bad'),380)}
      if(S.beep&&target!==p)BT.bad();});
  }
  function startBlock(){
    BT.ac();BT.loadClips();layout();ov.hidden=true;running=true;blk++;
    if(S.streams.includes('word')&&S.dichotic){ear=S.ear==='right'?1:S.ear==='switch'?(blk%2?1:-1):-1;const e=stage.querySelector('[data-ear]');e.hidden=false;e.textContent=useCustom()?'Dichotic mode needs the study words (clear the custom list)':`Track the ${ear<0?'LEFT':'RIGHT'} ear only`}$('[data-blk]').textContent=blk;BT.awake(true);
    const len=20+S.n;gen(len);i=-1;res={};S.streams.forEach(s=>res[s]={targets:0,hits:0,miss:0,fa:0});blockStart=performance.now();
    let cd=3;stage.insertAdjacentHTML('beforeend',`<div class="tr-overlay" data-cd style="background:transparent"><h3 style="font-family:var(--display);font-size:5rem;margin:0">3</h3></div>`);
    const cdEl=stage.querySelector('[data-cd]');
    const c=setInterval(()=>{cd--;if(cd>0){cdEl.firstChild.textContent=cd}else{clearInterval(c);cdEl.remove();step()}},700);
    function step(){
      if(i>=0)judge(i);
      i++;pressed={};$('[data-prog]').style.width=(i/len*100)+'%';
      if(i>=len){endBlock();return}
      show(i);timer=setTimeout(step,S.ms);
    }
  }
  function endBlock(){
    running=false;BT.awake(false);const dur=(performance.now()-blockStart)/1000;elapsed+=dur;BT.put(G,'today',{d:BT.dayKey(Date.now()),s:elapsed});
    $('[data-time]').textContent=BT.fmt(elapsed);
    let up=true,down=false,tot=0,cor=0;
    const rows=S.streams.map(s=>{const r=res[s],err=r.miss+r.fa;if(err>2)up=false;if(err>5)down=true;const items=20;const acc=Math.round(Math.max(0,(items-err)/items)*100);tot+=items;cor+=Math.max(0,items-err);
      return `<tr><td>${STREAMS[s].label}</td><td class="n">${r.hits}/${r.targets}</td><td class="n">${r.fa}</td><td class="n">${acc}%</td></tr>`}).join('');
    const acc=Math.round(cor/tot*100), was=S.n;
    if(S.adapt){if(up)S.n++;else if(down&&S.n>1)S.n--;BT.put(G,'n',S.n)}
    $('[data-n]').textContent=S.n;$('[data-last]').textContent=acc+'%';
    BT.log(G,{level:was,score:acc,secs:Math.round(dur),detail:S.streams.join('+')});
    const done=elapsed>=S.mins*60, msg=S.adapt?(S.n>was?`Level up: ${S.n}-back next.`:S.n<was?`Dropping to ${S.n}-back next.`:`Staying at ${S.n}-back.`):'';
    ov.hidden=false;ov.innerHTML=`<div class="box"><h3>${done?'Session done':'Block '+blk+' done'}</h3><p>${acc}% correct at ${was}-back. ${msg}</p>
      <table class="tr-results"><thead><tr><th>Stream</th><th>Matches caught</th><th>False presses</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="btns"><button class="tr-go" data-next type="button">${done?'Keep going':'Next block'}</button>${done?'<a class="tr-go ghost" href="/train">See your progress</a>':''}</div>
      <p class="tr-note" style="margin-top:12px">Space or Enter starts the next block.</p></div>`;
    ov.querySelector('[data-next]').onclick=startBlock;
  }
  function intro(){
    ov.hidden=false;ov.innerHTML=`<div class="box"><h3>${cfg.title}</h3><p>${cfg.intro}</p><div class="btns"><button class="tr-go" data-start type="button">Start block</button></div>
    <p class="tr-note" style="margin-top:14px">Press the key (or tap the button) when the current item matches the one <b>${S.n}</b> steps back. Pick streams in Settings.${(!BT.canSpeak&&(S.streams.includes('audio')||S.streams.includes('word')))?' This browser cannot speak, so sound streams will be silent.':''}</p></div>`;
    ov.querySelector('[data-start]').onclick=startBlock;
  }
  addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;const k=e.key.toLowerCase();
    if(!running&&!ov.hidden&&(k===' '||k==='enter')){e.preventDefault();const b=ov.querySelector('[data-next],[data-start]');b&&b.click();return}
    const s=S.streams.find(s=>STREAMS[s].key===k);if(s){e.preventDefault();press(s)}});
  $('[data-time]').textContent=BT.fmt(elapsed);
  layout();intro();
};
})();
