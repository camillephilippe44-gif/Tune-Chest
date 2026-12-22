/* ===== 3.03 : carte morceau unifiée (même présentation que « Ajouter un morceau ») ===== */
const FINB='<span class="tci tcv" title="Version validée" role="img" aria-label="Version validée"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7"/></svg></span>';
function tcHead(t,o){o=o||{};const k=o.k||"a";let g=0;try{g=gAll(t).filter(gFull).length}catch(e){}
const ic=(t.fin?FINB:"")+(t.priv?`<span class="tci" title="Privé : non visible par les autres musiciens">🔒</span>`:"")+(g?`<span class="tci" title="Grille d’accords" style="color:#2e9e5b">🎸</span>`:"")+(t.learn&&o.lt!==false&&tab!=="learn"?`<span class="tci" title="À apprendre">📚</span>`:"");
const meta=[esc(t.rhythm&&t.rhythm!=="?"?t.rhythm:"rythme ?"),esc(keyLbl(t)),t.bars?t.bars+" mes.":"",t.alts&&t.alts.length?(t.alts.length+1)+" versions":"",t.learn&&t.wip?"🔨 en cours":"",t.lvl>0?`<span class="st">${LV[t.lvl]}</span>`:"",t.stars?`<span class="st">${"★".repeat(t.stars)}</span>`:""].filter(Boolean).join(" · ");
return`<div class="tcr">${t.abc?`<button class="p tg tcp" data-${k}="qp" data-l="▶" aria-label="Écouter">▶</button>`:`<span class="tcp tcp0" title="Pas encore de partition">♪</span>`}<div class="tcx"><div class="tct">${o.pre||""}${esc(fixT(t.title))}${ic}</div>${t.comp?`<div class="tcm">${cpH(t).trim()}</div>`:""}<div class="tcm">${meta}</div></div>${o.right||""}</div>`}
function p4Lazy(root,get){if(!root)return;get=get||(id=>{const t=find(id);return t&&t.abc?pAbc(t,vAbc(t)):""});const els=[...root.querySelectorAll("[data-p4]:not([data-done])")];
const rend=el=>{if(el.dataset.done)return;el.dataset.done=1;const a=get(el.dataset.p4);if(!a){el.remove();return}try{RAbc(el,first4(a),{responsive:"resize",paddingtop:2,paddingbottom:2,paddingleft:2,paddingright:2,wrap:{minSpacing:1.8,maxSpacing:2.7,preferredMeasuresPerLine:4}})}catch(x){}requestAnimationFrame(()=>{el.style.minHeight="0"})};
if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){io.unobserve(en.target);rend(en.target)}}),{rootMargin:"500px"});els.forEach(e=>io.observe(e))}else els.slice(0,40).forEach(rend)}
var TRX=new Set(),TRT={};
function tRow(t,o){o=o||{};const id=String(t.id),x=TRX.has(id);
return`<div class="card tc" data-tr="${esc(id)}" style="--rc:${rhC(t.rhythm)}">${tcHead(t,{k:"tra",pre:o.pre,right:(o.right||"")+(t.abc?`<button class="tcb${x?" p":""}" data-tra="pv" aria-label="Partition entière" title="Partition entière">${x?"▴":"👁"}</button>`:"")})}${t.abc?(x?`<div class="score" id="trs_${esc(id)}"></div><div class="row tctl tplay"><button class="p tg" data-tra="play" data-l="▶ Écouter">▶ Écouter</button><label class="mut">♩ <b class="bv">${BPM}</b> <input type="range" data-tra="bpm" min="60" max="300" value="${BPM}" aria-label="Tempo"></label></div>`:`<div class="score tc4" data-p4="${esc(id)}"></div>`):""}${o.after||""}</div>`}
function trRender(root){if(!root)return;p4Lazy(root);root.querySelectorAll('[id^="trs_"]').forEach(el=>{const id=el.id.slice(4),t=find(id);if(!t||!t.abc)return;try{const tn=RAbc(el,pAbc(t,vAbc(t)),{responsive:"resize",add_classes:true})[0];prep(tn);TRT[id]=tn}catch(e){}});
if(!root.dataset.trb){root.dataset.trb=1;root.addEventListener("input",e=>{if(e.target.dataset&&e.target.dataset.tra==="bpm")setBpm(e.target.value)})}}
function trClick(e,redo){const c=e.target.closest("[data-tr]");if(!c)return false;const t=find(c.dataset.tr);if(!t)return false;const b=e.target.closest("[data-tra]"),a=b?b.dataset.tra:(e.target.closest(".tcx")||(e.target.closest(".tc4")&&!e.target.closest(".abcsw"))?"pv":"");if(!a)return false;if(a==="bpm")return true;
e.stopPropagation();if(a==="qp"){if(b.dataset.pl==="1"){stopA();return true}stopA();play([pAbc(t,vAbc(t))]);b.textContent="■";b.dataset.pl="1"}
else if(a==="pv"){if(!t.abc)return true;const id=String(t.id);TRX.has(id)?TRX.delete(id):TRX.add(id);stopA();redo()}
else if(a==="play"){if(b.dataset.pl==="1"){stopA();return true}const r=c.querySelector('[data-tra="bpm"]');if(r)setBpm(r.value);stopA();play([pAbc(t,vAbc(t))],TRT[String(t.id)]);b.textContent="■ Stop";b.dataset.pl="1"}return true}

/* iPhone : pas de zoom automatique quand on touche un champ de texte (le zoom à deux doigts reste possible) */
(function(){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);if(!ios)return;const m=document.querySelector('meta[name=viewport]');if(m)m.setAttribute("content","width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover")})();

/* (amis : déplacé dans js/features/friends/friends.js) */

document.addEventListener("click",e=>{const sc=e.target.closest('[id^="p4_"]');if(!sc||e.target.closest(".abcsw"))return;const card=sc.closest(".card");const b=card&&card.querySelector('[data-ra="pv"]');if(b)b.click()});
