/* ===== Synchronisation entre appareils par QR codes animés ===== */
const SYNC={CH:400};
function loadLib(url,test){return new Promise((ok,ko)=>{if(test()){ok();return}const s=document.createElement("script");s.src=url;s.onload=()=>test()?ok():ko(new Error("bibliothèque invalide"));s.onerror=()=>ko(new Error("pas de connexion internet"));document.head.appendChild(s)})}
const LIBQ=()=>loadLib("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js",()=>window.qrcode),LIBS=()=>loadLib("https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js",()=>window.jsQR);
function u8b64(u){let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}
function b64u8(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
async function strm(u8,C){const x=new C("gzip"),w=x.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(x.readable).arrayBuffer())}
SYNC.data=()=>({app:"tune-chest",v:2,tunes:S.tunes.map(t=>({id:String(t.id),title:t.title,ot:t.ot||undefined,rhythm:t.rhythm,key:t.key,parts:t.parts||0,bars:t.bars||0,src:t.src||"",sty:t.sty||"",kl:t.kl?1:0,comp:t.comp||"",grid:t.grid||null,galt:t.galt||[],alts:t.alts||[],vlbl:t.vlbl||"",from:t.from||"",links:t.links||[],abc:t.abc||"",stars:t.stars||0,lvl:t.lvl||0,pop:t.pop||0,diff:t.diff||0,wip:!!t.wip,note:t.note||"",hist:t.hist||"",added:t.added||0,learn:!!t.learn,ctx:t.ctx||[]})),sets:S.sets.map(z=>({name:z.name,cat:setCat(z),ids:z.ids.map(String),ctx:z.ctx||[],tr:z.tr||undefined,num:z.num||undefined}))});
SYNC.pack=async function(o){const raw=new TextEncoder().encode(JSON.stringify(o));let z=1,d;try{d=await strm(raw,CompressionStream)}catch(e){z=0;d=raw}const b=u8b64(d),sid=Math.random().toString(36).slice(2,6),n=Math.ceil(b.length/SYNC.CH),fr=[];for(let i=0;i<n;i++)fr.push("TC|"+sid+"|"+i+"|"+n+"|"+z+"|"+b.slice(i*SYNC.CH,(i+1)*SYNC.CH));return fr};
SYNC.Rx=function(){this.sid=null;this.n=0;this.z=1;this.p=new Map()};
SYNC.Rx.prototype.feed=function(t){const m=/^TC\|(\w+)\|(\d+)\|(\d+)\|([01])\|([A-Za-z0-9+\/=]*)$/.exec(String(t));if(!m)return false;if(m[1]!==this.sid){this.sid=m[1];this.n=+m[3];this.z=+m[4];this.p=new Map()}this.p.set(+m[2],m[5]);return true};
SYNC.Rx.prototype.done=function(){return this.n>0&&this.p.size===this.n};
SYNC.Rx.prototype.result=async function(){let b="";for(let i=0;i<this.n;i++)b+=this.p.get(i);let u=b64u8(b);if(this.z)u=await strm(u,DecompressionStream);return JSON.parse(new TextDecoder().decode(u))};
function syncModal(html){const old=document.getElementById("symod");if(old)old.remove();const m=document.createElement("div");m.id="symod";m.style.cssText="position:fixed;inset:0;z-index:80;background:var(--bg);color:var(--fg);overflow:auto;padding:calc(var(--st) + 12px) 12px calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box";m.innerHTML=html;document.body.appendChild(m);return m}
async function syncSend(){const m=syncModal('<div class="row" style="align-items:center;margin-top:0"><b style="flex:1 1 auto">📤 Envoyer vers un autre appareil</b><button id="syx" style="flex:none">✕ Fermer</button></div><p class="mut" id="sym">Préparation…</p><div style="text-align:center"><canvas id="syc" style="width:min(94vw,70vh);image-rendering:pixelated;background:#fff"></canvas></div><div class="row" style="align-items:center"><button id="syp" style="flex:none">⏸ Pause</button><label class="mut" style="flex:1 1 auto">Vitesse <input type="range" id="syf" min="2" max="10" value="5" style="width:60%"></label></div><p class="mut">Sur l’autre appareil : onglet « Importer · Exporter · Comparer » → « 📷 Recevoir par QR code ». Mets la luminosité au maximum et tiens les deux appareils face à face jusqu’à la fin.</p>');
let timer=0,wl=null,paused=false;const close=()=>{clearInterval(timer);try{wl&&wl.release()}catch(e){}m.remove()};m.querySelector("#syx").onclick=close;
try{await LIBQ()}catch(e){m.querySelector("#sym").textContent="Impossible de charger le générateur de QR code ("+e.message+"). Connecte-toi à internet une fois puis réessaie.";return}
try{wl=await navigator.wakeLock.request("screen")}catch(e){}
let fr;try{fr=await SYNC.pack(SYNC.data())}catch(e){m.querySelector("#sym").textContent="Erreur de préparation.";return}
const cv=m.querySelector("#syc"),cx=cv.getContext("2d");let i=0,cyc=1;
const draw=()=>{const f=fr[i];const q=qrcode(0,"M");q.addData(f);q.make();const n=q.getModuleCount(),cell=Math.max(2,Math.floor(720/(n+8))),W=cell*(n+8);if(cv.width!==W){cv.width=W;cv.height=W}cx.fillStyle="#fff";cx.fillRect(0,0,W,W);cx.fillStyle="#000";for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))cx.fillRect((c+4)*cell,(r+4)*cell,cell,cell);m.querySelector("#sym").textContent="Image "+(i+1)+" / "+fr.length+" · tour "+cyc+" · "+S.tunes.length+" morceaux, "+S.sets.length+" suites";i++;if(i>=fr.length){i=0;cyc++}};
const start=()=>{clearInterval(timer);timer=setInterval(()=>{if(!paused)draw()},1000/+m.querySelector("#syf").value)};
m.querySelector("#syf").oninput=start;m.querySelector("#syp").onclick=e=>{paused=!paused;e.target.textContent=paused?"▶ Reprendre":"⏸ Pause"};draw();start()}
async function syncRecv(){const m=syncModal('<div class="row" style="align-items:center;margin-top:0"><b style="flex:1 1 auto">📷 Recevoir par QR code</b><button id="syx" style="flex:none">✕ Annuler</button></div><p class="mut" id="sym">Ouverture de la caméra…</p><video id="syv" playsinline muted style="width:100%;max-height:55vh;background:#000;border-radius:8px"></video><progress id="syb" max="1" value="0" style="width:100%"></progress><p class="mut">Sur l’autre appareil : « 📤 Afficher le QR code ». Cadre bien le QR code et garde la caméra dessus jusqu’à 100 %. Tu peux partir en milieu de cycle : les images manquantes reviendront.</p><canvas id="syc" style="display:none"></canvas>');
let timer=0,stream=null;const close=()=>{clearInterval(timer);try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}m.remove()};m.querySelector("#syx").onclick=close;
try{await LIBS()}catch(e){m.querySelector("#sym").textContent="Impossible de charger le lecteur de QR code ("+e.message+"). Connecte-toi à internet une fois puis réessaie.";return}
try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}},audio:false})}catch(e){m.querySelector("#sym").textContent="Caméra refusée ou indisponible.";return}
const v=m.querySelector("#syv"),cv=m.querySelector("#syc"),cx=cv.getContext("2d",{willReadFrequently:true}),rx=new SYNC.Rx();v.srcObject=stream;try{await v.play()}catch(e){}m.querySelector("#sym").textContent="Vise le QR code de l’autre appareil…";let busy=false;
timer=setInterval(async()=>{if(busy||v.readyState<2||!v.videoWidth)return;busy=true;try{const sc=Math.min(1,900/v.videoWidth),w=Math.round(v.videoWidth*sc),h=Math.round(v.videoHeight*sc);cv.width=w;cv.height=h;cx.drawImage(v,0,0,w,h);const im=cx.getImageData(0,0,w,h),c=jsQR(im.data,w,h,{inversionAttempts:"dontInvert"});
if(c&&rx.feed(c.data)){m.querySelector("#syb").value=rx.p.size/rx.n;m.querySelector("#sym").textContent=rx.p.size+" / "+rx.n+" images reçues ("+Math.round(100*rx.p.size/rx.n)+" %)";
if(rx.done()){clearInterval(timer);let o;try{o=await rx.result()}catch(e){m.querySelector("#sym").textContent="Données illisibles, recommence.";return}close();if(!o||o.app!=="tune-chest"||!Array.isArray(o.tunes)){note("Données non reconnues.");return}if(await cfm("Reçu : "+o.tunes.length+" morceaux et "+(o.sets||[]).length+" suites. Ajouter à cet appareil ce qui manque ?"))importCatalogue(o)}}}catch(e){}busy=false},110)}

