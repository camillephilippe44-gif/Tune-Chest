/* Profils : plusieurs répertoires sur un appareil (loadS, mkProfile, switchProf, openProf), photo recadrée (cropPhoto, pickPhoto). Étape 7 : code déplacé tel quel depuis js/legacy/12-comptes-communaute.js, chargé juste après lui. */
/* ===== profils ===== */
const av=(p,s)=>p&&p.photo?`<img alt="" src="${p.photo}" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover;flex:none">`:`<span style="display:inline-flex;width:${s}px;height:${s}px;border-radius:50%;background:var(--bd);align-items:center;justify-content:center;font-size:${Math.round(s*.5)}px;flex:none">👤</span>`;
async function toCanvas(file){let bm;try{bm=await createImageBitmap(file,{imageOrientation:"from-image"})}catch(e){bm=await new Promise((ok,ko)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=ko;im.src=URL.createObjectURL(file)})}
const w=bm.width||bm.naturalWidth,hh=bm.height||bm.naturalHeight,k=Math.min(1,1200/Math.max(w,hh)),c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(hh*k);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);return c}
function cropPhoto(file){return new Promise(async res=>{let src;try{src=await toCanvas(file)}catch(e){res(null);return}
const V=260,base=V/Math.min(src.width,src.height);let z=1,ox=0,oy=0;
const m=document.createElement("div");m.style.cssText="position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px";
m.innerHTML=`<div style="background:var(--bg);color:var(--fg);border-radius:16px;padding:16px;width:100%;max-width:340px;text-align:center"><b>Recadrer la photo</b><p class="mut" style="margin:4px 0 10px">Fais glisser la photo, et zoome avec le curseur ou avec deux doigts.</p>
<div id="cv" style="width:${V}px;height:${V}px;margin:0 auto;border-radius:50%;overflow:hidden;position:relative;touch-action:none;background:#000;outline:3px solid var(--ac)"></div>
<input id="cz" type="range" min="1" max="4" step="0.01" value="1" style="width:100%;margin:14px 0 8px"><div class="row"><button id="cno">Annuler</button><button class="p" id="cok">Valider</button></div></div>`;
document.body.appendChild(m);const cv=m.querySelector("#cv");src.style.cssText="position:absolute;left:0;top:0;transform-origin:0 0;max-width:none";cv.appendChild(src);
const clamp=()=>{const W=src.width*base*z,H=src.height*base*z;ox=Math.min(0,Math.max(V-W,ox));oy=Math.min(0,Math.max(V-H,oy))},
apply=()=>{clamp();src.style.width=src.width*base*z+"px";src.style.height=src.height*base*z+"px";src.style.transform="translate("+ox+"px,"+oy+"px)"},
zoomTo=(nz,cx,cy)=>{nz=Math.min(4,Math.max(1,nz));const f=nz/z;ox=cx-(cx-ox)*f;oy=cy-(cy-oy)*f;z=nz;m.querySelector("#cz").value=z;apply()};
ox=(V-src.width*base)/2;oy=(V-src.height*base)/2;apply();
const P=new Map();let pd=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);pd=0};
cv.onpointermove=e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId),n=[e.clientX,e.clientY];
if(P.size===1){ox+=n[0]-o[0];oy+=n[1]-o[1];P.set(e.pointerId,n);apply()}
else if(P.size===2){P.set(e.pointerId,n);const [p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pd)zoomTo(z*d/pd,V/2,V/2);pd=d}};
cv.onpointerup=cv.onpointercancel=e=>{P.delete(e.pointerId);pd=0};
m.querySelector("#cz").oninput=e=>zoomTo(+e.target.value,V/2,V/2);
m.querySelector("#cno").onclick=()=>{m.remove();res(null)};
m.querySelector("#cok").onclick=()=>{const s=base*z,c=document.createElement("canvas");c.width=c.height=128;c.getContext("2d").drawImage(src,-ox/s,-oy/s,V/s,V/s,0,0,128,128);m.remove();res(c.toDataURL("image/jpeg",.85))}})}
function pickPhoto(id,cb){const i=document.createElement("input");i.type="file";i.accept="image/*";i.style.display="none";document.body.appendChild(i);
i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return;try{const d=await cropPhoto(f);if(!d)return;const p=PR.list.find(x=>x.id===id);p.photo=d;savePR();cb();try{if(p.id===PR.cur&&pUid(p)&&pUid(p)===(cGet()||{}).uid)avSet(d).catch(()=>{})}catch(e){}}catch(e){note("Photo illisible.")}};i.click()}
function loadS(id){if(id===PR.cur)return S;try{const o=JSON.parse(localStorage.getItem(pkOf(id))||"null");if(o&&Array.isArray(o.tunes))return{tunes:o.tunes,sets:o.sets||[],ctx:o.ctx||[]}}catch(e){}return{tunes:[],sets:[]}}
function mkProfile(name,tunes){const id="p"+Date.now().toString(36)+Math.floor(Math.random()*99),now=Date.now();
const T=tunes.map((t,i)=>({...t,id:now+i+Math.random(),stars:0,lvl:0,learn:false,added:now}));
try{localStorage.setItem(pkOf(id),JSON.stringify({tunes:T,sets:[]}))}catch(e){note("Stockage plein : profil non créé.");return null}
PR.list.push({id,name});savePR();return id}
function switchProf(id){if(id===PR.cur)return;save();PR.cur=id;savePR();location.reload()}
const profLbl=()=>{const p=PR.list.find(x=>x.id===PR.cur),b=$("prof");b.style.display="inline-flex";b.style.alignItems="center";b.style.gap="6px";b.innerHTML=(p&&p.photo?av(p,22):"👤")+`<span style="overflow:hidden;text-overflow:ellipsis">${esc(p?p.name:"Moi")}</span>`+(p&&p.acct?`<span style="font-size:var(--fs-xs,11.5px)">🔑</span>`:"")};
const acEm=id=>{try{const c=JSON.parse(localStorage.getItem(CK0+"_p_"+id)||"null");return c&&!c.dead?c.email||"":""}catch(e){return""}};
function openProf(){const m=document.createElement("div");m.style.cssText="position:fixed;inset:0;z-index:96;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;padding-top:calc(var(--st) + 8px);box-sizing:border-box";
const close=()=>m.remove();m.onclick=e=>{if(e.target===m)close()};document.body.appendChild(m);let OPN=null;
const draw=()=>{const opt=(sel)=>PR.list.map(p=>`<option value="${esc(p.id)}" ${p.id===sel?"selected":""}>${esc(p.name)}</option>`).join("");
const sub=p=>{const n=loadS(p.id).tunes.length;return n+" morceau"+(n>1?"x":"")+" · "+(p.id==="main"?"ton compte":p.acct?"🔑 son propre compte"+(acEm(p.id)?" ("+esc(acEm(p.id))+")":" (pas encore connecté)"):"utilise ton compte")};
m.innerHTML=`<div id="profmod" style="background:var(--bg);color:var(--fg);width:100%;max-width:560px;max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;border-radius:20px 20px 0 0;padding:0 14px calc(20px + env(safe-area-inset-bottom,0px));box-sizing:border-box;box-shadow:0 -8px 30px rgba(0,0,0,.3)"><div class="stg-h"><b>👥 Profils</b><button id="prfx" class="xb" aria-label="Fermer" title="Fermer (Échap)">✕</button></div>
<p class="mut" style="font-size:var(--fs-m,13.5px);margin:2px 6px 0">Chaque profil a son propre catalogue, ses suites et ses notes. Touche un profil pour passer dessus, ou sa photo pour la changer.</p>
<div class="stg-l">Sur cet appareil</div><div class="stg-g">${PR.list.map(p=>{const on=p.id===PR.cur;return`<div class="stg-r prow"><button data-ph="${esc(p.id)}" aria-label="Changer la photo" class="pph">${av(p,44)}<span class="pcam">📷</span></button><button data-sw="${esc(p.id)}" class="pnm"><b>${esc(p.name)}</b><small>${sub(p)}</small></button>${on?`<span class="pon">Actif</span>`:""}<button data-mo="${esc(p.id)}" class="pmo ${OPN===p.id?"on":""}" aria-label="Options">⋯</button></div>${OPN===p.id?`<div class="popt"><button data-rn="${esc(p.id)}">✏️ Renommer</button>${p.id==="main"?"":p.acct?`<button data-ac="${esc(p.id)}">↩️ Revenir sous mon compte</button>`:`<button data-ac="${esc(p.id)}">🔑 Lui donner son propre compte</button>`}<button data-dl="${esc(p.id)}" class="pdl">🗑 Supprimer</button></div>`:""}`}).join("")}</div>
<div class="stg-l">Nouveau profil</div><div class="stg-g"><div class="stg-r"><i>＋</i><input id="pn" placeholder="Prénom ou nom du profil" style="flex:1 1 auto;min-width:0;margin:0"><button class="p" id="pc" style="flex:none;margin:0">Créer</button></div></div>
</div>`;
m.querySelectorAll("[data-mo]").forEach(b=>b.onclick=()=>{OPN=OPN===b.dataset.mo?null:b.dataset.mo;draw()});
m.querySelector("#prfx").onclick=close;
m.querySelectorAll("[data-ph]").forEach(b=>b.onclick=()=>pickPhoto(b.dataset.ph,()=>{profLbl();draw()}));
m.querySelectorAll("[data-sw]").forEach(b=>b.onclick=()=>switchProf(b.dataset.sw));
m.querySelectorAll("[data-ac]").forEach(b=>b.onclick=async ()=>{const id=b.dataset.ac,p=PR.list.find(x=>x.id===id);if(!p)return;if(!p.acct){if(!await cfm("Donner à « "+p.name+" » son propre compte ReelMate ?\n\nCe profil apparaîtra comme un musicien à part entière (catalogue visible, messages, sessions…), avec sa propre adresse email. Tu passeras de l’un à l’autre en changeant de profil, sur ce même téléphone.\n\nSon catalogue ne sera plus sauvegardé dans ton compte, mais dans le sien."))return;p.acct=true;savePR();if(await cfm("Passer sur le profil « "+p.name+" » maintenant pour créer son compte ?")){if(id===PR.cur)location.reload();else switchProf(id);return}if(id===PR.cur){location.reload();return}draw();return}
if(!await cfm("Remettre « "+p.name+" » sous ton compte ?\n\nSon compte en ligne n’est pas supprimé, mais il sera déconnecté de ce téléphone. Son catalogue sera de nouveau sauvegardé avec le tien."))return;delete p.acct;try{localStorage.removeItem(CK0+"_p_"+id);localStorage.removeItem(KEY+"_syncbase_p_"+id)}catch(e){}savePR();if(id===PR.cur){location.reload();return}draw()});
m.querySelectorAll("[data-rn]").forEach(b=>b.onclick=async ()=>{const p=PR.list.find(x=>x.id===b.dataset.rn),n=await ask("Nouveau nom du profil ?",p.name);if(n&&n.trim()){p.name=n.trim();savePR();profLbl();draw()}});
m.querySelectorAll("[data-dl]").forEach(b=>b.onclick=async ()=>{const id=b.dataset.dl,p=PR.list.find(x=>x.id===id);if(PR.list.length<2){note("Il faut garder au moins un profil.");return}
if(!await cfm("Supprimer le profil « "+p.name+" » et tout son catalogue ? (action définitive)"))return;
try{localStorage.removeItem(pkOf(id));localStorage.removeItem(CK0+"_p_"+id);localStorage.removeItem(KEY+"_syncbase_p_"+id)}catch(e){}PR.list=PR.list.filter(x=>x.id!==id);if(PR.cur===id){PR.cur=PR.list[0].id;savePR();location.reload();return}savePR();draw()});
m.querySelector("#pc").onclick=()=>{const n=m.querySelector("#pn").value.trim();if(!n){note("Donne un nom au profil.");return}const id=mkProfile(n,[]);if(id){toast("Profil créé",n);draw()}}};
draw()}
