/* Training hub: your stats across all trainers, saved on this device. */
(function(){
const L=BT.logs(), now=Date.now(), wk=now-7*864e5;
const mins=L.filter(l=>l.at>=wk).reduce((a,l)=>a+(l.secs||0),0)/60;
const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};
set('st-streak',BT.streak());set('st-week',Math.round(mins));set('st-sessions',L.length);set('st-total',Math.round(L.reduce((a,l)=>a+(l.secs||0),0)/60));
const unit={mot:v=>'speed '+v,rrt:v=>v+' premises',steps:v=>'level '+v,nback:v=>v+'-back',ewmt:v=>v+'-back',cct:v=>v+' s pace',words:v=>v+' learned',att:v=>v+' min',stop:v=>v+' ms'};
document.querySelectorAll('[data-game]').forEach(c=>{const g=c.dataset.game,mine=L.filter(l=>l.game===g),m=c.querySelector('.meta');if(!m)return;
  m.innerHTML=mine.length?`<span>Last: <b>${unit[g]?unit[g](mine[mine.length-1].level):mine[mine.length-1].level}</b></span><span>${mine.length} session${mine.length>1?'s':''}</span>`:'<span>Not tried yet</span><span>Start</span>'});
const tb=document.getElementById('st-log');
if(tb){const rows=L.slice(-15).reverse();tb.innerHTML=rows.length?rows.map(l=>`<tr><td>${new Date(l.at).toLocaleDateString(undefined,{day:'numeric',month:'short'})}</td><td>${BT.NAMES[l.game]||l.game}</td><td class="n">${unit[l.game]?unit[l.game](l.level):l.level}</td><td class="n">${l.score!=null?(l.game==='words'?l.score+' reviewed':l.score+'%'):'–'}</td><td class="n">${BT.fmt(l.secs||0)}</td></tr>`).join(''):'<tr><td colspan="5" class="tr-note">No sessions yet. Pick a trainer above to start.</td></tr>'}
// backup: copy / paste your record between devices
const out=document.getElementById('bk-out'),msg=document.getElementById('bk-msg');
document.getElementById('bk-copy')?.addEventListener('click',()=>{const all={};for(let k=0;k<localStorage.length;k++){const key=localStorage.key(k);if(key.startsWith('btb-train'))all[key]=localStorage.getItem(key)}const txt=JSON.stringify(all);out.value=txt;out.select();
  (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>msg.textContent='Copied. Paste it into this box on your other device and press Restore.',()=>msg.textContent='Select the text in the box and copy it.')});
document.getElementById('bk-load')?.addEventListener('click',()=>{try{const o=JSON.parse(out.value);let n=0;Object.keys(o).forEach(k=>{if(k.startsWith('btb-train')){localStorage.setItem(k,o[k]);n++}});msg.textContent=n?'Restored. Reloading…':'Nothing to restore in that text.';if(n)setTimeout(()=>location.reload(),600)}catch(e){msg.textContent="That text isn't a BTB backup."}});
})();