document.addEventListener("visibilitychange",()=>{if(!document.hidden)return;try{stopA()}catch(e){}try{if(RC.cd)recCancel();else if(RC.mr&&RC.mr.state==="recording"){RC.discard=true;recStop()}}catch(e){}try{if(!(RC.mr&&RC.mr.state==="recording"))recRelease()}catch(e){}});
window.addEventListener("pagehide",()=>{try{stopA()}catch(e){}});
function drSave(d){try{localStorage.setItem(KEY+"_draft",JSON.stringify(d))}catch(e){}}
function drGet(){try{return JSON.parse(localStorage.getItem(KEY+"_draft")||"null")}catch(e){return null}}
function drDel(){try{localStorage.removeItem(KEY+"_draft")}catch(e){}}
function drCard(){const d=drGet();if(!d||!d.abc)return"";return `<div class="card" style="border-color:#c85a0f"><b>📝 Partition en cours, non enregistrée</b><p class="mut">« ${esc(d.title||"Sans titre")} » · modifiée le ${esc(new Date(d.ts||Date.now()).toLocaleString("fr-FR"))}</p><div class="row"><button class="p" data-dr="open">Reprendre</button><button data-dr="del">Supprimer</button></div></div>`}
function drResume(d){if(d.k==="tune"){const t=find(d.tid);if(!t){note("Le morceau d’origine n’existe plus.");drDel();show();return}openFix(null,{title:t.title,abc:d.abc,dk:"tune",tid:t.id,resume:true,onSave:abc=>{t.abc=abc;Object.assign(t,stats(abc));save();show();note("Partition corrigée.")}});return}
const ti=d.title||"Sans titre";openFix(null,{title:ti,abc:d.abc,dk:d.k==="rec"?"rec":"new",resume:true,onSave:abc=>{const n=parse(abc);if(!n.length){note("Partition invalide.");return}const t=n[0];t.title=fixT(ti);t.added=Date.now();t.draft=1;S.tunes.push(t);save();nav();RC.tx=false;note("📝 « "+t.title+" » est enregistré en brouillon.");toast("📝 Brouillon enregistré",t.title+" · Mes morceaux → Brouillons",true)}})}
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-dr]");if(!b)return;const d=drGet();if(b.dataset.dr==="del"){if(await cfm("Supprimer ce brouillon ?")){drDel();show()}return}if(d)drResume(d)});
/* ===== Échanges : lien, presse-papier, répertoire de groupe ===== */
const TCQ={};
TCQ.enc=async o=>{const raw=new TextEncoder().encode(JSON.stringify(o));let z=1,d;try{d=await strm(raw,CompressionStream)}catch(e){z=0;d=raw}return"TCQ"+z+":"+u8b64(d).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
TCQ.dec=async code=>{const m=/TCQ([01]):([A-Za-z0-9_-]+)/.exec(code);if(!m)return null;let b=m[2].replace(/-/g,"+").replace(/_/g,"/");while(b.length%4)b+="=";let u=b64u8(b);if(m[1]==="1")u=await strm(u,DecompressionStream);return JSON.parse(new TextDecoder().decode(u))};
TCQ.link=code=>location.origin+location.pathname+"#tc="+code;
async function tcqAsk(o){if(!o||o.app!=="tune-chest"||!Array.isArray(o.tunes)){note("Données non reconnues.");return}const ns=(o.sets||[]).length;if(await cfm("Reçu : "+o.tunes.length+" morceau"+(o.tunes.length>1?"x":"")+(ns?" et "+ns+" suite"+(ns>1?"s":""):"")+". Les ajouter à ton catalogue ?"))importCatalogue(o)}
async function impAny(t){t=String(t||"");const m=/TCQ[01]:[A-Za-z0-9_-]+/.exec(t);if(m){let o=null;try{o=await TCQ.dec(m[0])}catch(e){}tcqAsk(o);return}
const ab=/#abo=([^\s]+)/.exec(t);if(ab){let u="";try{u=decodeURIComponent(ab[1])}catch(e){}if(u){aboAsk(u);return}}
try{const r=t.replace(/[“”]/g,'"'),a0=r.indexOf("{"),a1=r.lastIndexOf("}"),o=JSON.parse(r.slice(a0,a1+1));if(o&&o.app==="tune-chest"&&Array.isArray(o.tunes)){tcqAsk(o);return}}catch(e){}
note("Rien à importer dans le presse-papier : copie d’abord le lien ou le message reçu.")}
const isStand=()=>!!(navigator.standalone||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches));
async function hashCheck(){const h=location.hash||"";if(!h)return;let m=/^#tc=(TCQ[01]:[A-Za-z0-9_-]+)/.exec(h);
if(m){try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}const code=m[1];let o=null;try{o=await TCQ.dec(code)}catch(e){}if(!o){note("Lien illisible ou incomplet.");return}
if(isStand()){tcqAsk(o);return}
const md=document.createElement("div");md.style.cssText="position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box";
md.innerHTML='<div style="background:var(--bg);color:var(--fg);max-width:420px;width:100%;border-radius:14px;padding:16px"><b>📥 Morceaux reçus</b><p class="mut">'+o.tunes.length+' morceau'+(o.tunes.length>1?"x":"")+((o.sets||[]).length?" et "+o.sets.length+" suite"+(o.sets.length>1?"s":""):"")+'.</p><p class="mut">Si tu utilises l’appli installée sur ton écran d’accueil : touche « Copier », ouvre l’appli puis touche 📥 en haut. Sinon, importe ici.</p><div class="row"><button class="p" id="lkcp">📋 Copier</button><button id="lkim">Importer ici</button></div><div class="row"><button id="lkx">Fermer</button></div></div>';
document.body.appendChild(md);md.querySelector("#lkx").onclick=()=>md.remove();md.querySelector("#lkim").onclick=()=>{md.remove();tcqAsk(o)};
md.querySelector("#lkcp").onclick=async()=>{try{await navigator.clipboard.writeText(code);note("Copié : ouvre l’appli et touche 📥.")}catch(e){note("Copie impossible.")}};return}
m=/^#abo=(.+)$/.exec(h);if(m){try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}let u="";try{u=decodeURIComponent(m[1])}catch(e){}if(u)aboAsk(u)}}
const aboGet=()=>{try{return JSON.parse(localStorage.getItem(KEY+"_abo")||"null")}catch(e){return null}},aboSave=a=>{try{a?localStorage.setItem(KEY+"_abo",JSON.stringify(a)):localStorage.removeItem(KEY+"_abo")}catch(e){}};
const hsh=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return t.length+":"+(h>>>0).toString(36)};
async function aboFetch(url){try{const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw new Error("HTTP "+r.status);const t=await r.text();let o;try{o=JSON.parse(t)}catch(e){throw new Error("fichier illisible")}if(!o||o.app!=="tune-chest"||!Array.isArray(o.tunes))throw new Error("format inconnu");return{o,h:hsh(t)}}catch(e){note("Impossible de récupérer le répertoire ("+(e&&e.message||e)+"). Vérifie la connexion et l’adresse.");return null}}
async function aboRun(url,first){const r=await aboFetch(url);if(!r)return;const a=aboGet()||{url};a.url=url;a.h=r.h;a.c=Date.now();aboSave(a);importCatalogue(r.o);if($("abocard"))vAbo()}
async function aboAsk(url){if(await cfm("S’abonner au répertoire de groupe ?\n"+url+"\n\nTu pourras le mettre à jour d’un seul toucher."))aboRun(url,true)}
async function aboCheck(){const a=aboGet();if(!a||Date.now()-(a.c||0)<6*36e5)return;try{const r=await fetch(a.url,{cache:"no-store"});if(!r.ok)return;const t=await r.text(),h=hsh(t);if(a.h&&a.h!==h)note("📡 Le répertoire du groupe a été mis à jour : onglet « Importer », bouton « Mettre à jour ».");if(!a.h)a.h=h;a.c=Date.now();aboSave(a)}catch(e){}}
function vAbo(){const el=$("abocard");if(!el)return;const a=aboGet(),L=ctxList(),def=new URL("groupe.json",location.href).href;
el.innerHTML=`<div class="card"><b>📡 Répertoire de groupe</b><p class="mut">Un musicien publie son répertoire à une adresse web ; les autres s’y abonnent et se mettent à jour d’un seul toucher.</p>`+(a?`<p class="mut">Abonné à : <span style="word-break:break-all">${esc(a.url)}</span></p><div class="row"><button class="p" id="abu">🔄 Mettre à jour</button><button id="abx">Se désabonner</button></div>`:`<div class="row"><input id="abin" placeholder="Adresse du répertoire (https://…)" autocapitalize="none" autocorrect="off" spellcheck="false"></div><div class="row"><button class="p" id="abs">S’abonner</button><button id="abd">Adresse du groupe</button></div>`)+
`<details><summary>📤 Publier mon répertoire</summary><p class="mut">1) Exporte le fichier. 2) Fais-le publier à l’adresse ci-dessous. 3) Envoie le lien d’abonnement à tes amis.</p><div class="row"><select id="abc"><option value="">Tout (sauf « à apprendre »)</option>${L.map(c=>`<option>${esc(c)}</option>`).join("")}</select></div><div class="row"><button id="abe">📤 Exporter le fichier</button></div><div class="row"><input id="abp" value="${esc(def)}" autocapitalize="none" autocorrect="off" spellcheck="false"></div><div class="row"><button id="abl">🔗 Envoyer le lien d’abonnement</button></div></details></div>`;
const g=i=>$(i);if(g("abu"))g("abu").onclick=()=>aboRun(a.url);if(g("abx"))g("abx").onclick=async ()=>{if(await cfm("Se désabonner ? Les morceaux déjà ajoutés restent dans ton catalogue.")){aboSave(null);vAbo()}};
if(g("abd"))g("abd").onclick=()=>{g("abin").value=def};if(g("abs"))g("abs").onclick=()=>{const u=(g("abin").value||"").trim();if(!/^https?:\/\//.test(u)){note("Adresse invalide (https://…).");return}aboRun(u,true)};
g("abe").onclick=async()=>{const c=g("abc").value,o=SYNC.data(),keep=new Set(S.tunes.filter(t=>!t.learn&&(!c||(t.ctx||[]).includes(c))).map(t=>String(t.id)));o.tunes=o.tunes.filter(t=>keep.has(String(t.id)));o.sets=o.sets.filter(z=>(!c||(z.ctx||[]).includes(c))&&z.ids.every(i=>keep.has(String(i))));o.name=c||"Répertoire";
if(!o.tunes.length){note("Aucun morceau à exporter pour ce choix.");return}const ok=await saveFile("groupe.json",JSON.stringify(o));note(ok===false?"Export impossible.":o.tunes.length+" morceaux exportés : fichier « groupe.json ».")};
g("abl").onclick=async()=>{const u=(g("abp").value||"").trim();if(!/^https?:\/\//.test(u)){note("Adresse de publication invalide.");return}const lk=location.origin+location.pathname+"#abo="+encodeURIComponent(u),msg="ReelMate : rejoins le répertoire de groupe. Touche le lien pour t’abonner :\n"+lk;try{if(navigator.share){await navigator.share({text:msg});return}}catch(e){if(e&&e.name==="AbortError")return}try{await navigator.clipboard.writeText(msg);note("Lien copié.")}catch(e){note("Copie impossible.")}}}
window.addEventListener("hashchange",hashCheck);setTimeout(()=>{hashCheck();aboCheck()},700);

/* ===== Céilí : programmes de bal (figures à remplir) ===== */
const KSETS=[
["Caledonian (Clare)",[["reel",128],["reel",96],["reel",192],["jig",224],["reel",192],["hornpipe",160]]],
["Long Caledonian",[["reel",72],["reel",48],["reel",88],["jig",152],["reel",104],["hornpipe",176]]],
["Kilrush Caledonian",[["reel",80],["reel",64],["reel",136],["reel",112],["jig",136],["hornpipe",160]]],
["Clare Lancers",[["reel",160],["reel",192],["reel",144],["reel",192],["reel",192]]],
["Ballyvourney Jig Set (figures 1 à 5)",[["slide",88],["slide",104],["slide",104],["slide",136],["slide",120]]],
["Connemara Reel Set (3 premières figures)",[["reel",160],["reel",192],["reel",184]]],
["Doire Cholm Cille",[["reel",128],["reel",160],["reel",144],["jig",104],["hornpipe",152]]],
["Donegal",[["jig",88],["polka",144],["jig",144],["polka",240],["reel",152]]],
["Fermanagh",[["polka",112],["polka",168],["reel",128],["hornpipe",112]]],
["Sligo",[["reel",248],["jig",192],["polka",120],["hornpipe",112]]],
["Knocknaboule",[["slide",104],["slide",136],["slide",168],["polka",104],["hornpipe",160]]],
["Kiltimagh",[["jig",64],["jig",88],["reel",72],["polka",96]]],
["Antrim Square (2 premières figures)",[["reel",144],["jig",136]]],
["Ballycroy",[["jig",224],["polka",184]]],
["Foxhunter",[["reel",208],["hornpipe",184],["polka",136],["jig",152]]],
["Victoria Jig",[["jig",192],["jig",224],["jig",280],["jig",288],["jig",272]]],
["East Mayo",[["reel",232],["jig",264],["polka",192]]],
["East Galway Reel (version courte)",[["reel",56],["reel",72],["reel",88]]],
["Meelick Polka (4 premières figures)",[["polka",152],["polka",112],["polka",280],["polka",216]]],
["South Kerry (3 premières figures)",[["polka",88],["jig",152],["polka",104]]],
["Tory Island (4 premières figures)",[["slide",88],["polka",120],["polka",152],["polka",216]]],
["Brandon / Cloghane (4 premières figures)",[["polka",96],["polka",160],["polka",192],["polka",192]]],
["Skirdagh (2 premières figures)",[["jig",208],["polka",136]]]
];
const KRH=["reel","jig","slide","hornpipe","polka","slip jig","waltz","mazurka","march","barndance"];
let KL={cur:-1,st:-1,all:false,pk:null};
const KS=()=>{const a=S.kelly||(S.kelly=[]);a.forEach(e=>{if(e.figs&&!e.sets){e.sets=[{name:e.name,figs:e.figs}];delete e.figs}});return a};
const isK=t=>!!(t&&t.kl);
const rhOk=(fr,r)=>fr===r||(fr==="slide"&&r==="jig")||(fr==="jig"&&(r==="slide"||r==="single jig"))||(fr==="reel"&&r==="single reel");
const kBars=it=>{const t=find(it.id);return t&&t.bars?t.bars*(it.k||1):0};
const kTot=f=>f.items.reduce((a,it)=>a+kBars(it),0);
const kAll=()=>KL.all||!S.tunes.some(isK);
const kPool=(f,all)=>S.tunes.filter(t=>t.abc&&!t.learn&&t.bars>0&&rhOk(f.r,t.rhythm)&&(all||isK(t)));
const kSh=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function kSolve(f,used,all){
const pool=kPool(f,all).filter(t=>!used.has(norm(t.title))),N=f.bars,by={};
kSh(pool).forEach(t=>(by[t.bars]??=[]).push(t));
const vals=Object.keys(by).map(Number);if(!vals.length)return null;
let best=null,cnt=0;const minM=N>=64?2:1;
const rec=(rem,list,uv)=>{
if(cnt++>40000)return true;
if(list.length>=minM){const d=Math.abs(rem);if(!best||d<best.d)best={d,list:list.slice()};if(rem===0)return true}
if(list.length>=4)return false;
for(const v of kSh(vals)){if(by[v].length-(uv[v]||0)<1)continue;
for(const k of [...kSh([2,3]),4,1]){if(v*k>rem+8)continue;uv[v]=(uv[v]||0)+1;list.push([v,k]);if(rec(rem-v*k,list,uv))return true;list.pop();uv[v]--}}
return false};
rec(N,[],{});if(!best)return null;
const tk={};return{d:best.d,items:best.list.map(([v,k])=>{tk[v]=tk[v]||0;return{id:by[v][tk[v]++].id,k}})}}
function kFillFig(p,fi,ev){
const f=p.figs[fi],used=new Set();
((ev&&ev.sets)||[p]).forEach(q=>q.figs.forEach(g=>{if(g!==f)g.items.forEach(it=>{const t=find(it.id);if(t)used.add(norm(t.title))})}));
const r=kSolve(f,used,kAll())||kSolve(f,new Set(),kAll());
if(!r){f.items=[];return false}
f.items=r.items;return r.d===0}
function kPlayBtn(b,abcs){if(b.dataset.pl==="1"){stopA();return}if(!abcs.length){note("Pas de partition à lire.");return}b.dataset.l=b.textContent;play(abcs);b.textContent="■ Stop";b.dataset.pl="1"}
function kNew(name){const p={id:Date.now(),name:name,sets:[],t:Date.now()};KS().push(p);save();KL.cur=KS().length-1;KL.st=-1;return p}
const kSetNew=(ev,v)=>{const sp=v===""?null:KSETS[+v];ev.sets.push({name:sp?sp[0]:"Set "+(ev.sets.length+1),figs:(sp?sp[1]:[["reel",128]]).map(([r,b])=>({r,bars:b,items:[]}))});save()};
const kEvStat=ev=>{const F=ev.sets.flatMap(q=>q.figs);return{n:F.length,T:F.reduce((a,f)=>a+f.bars,0),ok:F.filter(f=>f.items.length&&kTot(f)===f.bars).length}};
function vCéilí(){
if(shAll().length&&!SHBUSY)shSyncAll();const L=KS();if(KL.cur>=L.length)KL.cur=-1;
if(KL.cur>=0){KL.st>=0?kProg():kEve();return}
const nK=S.tunes.filter(isK).length;
$("v").innerHTML=`<div class="card"><b>💃 Programmes Céilí</b><p class="mut">Un programme = une soirée : plusieurs sets, chaque set étant une suite de figures (rythme + nombre de mesures). Chaque figure se remplit avec des morceaux dont les mesures tombent juste. <b>${nK}</b> morceau${nK>1?"x":""} tagué${nK>1?"s":""} « Céilí »${nK?"":" — pour taguer un morceau : Mes morceaux → ouvrir le morceau → Style / origine → Céilí"}.</p></div>
<div class="card"><b>＋ Nouveau programme</b><div class="row"><input id="kpn" placeholder="Nom (ex. Bal du 14 février)" style="flex:1 1 auto"><button class="p" id="kpc">Créer</button></div></div>`+
L.map((p,i)=>{const z=kEvStat(p);return`<div class="card"><div class="t">${p.sh?"👥 ":""}${esc(p.name)}</div>${p.sh&&p.sh.by?`<div class="mut" style="font-size:var(--fs-s,12.5px)">Partagé · modifié par ${esc(p.sh.by)} ${shAgo(p.sh.at)}</div>`:""}<span class="tag">${p.sets.length} set${p.sets.length>1?"s":""}</span><span class="tag">${z.n} figures</span><span class="tag">${z.T} mes.</span><span class="tag">${z.ok}/${z.n} remplies</span><div class="row"><button class="p" data-ko="${i}">Ouvrir</button><button data-kd="${i}">Supprimer</button></div></div>`}).join("");
$("kpc").onclick=()=>{kNew($("kpn").value.trim()||"Programme "+(KS().length+1));kEve()};
$("v").onclick=async e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.ko!==undefined){KL.cur=+b.dataset.ko;KL.st=-1;kEve()}else if(b.dataset.kd!==undefined){if(KS()[+b.dataset.kd]&&KS()[+b.dataset.kd].sh){note("Programme partagé : ouvre-le, touche « Membres » puis « Quitter ce partage » (ou « Arrêter le partage »), avant de le supprimer.");return}if(await cfm("Supprimer ce programme ?")){KS().splice(+b.dataset.kd,1);save();vCéilí()}}}}
function kEve(){
const ev=KS()[KL.cur];if(!ev){KL.cur=-1;vCéilí();return}
const z=kEvStat(ev),nK=S.tunes.filter(isK).length;
const scard=(q,i)=>{const T=q.figs.reduce((a,f)=>a+f.bars,0),ok=q.figs.filter(f=>f.items.length&&kTot(f)===f.bars).length;return`<div class="card"><div class="t">${i+1}. ${esc(q.name)}</div><span class="tag">${q.figs.length} figures</span><span class="tag">${T} mes.</span><span class="tag">${ok}/${q.figs.length} remplies</span><div class="mut" style="font-size:var(--fs-m,13.5px)">${q.figs.map(f=>f.r+" "+f.bars).join(" · ")}</div><div class="row"><button class="p" data-kso="${i}">Ouvrir</button><button data-ksr="${i}">🎲</button><button data-ksm="${i}:-1">↑</button><button data-ksm="${i}:1">↓</button><button data-ksx="${i}">Supprimer</button></div></div>`};
$("v").innerHTML=`<div class="row"><button data-kb="1">← Programmes</button></div>${shBar(ev)}<div class="card"><input id="kpn2" value="${esc(ev.name)}" style="width:100%;font-weight:700"><div class="mut">${ev.sets.length} set${ev.sets.length>1?"s":""} · ${z.n} figures · ${z.T} mesures · ${z.ok}/${z.n} remplies${nK?"":" · aucun morceau tagué Céilí : tous tes morceaux du bon rythme sont utilisés"}</div><label class="mut" style="display:block;margin:6px 0"><input type="checkbox" id="kall" ${KL.all?"checked":""}> Inclure aussi les morceaux non tagués Céilí</label><div class="row"><button class="p" data-kra="1">🎲 Tout remplir au hasard</button><button class="tg" data-kpa="1">▶ Tout écouter</button></div><div class="row"><button data-kfs="1">⛶ Plein écran</button><button data-kex="1">📄 Exporter (page interactive)</button><button data-ksh="1">📤 Partager</button></div></div>`+ev.sets.map(scard).join("")+`<div class="card"><b>＋ Ajouter un set</b><div class="row"><select id="kps" style="flex:1 1 auto"><option value="">Set vide</option>${KSETS.map((q,i)=>`<option value="${i}">${esc(q[0])}</option>`).join("")}</select><button class="p" id="ksa">Ajouter</button></div></div>`;
$("kpn2").onchange=e=>{ev.name=e.target.value.trim()||ev.name;save()};{const g=$("shgo");if(g)g.onclick=async()=>{g.disabled=true;try{if(await shStart(ev)){kEve();shMembers(ev,kEve)}}catch(x){note(cErr(x))}g.disabled=false};const mb=$("shmem");if(mb)mb.onclick=()=>shMembers(ev,()=>{KL.cur=KS().indexOf(ev);if(KL.cur<0){vCéilí()}else kEve()})}
$("kall").onchange=e=>{KL.all=e.target.checked};
$("ksa").onclick=()=>{kSetNew(ev,$("kps").value);kEve()};
const abcsOf=q=>q.figs.flatMap(f=>f.items.map(it=>find(it.id)).filter(t=>t&&t.abc).map(t=>t.abc));
$("v").onclick=async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
if(d.kb){stopA();KL.cur=-1;vCéilí();return}
if(d.kso){KL.st=+d.kso;kProg();return}
if(d.ksr){const q=ev.sets[+d.ksr];q.figs.forEach(f=>{f.items=[]});let bad=0;q.figs.forEach((f,i)=>{if(!kFillFig(q,i,ev))bad++});save();kEve();note(bad?bad+" figure"+(bad>1?"s":"")+" sans combinaison exacte (voir ⚠).":"Set rempli !");return}
if(d.ksm){const[i,s2]=d.ksm.split(":").map(Number),j=i+s2;if(j<0||j>=ev.sets.length)return;[ev.sets[i],ev.sets[j]]=[ev.sets[j],ev.sets[i]];save();kEve();return}
if(d.ksx){if(await cfm("Supprimer ce set ?")){ev.sets.splice(+d.ksx,1);save();kEve()}return}
if(d.kra){let bad=0;ev.sets.forEach(q=>q.figs.forEach(f=>{f.items=[]}));ev.sets.forEach(q=>q.figs.forEach((f,i)=>{if(!kFillFig(q,i,ev))bad++}));save();kEve();note(bad?bad+" figure"+(bad>1?"s":"")+" sans combinaison exacte (voir ⚠).":"Programme rempli !");return}
if(d.kpa){kPlayBtn(b,ev.sets.flatMap(abcsOf));return}
if(d.kfs){kFull(ev);return}
if(d.kex){kExport(ev);return}
if(d.ksh){kShare(ev);return}}}
function kShare(ev){const fg=ev.sets.flatMap(q=>q.figs.map((f,i)=>({q,f,i}))).filter(x=>x.f.items.length),tn=[...new Set(fg.flatMap(x=>x.f.items.map(it=>String(it.id))))].map(find).filter(Boolean);if(!tn.length){note("Programme vide.");return}shareTunes(tn,fg.map(x=>({name:ev.name+(ev.sets.length>1||x.q.name!==ev.name?" · "+x.q.name:"")+" · Fig. "+(x.i+1)+" ("+x.f.r+", "+x.f.bars+" mes.)",ids:x.f.items.map(it=>String(it.id)),ctx:[]})),ev.name)}
function kProg(){
const ev=KS()[KL.cur],p=ev&&ev.sets[KL.st];if(!p){KL.st=-1;vCéilí();return}
const nK=S.tunes.filter(isK).length;
const fcard=(f,fi)=>{const st=f.bars-kTot(f),tag=!f.items.length?`<span class="tag">vide</span>`:st===0?`<span class="tag" style="background:#2e7d32;color:#fff">✓ ${f.bars}/${f.bars}</span>`:`<span class="tag" style="background:#c62828;color:#fff">⚠ ${kTot(f)}/${f.bars} (${st>0?"reste "+st:"dépasse de "+(-st)})</span>`;
return`<div class="card" style="--rc:${rhC(f.r)}"><div class="row" style="align-items:center;gap:6px"><b style="flex:none">Fig. ${fi+1}</b><select data-fr="${fi}" style="flex:1 1 auto">${KRH.map(r=>`<option ${r===f.r?"selected":""}>${r}</option>`).join("")}</select><input type="number" inputmode="numeric" min="8" max="600" step="8" data-fb="${fi}" value="${f.bars}" style="width:72px"><span class="mut" style="flex:none">mes.</span></div><div style="margin:4px 0">${tag}</div>`+
f.items.map((it,ii)=>{const t=find(it.id);if(!t)return"";return`<div class="row" style="align-items:center;gap:6px;margin:3px 0"><button class="tg" data-kp="${fi}:${ii}" style="flex:none;padding:3px 9px">▶</button><span style="flex:1 1 0;min-width:0;font-size:var(--fs-l,15px)"><b>${esc(fixT(t.title))}</b><br><span class="mut" style="font-size:var(--fs-s,12.5px)">${esc(t.key)} · ${t.bars} mes.${isK(t)?" · 💃":""}</span></span><button data-kk="${fi}:${ii}:-1" style="flex:none;padding:3px 9px">−</button><span style="flex:none">×${it.k}</span><button data-kk="${fi}:${ii}:1" style="flex:none;padding:3px 9px">+</button><button data-kx="${fi}:${ii}" style="flex:none;padding:3px 9px">✕</button></div>`}).join("")+
`<div class="row"><button data-ka="${fi}">＋ Morceau</button><button data-kr="${fi}">🎲 Hasard</button><button class="tg" data-kl="${fi}">▶ Figure</button><button data-kc="${fi}">Vider</button><button data-kf="${fi}">🗑</button></div></div>`};
$("v").innerHTML=`<div class="row"><button data-kb="1">← ${esc(ev.name)}</button></div><div class="card"><input id="kpn2" value="${esc(p.name)}" style="width:100%;font-weight:700"><div class="mut">${p.figs.length} figures · ${p.figs.reduce((a,f)=>a+f.bars,0)} mesures${nK?"":" · aucun morceau tagué Céilí : tous tes morceaux du bon rythme sont utilisés"}</div><label class="mut" style="display:block;margin:6px 0"><input type="checkbox" id="kall" ${KL.all?"checked":""}> Inclure aussi les morceaux non tagués Céilí</label><div class="row"><button class="p" data-kra="1">🎲 Tout remplir au hasard</button><button class="tg" data-kpa="1">▶ Tout écouter</button></div><div class="row"><button data-kfs="1">⛶ Plein écran</button><button data-kex="1">📄 Exporter (page interactive)</button><button data-ksh="1">📤 Partager</button></div></div>`+p.figs.map(fcard).join("")+`<div class="row"><button data-kaf="1">＋ Ajouter une figure</button></div>`;
const re=()=>{save();kProg()};
$("kpn2").onchange=e=>{p.name=e.target.value.trim()||p.name;save()};
$("kall").onchange=e=>{KL.all=e.target.checked;kProg()};
$("v").onchange=e=>{const t=e.target;if(t.dataset.fr!==undefined){p.figs[+t.dataset.fr].r=t.value;re()}else if(t.dataset.fb!==undefined){p.figs[+t.dataset.fb].bars=Math.max(1,+t.value||8);re()}};
$("v").onclick=async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
if(d.kb){stopA();KL.st=-1;kEve();return}
if(d.kk){const[fi,ii,s]=d.kk.split(":").map(Number),it=p.figs[fi].items[ii];it.k=Math.max(1,Math.min(8,(it.k||1)+s));re();return}
if(d.kx){const[fi,ii]=d.kx.split(":").map(Number);p.figs[fi].items.splice(ii,1);re();return}
if(d.kc){p.figs[+d.kc].items=[];re();return}
if(d.kf){if(await cfm("Supprimer cette figure ?")){p.figs.splice(+d.kf,1);re()}return}
if(d.kaf){p.figs.push({r:"reel",bars:128,items:[]});re();return}
if(d.kr){const ok=kFillFig(p,+d.kr,ev);re();note(ok?"Figure remplie, mesures exactes.":"Pas de combinaison exacte avec tes morceaux : la plus proche est proposée (ajoute des morceaux de la bonne longueur).");return}
if(d.kra){let bad=0;p.figs.forEach((f,i)=>{f.items=[]});p.figs.forEach((f,i)=>{if(!kFillFig(p,i,ev))bad++});re();note(bad?bad+" figure"+(bad>1?"s":"")+" sans combinaison exacte (voir ⚠).":"Set rempli !");return}
if(d.ka){kPick(p,+d.ka,re);return}
if(d.kp){const[fi,ii]=d.kp.split(":").map(Number),t=find(p.figs[fi].items[ii].id);kPlayBtn(b,t&&t.abc?[t.abc]:[]);return}
if(d.kl){const f=p.figs[+d.kl];kPlayBtn(b,f.items.map(it=>find(it.id)).filter(t=>t&&t.abc).map(t=>t.abc));return}
if(d.kpa){kPlayBtn(b,p.figs.flatMap(f=>f.items.map(it=>find(it.id)).filter(t=>t&&t.abc).map(t=>t.abc)));return}
if(d.kfs){kFull({name:p.name,sets:[p]});return}
if(d.kex){kExport({name:p.name,sets:[p]});return}
if(d.ksh){kShare({name:p.name,sets:[p]});return}}}
function kPick(p,fi,done){
const f=p.figs[fi],old=document.getElementById("klmod");if(old)old.remove();
const m=document.createElement("div");m.id="klmod";m.style.cssText="position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding-top:var(--st);box-sizing:border-box";document.body.appendChild(m);
let q="",kf="",bf="";
const draw=()=>{const rem=f.bars-kTot(f),inF=new Set(f.items.map(it=>String(it.id))),all=KL.all||!S.tunes.some(isK)||!!q;
const L0=kPool(f,all).filter(t=>!inF.has(String(t.id))&&(!q||tq(t.title,q))),kKs=[...new Set(L0.map(t=>t.key))].sort(),kBs=[...new Set(L0.map(t=>t.bars))].sort((a,b)=>a-b);if(kf&&!kKs.includes(kf))kf="";if(bf&&!kBs.map(String).includes(bf))bf="";let L=L0.filter(t=>(!kf||t.key===kf)&&(!bf||String(t.bars)===bf));
const fit=t=>[1,2,3,4].find(k=>t.bars*k===rem)||0;
L.sort((a,b)=>(fit(b)>0)-(fit(a)>0)||isK(b)-isK(a)||a.title.localeCompare(b.title));
m.innerHTML=`<div style="background:var(--bg);color:var(--fg);width:100%;max-width:720px;max-height:85%;overflow:auto;border-radius:14px 14px 0 0;padding:14px;box-sizing:border-box"><div class="row" style="align-items:center"><b style="flex:1 1 auto">Fig. ${fi+1} · ${esc(f.r)} · reste ${rem} mes.</b><button id="kcl" class="xb" aria-label="Fermer" title="Fermer (Échap)">✕</button></div><input id="kq" placeholder="Rechercher un titre" value="${esc(q)}" style="width:100%;margin:6px 0"><div class="row"><select id="kfk" style="flex:1 1 0"><option value="">Toutes tonalités</option>${kKs.map(k=>`<option ${k===kf?"selected":""}>${esc(k)}</option>`).join("")}</select><select id="kfb" style="flex:1 1 0"><option value="">Toutes mesures</option>${kBs.map(b=>`<option value="${b}" ${String(b)===bf?"selected":""}>${b} mesures</option>`).join("")}</select></div>`+
(L.slice(0,60).map(t=>{const k=fit(t)||(rem>0?Math.max(1,Math.min(4,Math.round(rem/t.bars))):1);return`<div class="row" style="align-items:center;gap:6px;margin:3px 0"><span style="flex:1 1 0;min-width:0;font-size:var(--fs-l,15px)"><b>${esc(fixT(t.title))}</b><br><span class="mut" style="font-size:var(--fs-s,12.5px)">${esc(t.key)} · ${t.bars} mes.${isK(t)?" · 💃":""}${fit(t)?" · ✓ complète la figure":""}</span></span><button data-kadd="${t.id}:${k}" style="flex:none">＋ ×${k}</button></div>`}).join("")||`<p class="mut">Aucun morceau ${esc(f.r)} avec des mesures connues${all?"":" marqué « jouable en céilí » (coche « Inclure aussi les non tagués » dans le programme ou cherche un titre)"}.</p>`)+`</div>`;
m.querySelector("#kcl").onclick=()=>{m.remove();done()};
const qi=m.querySelector("#kq");qi.oninput=()=>{q=qi.value;const pos=q.length;draw();const n=m.querySelector("#kq");n.focus();n.setSelectionRange(pos,pos)};m.querySelector("#kfk").onchange=e=>{kf=e.target.value;draw()};m.querySelector("#kfb").onchange=e=>{bf=e.target.value;draw()};
m.querySelectorAll("[data-kadd]").forEach(b=>b.onclick=()=>{const[id,k]=b.dataset.kadd.split(":");f.items.push({id:isNaN(+id)?id:(S.tunes.find(t=>String(t.id)===id)||{}).id,k:+k});save();draw()})};
m.onclick=e=>{if(e.target===m){m.remove();done()}};draw()}
function kFull(ev){
const old=document.getElementById("klfs");if(old)old.remove();
const m=document.createElement("div");m.id="klfs";m.style.cssText="position:fixed;inset:0;z-index:95;background:var(--bg);color:var(--fg);overflow:auto;padding:calc(var(--st) + 56px) 18px 30px;box-sizing:border-box";
const one=ev.sets.length===1&&ev.sets[0].name===ev.name;
m.innerHTML=`<button id="kfx" class="xb" aria-label="Fermer" title="Fermer (Échap)" style="position:fixed;top:calc(var(--st) + 8px);right:12px;z-index:2">✕</button><h2 style="margin:0 0 10px">${esc(ev.name)}</h2>`+ev.sets.map((q,si)=>(one?"":`<h3 style="margin:22px 0 2px;color:var(--ac)">${si+1}. ${esc(q.name)}</h3>`)+q.figs.map((f,i)=>`<h4 style="margin:12px 0 4px">Figure ${i+1} · ${esc(f.r)} · ${f.bars} mes.</h4>`+f.items.map(it=>{const t=find(it.id);return t?`<div style="font-size:20px;margin:4px 0">${esc(fixT(t.title))} <span class="mut" style="font-size:var(--fs-l,15px)">${esc(t.key)} · ×${it.k}</span></div>`:""}).join("")).join("")).join("");
document.body.appendChild(m);m.querySelector("#kfx").onclick=()=>m.remove()}
function kPage(){const D=JSON.parse(document.getElementById("d").textContent),R=document.getElementById("r");
D.sets.forEach((q,si)=>{if(D.sets.length>1||q.name!==D.name){const h=document.createElement("h2");h.textContent=(si+1)+". "+q.name;h.className="s";R.appendChild(h)}
q.figs.forEach((f,fi)=>{const h=document.createElement("h3");h.textContent="Figure "+(fi+1)+" · "+f.r+" · "+f.bars+" mesures";R.appendChild(h);
f.items.forEach((it,ii)=>{const c=document.createElement("div");c.className="c";const b=document.createElement("button");b.textContent="▶ "+it.title+" ("+it.key+", "+it.bars+" mes. × "+it.k+")";const sc=document.createElement("div"),au=document.createElement("div");au.id="a"+si+"_"+fi+"_"+ii;c.appendChild(b);c.appendChild(au);c.appendChild(sc);R.appendChild(c);let done=false;
b.onclick=()=>{if(!done){done=true;const vis=RAbc(sc,it.abc,{responsive:"resize"})[0];try{if(ABCJS.synth.supportsAudio()){const sy=new ABCJS.synth.SynthController();sy.load("#"+au.id,null,{displayPlay:true,displayProgress:true});sy.setTune(vis,false).catch(function(){})}}catch(e){}}else{const hid=sc.style.display==="none";sc.style.display=au.style.display=hid?"":"none"}}})})})}
async function kExport(p){
const D={name:p.name,sets:p.sets.map(q=>({name:q.name,figs:q.figs.map(f=>({r:f.r,bars:f.bars,items:f.items.map(it=>{const t=find(it.id);return t?{title:t.title,key:t.key,bars:t.bars,k:it.k,abc:t.abc||""}:null}).filter(Boolean)}))}))};
const js=JSON.stringify(D).replace(/</g,"\\u003c"),title=esc(p.name);
const html='<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>body{font:16px system-ui,sans-serif;max-width:760px;margin:0 auto;padding:14px;color:#222}h1{margin:0 0 6px}h2.s{margin:26px 0 4px;font-size:22px;color:#8a6d00}h3{margin:16px 0 6px;font-size:17px;border-bottom:2px solid #c9a227}.c{margin:6px 0}button{font:inherit;padding:8px 12px;border-radius:8px;border:1px solid #aaa;background:#f4f4f4;text-align:left;width:100%}@media print{button{border:0;background:none;padding:2px 0}}</style></head><body><h1>'+title+'</h1><p style="color:#666">Touche un morceau pour voir la partition et l’écouter.</p><div id="r"></div><script id="d" type="application/json">'+js+'<\/script><script src="https://cdn.jsdelivr.net/npm/abcjs@6.2.3/dist/abcjs-basic-min.js"><\/script><script>('+kPage.toString()+')()<\/script></body></html>';
const nm=(p.name.replace(/[^\p{L}\p{N} ._-]/gu,"").trim()||"Programme Céilí")+".html",f=new File([html],nm,{type:"text/html"});
try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e&&e.name==="AbortError")return}
const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=nm;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},4000);note("Page exportée : "+nm)}

