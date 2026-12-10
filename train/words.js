/* Word power: learn useful words, use them in your own sentence, review with spaced repetition. */
(function(){
const root=document.getElementById('app'), G='words', W=window.BTB_WORDS, DAY=864e5;
const S={newPerDay:BT.get(G,'newPerDay',10)};
let deck=BT.get(G,'deck',{}); // word -> {due, iv (days), ease, reps}
root.innerHTML=`<div class="tr-app" data-app>
 <div class="tr-top"><span class="chip hot">Due <b data-due>0</b></span><span class="chip">New today <b data-new>0</b></span><span class="chip">Learned <b data-learned>0</b> / <b>${W.length}</b></span><span class="grow"></span></div>
 <div class="tr-stage" data-stage style="align-items:start"><div data-card style="width:min(640px,100%)"></div></div>
 <div class="tr-keys" data-grade hidden><button class="tr-key" data-g="0" type="button">Again<small>1 · see it soon</small></button><button class="tr-key" data-g="1" type="button">Hard<small>2</small></button><button class="tr-key" data-g="2" type="button">Good<small>3</small></button><button class="tr-key" data-g="3" type="button">Easy<small>4</small></button></div>
 <details class="tr-set"><summary>Settings</summary><div class="grid">
  <label>New words per day<input type="number" min="0" max="40" data-set="newPerDay" value="${S.newPerDay}"></label>
  <label class="inline"><button class="tr-iconbtn" data-reset type="button">Reset all progress</button></label>
  <p class="tr-note">Words you know well come back after days or weeks; words you miss come back in the same session.</p></div></details></div>`;
const $=s=>root.querySelector(s), card=$('[data-card]'), grade=$('[data-grade]');
let confirmReset=false;
$('[data-reset]').onclick=e=>{if(!confirmReset){confirmReset=true;e.target.textContent='Click again to erase';return}deck={};BT.put(G,'deck',deck);BT.put(G,'newDay',{});location.reload()};
root.querySelector('[data-set]').onchange=e=>{S.newPerDay=+e.target.value;BT.put(G,'newPerDay',S.newPerDay);build();next()};
let queue=[],cur=null,shown=0,sessionT=performance.now(),reviewed=0;
function newToday(){const d=BT.get(G,'newDay',{});return d.day===BT.dayKey(Date.now())?d.n:0}
function build(){
  const now=Date.now(), due=W.filter(w=>deck[w[0]]&&deck[w[0]].due<=now), fresh=W.filter(w=>!deck[w[0]]).slice(0,Math.max(0,S.newPerDay-newToday()));
  queue=BT.shuffle(due).concat(fresh);stats();
}
function stats(){const now=Date.now();$('[data-due]').textContent=W.filter(w=>deck[w[0]]&&deck[w[0]].due<=now).length;$('[data-new]').textContent=newToday()+' / '+S.newPerDay;$('[data-learned]').textContent=Object.values(deck).filter(c=>c.reps>=2).length}
function next(){
  cur=queue.shift();grade.hidden=true;
  if(!cur){const n=W.filter(w=>deck[w[0]]).map(w=>deck[w[0]].due).filter(d=>d>Date.now()).sort((a,b)=>a-b)[0];
    if(reviewed){BT.log(G,{level:Object.values(deck).filter(c=>c.reps>=2).length,score:reviewed,secs:Math.round((performance.now()-sessionT)/1000)});reviewed=0;sessionT=performance.now()}
    card.innerHTML=`<div style="text-align:center;padding:40px 0"><h3 style="font-family:var(--display);font-weight:var(--display-weight);text-transform:uppercase;font-size:2.6rem;margin:0">All done for now</h3><p class="tr-note" style="margin-top:10px">${n?'Next review '+(n-Date.now()<DAY?'later today':'in '+Math.ceil((n-Date.now())/DAY)+' days')+'.':'Come back tomorrow for new words.'}</p><p style="margin-top:20px"><a class="tr-go ghost" href="/train">See your progress</a></p></div>`;return}
  const [w,pos,def,ex]=cur, isNew=!deck[w];
  card.innerHTML=`<p class="tr-note" style="margin:0 0 6px;text-transform:uppercase;letter-spacing:.14em;font-size:.72rem">${isNew?'New word':'Review'} · ${pos}</p>
   <h3 style="font-family:var(--display);font-weight:var(--display-weight);text-transform:uppercase;font-size:clamp(2.8rem,8vw,4.6rem);line-height:.9;margin:0 0 16px;color:var(--accent)">${w}</h3>
   <label class="tr-note" for="sent" style="display:block;margin-bottom:6px">${isNew?'Guess what it means, then use it in a sentence of your own:':'Say what it means in your own words, or use it in a sentence:'}</label>
   <textarea id="sent" rows="3" style="width:100%;background:var(--surface-2);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:12px;font:inherit;resize:vertical" placeholder="Type here (optional, but it's what makes words stick)"></textarea>
   <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><button class="tr-go" data-show type="button">Show meaning</button>${BT.canSpeak?'<button class="tr-go ghost" data-say type="button">Hear it</button>':''}</div>
   <div data-ans hidden style="margin-top:18px;padding:16px;border:1px solid var(--line);border-radius:12px;background:var(--surface-2)"><p style="margin:0 0 8px;font-size:1.15rem"><b>${def}</b></p><p style="margin:0;color:var(--muted)">“${ex}”</p>
   <p class="tr-note" style="margin-top:12px">Check your sentence: does it use the word with this meaning? Then rate how well you knew it.</p></div>`;
  card.querySelector('[data-show]').onclick=reveal;const sb=card.querySelector('[data-say]');if(sb)sb.onclick=()=>BT.say(w,{rate:.95});
  shown=performance.now();
}
function reveal(){card.querySelector('[data-ans]').hidden=false;card.querySelector('[data-show]').hidden=true;grade.hidden=false}
function rate(g){
  const w=cur[0],c=deck[w]||{iv:0,ease:2.5,reps:0,due:0},isNew=!deck[w];
  if(g===0){c.reps=0;c.iv=0;c.ease=Math.max(1.3,c.ease-.2);c.due=Date.now()+60e3;queue.splice(Math.min(3,queue.length),0,cur)}
  else{c.reps++;c.ease=Math.max(1.3,c.ease+[0,-.15,0,.15][g]);c.iv=c.reps===1?(g===3?3:1):c.reps===2?(g===1?3:6):Math.round(c.iv*c.ease*(g===1?.8:g===3?1.3:1));c.due=Date.now()+c.iv*DAY}
  deck[w]=c;BT.put(G,'deck',deck);reviewed++;
  if(isNew){BT.put(G,'newDay',{day:BT.dayKey(Date.now()),n:newToday()+1})}
  stats();next();
}
grade.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>rate(+b.dataset.g));
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;if(!grade.hidden&&'1234'.includes(e.key)){e.preventDefault();rate(+e.key-1)}
  else if((e.key===' '||e.key==='Enter')&&card.querySelector('[data-show]:not([hidden])')){e.preventDefault();reveal()}});
build();next();
})();
