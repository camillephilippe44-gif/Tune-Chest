/* Catalogue, onglet Mes morceaux / À apprendre (vCat) : filtres (OPT, FV), recherche, tri, regroupement. Étape 7 : code déplacé tel quel depuis la fin de js/legacy/07-catalogue.js, chargé juste après lui. */
const opts=(arr,cur,all)=>`<option value="">${all}</option>`+arr.map(x=>`<option ${x===cur?"selected":""}>${esc(x)}</option>`).join("");
const OPT=[["or","Origine"],["sty","Style"],["comp","Compositeur"],["lv","Niveau"],["pop","Notoriété"],["diff","Difficulté"],["n","Mesures"],["p","Parties"],["src","Source"]],FDEF={or:"",sty:"",comp:"",s:"",lv:"",pop:"",diff:"",n:"",p:"",src:"",g:"rhythm",o:"title"},FID={or:"for",sty:"fsty",comp:"fcomp",wip:"fwip",fin:"ffin",d:"fd",pop:"fpop",diff:"fdiff",s:"fs",lv:"flv",n:"fn",p:"fp",src:"fsrc",g:"fg",o:"fo"};
let FV=new Set(),fmenu=false;var FOPEN=false;try{FV=new Set(JSON.parse(localStorage.getItem(KEY+"_fv")||"[]"))}catch(e){}
const saveFV=()=>{try{localStorage.setItem(KEY+"_fv",JSON.stringify([...FV]))}catch(e){}};
function vCat(){const T=S.tunes,rs=[...new Set([...T.map(t=>t.rhythm),"march","slow air","mazurka"])].sort((a,b)=>rk(a)-rk(b)||a.localeCompare(b)),ks=[...new Set(T.map(t=>t.key))].sort(),bs=[...new Set(T.filter(t=>t.bars).map(t=>String(t.bars)))].sort((a,b)=>a-b),ps=[...new Set(T.filter(t=>t.parts).map(t=>String(t.parts)))].sort((a,b)=>a-b),ss=[...new Set(T.map(t=>t.src).filter(Boolean))].sort();
const sel=(id,inner)=>`<select id="${id}">${inner}</select>`,oo=(v,cur,lab)=>`<option value="${esc(v)}" ${String(cur)===String(v)?"selected":""}>${lab}</option>`,
O={or:()=>{const fr=[...new Set(S.tunes.map(t=>t.from).filter(Boolean))].sort((a,b)=>a.localeCompare(b));return sel("for",oo("",F.or,"Toutes origines")+oo("me",F.or,"👤 Ajoutés par moi (The Session, créés…)")+oo("oth",F.or,"👥 Importés d’autres musiciens")+fr.map(x=>oo("u:"+x,F.or,"👥 De "+esc(x))).join(""))},wip:()=>sel("fwip",oo("",F.wip,"Tout l’apprentissage")+oo("1",F.wip,"🔨 En cours")+oo("0",F.wip,"⏳ Pas commencé")),
diff:()=>sel("fdiff",oo("",F.diff,"Toute difficulté")+[1,2,3].map(n=>oo(n,F.diff,DIFL[n])).join("")+oo("0",F.diff,"Non renseignée")),
comp:()=>sel("fcomp",oo("",F.comp,"Tous compositeurs")+compList().map(x=>oo(x,F.comp,"✍ "+esc(x))).join("")+oo("__none",F.comp,"Compositeur non renseigné")),
sty:()=>sel("fsty",oo("",F.sty,"Tous styles")+styList().filter(x=>S.tunes.some(t=>hasSty(t,x))).map(x=>oo(x,F.sty,"🗺 "+esc(x))).join("")+oo("__none",F.sty,"Style non renseigné")),
pop:()=>sel("fpop",oo("",F.pop,"Toute notoriété")+[3,2,4,1].map(n=>oo(n,F.pop,POPL[n])).join("")+oo("0",F.pop,"Non renseignée")),
s:()=>tab==="learn"?"":sel("fs",oo("",F.s,"Tous les morceaux")+oo("learn",F.s,"📚 À apprendre")+oo("known",F.s,"Déjà connus")),
lv:()=>sel("flv",oo("",F.lv,"Tous niveaux")+[3,2,1,-1].map(n=>oo(n,F.lv,(LV[n]?LV[n]+" ":"")+NM[n])).join("")+oo("0",F.lv,"Pas de niveau")),
n:()=>sel("fn",oo("",F.n,"Toutes mesures")+bs.map(x=>oo(x,F.n,x+" mesures")).join("")),
p:()=>sel("fp",oo("",F.p,"Toutes parties")+ps.map(x=>oo(x,F.p,x+" parties")).join("")),
src:()=>sel("fsrc",oo("",F.src,"Toutes sources")+ss.map(x=>oo(x,F.src,esc(x))).join("")),
g:()=>sel("fg",[["rhythm","Grouper : rythme"],["added","Grouper : date d’ajout"],["diff","Grouper : difficulté"],["pop","Grouper : notoriété"],["sty","Grouper : style"],["comp","Grouper : compositeur"],["ctx","Grouper : répertoire"],["key","Grouper : tonalité"],["stars","Grouper : note"],["bars","Grouper : mesures"],["parts","Grouper : parties"],["src","Grouper : source"],["from","Grouper : origine"],["lvl","Grouper : niveau"],["","Sans groupe"]].map(([v,l])=>oo(v,F.g,l)).join("")),
o:()=>sel("fo",[["title","Tri : titre (A-Z)"],["added","Tri : ajoutés récemment d’abord"],["oldest","Tri : ajoutés il y a longtemps d’abord"],["stars","Tri : meilleure note"],["lvl","Tri : meilleur niveau"]].map(([v,l])=>oo(v,F.o,l)).join(""))};
const shown=OPT.filter(([k])=>FV.has(k)&&O[k]()),hid=OPT.filter(([k])=>!FV.has(k)&&O[k]());
const nAct=[F.r,F.k,F.d,F.fin,tab==="learn"?F.wip:"",...shown.map(([k])=>F[k])].filter(Boolean).length+(F.o!=="title"?1:0)+(F.g!=="rhythm"?1:0);
$("v").innerHTML=`<div class="srow"><span class="sq"><input id="q" placeholder="Rechercher un titre…" value="${esc(F.q)}" autocomplete="off"></span><button id="fopen" class="fbtn${FOPEN||nAct?" on":""}">⚙ Filtres${nAct?` <span class="nb">${nAct}</span>`:""} ${FOPEN?"▴":"▾"}</button></div>
<div class="fpan" id="fpan" ${FOPEN?"":"hidden"}><div class="row">${O.o()}</div>${tab==="learn"?`<div class="row">${O.wip()}</div>`:""}
<div class="row"><select id="fr">${opts(rs,F.r,"Tous rythmes")}</select><select id="fk">${opts(ks,F.k,"Toutes tonalités")}</select></div>
<div class="row">${sel("ffin",oo("",F.fin,"Versions : toutes")+oo("1",F.fin,"✓ Versions validées")+oo("0",F.fin,"Versions non validées"))}</div>
<div class="row">${O.g()}<select id="fd">${oo("",F.d,"Ajoutés : toutes dates")}${oo("1",F.d,"Aujourd’hui")}${oo("7",F.d,"7 derniers jours")}${oo("30",F.d,"30 derniers jours")}${oo("365",F.d,"12 derniers mois")}</select></div>
${shown.map(([k])=>`<div class="row frow">${O[k]()}<button class="x" data-frm="${k}" aria-label="✕">✕</button></div>`).join("")}
${hid.length?`<div class="row"><button id="fadd">＋ Ajouter un filtre</button></div>`:""}${fmenu&&hid.length?`<div class="fmenu">${hid.map(([k,l])=>`<button data-fadd="${k}">${l}</button>`).join("")}</div>`:""}
<div class="row"><button id="freset" title="Réinitialiser tous les filtres">↺ Tout réinitialiser</button></div></div>
${tab==="cat"&&(S.tunes.some(t=>t.draft)||F.dr==="1")?`<button id="fdr" class="${F.dr==="1"?"p":""}" style="width:100%;text-align:left;margin:0 0 6px;border-radius:12px">📝 Brouillons (${S.tunes.filter(t=>t.draft).length})${F.dr==="1"?" · touche pour revenir à tous les morceaux":" · morceaux en cours d’écriture"}</button>`:""}<div class="lbar"><span class="mut" id="lcnt" style="font-size:var(--fs-m,13.5px)"></span><button id="fsel" class="lnk${SELM?" on":""}" title="Sélectionner plusieurs morceaux">${SELM?"✓ Terminer":"☑ Sélectionner"}</button></div>
<div id="list"></div>`;$("fopen").onclick=()=>{FOPEN=!FOPEN;vCat()};if($("fdr"))$("fdr").onclick=()=>{F.dr=F.dr==="1"?"":"1";open=null;vCat()};
$("q").oninput=e=>{F.q=e.target.value;list()};$("fr").onchange=e=>{F.r=e.target.value;list()};$("fk").onchange=e=>{F.k=e.target.value;list()};
Object.entries(FID).forEach(([k,id])=>{const e=$(id);if(e)e.onchange=ev=>{F[k]=ev.target.value;list()}});
$("fsel").onclick=()=>{SELM=!SELM;SEL.clear();$("fsel").classList.toggle("on",SELM);$("fsel").textContent=SELM?"✓ Terminer":"☑ Sélectionner";list();selBar()};
$("freset").onclick=()=>{F={...F,or:"",q:"",r:"",k:"",s:"",n:"",p:"",src:"",lv:"",d:"",pop:"",diff:"",wip:"",fin:"",sty:"",comp:"",g:"rhythm",o:"title"};fmenu=false;vCat();note("Filtres réinitialisés.")};
if($("fadd"))$("fadd").onclick=()=>{fmenu=!fmenu;vCat()};
document.querySelectorAll("[data-fadd]").forEach(b=>b.onclick=()=>{FV.add(b.dataset.fadd);fmenu=false;saveFV();vCat()});
document.querySelectorAll("[data-frm]").forEach(b=>b.onclick=()=>{const k=b.dataset.frm;FV.delete(k);F[k]=FDEF[k];saveFV();vCat()});
list()}

var LZ=new Set(),LFR={};
const LNKP=[["YouTube","▶️",q=>"https://www.youtube.com/results?search_query="+encodeURIComponent(q),"youtube.com"],["Spotify","🟢",q=>"https://open.spotify.com/search/"+encodeURIComponent(q),"spotify.com"],["Deezer","🟣",q=>"https://www.deezer.com/search/"+encodeURIComponent(q),"deezer.com"],["Apple Music","🍎",q=>"https://music.apple.com/search?term="+encodeURIComponent(q),"music.apple.com"],["SoundCloud","🟠",q=>"https://soundcloud.com/search?q="+encodeURIComponent(q),"soundcloud.com"],["Bandcamp","🔵",q=>"https://bandcamp.com/search?q="+encodeURIComponent(q),"bandcamp.com"],["Benoît Volant","▶️",(q,t)=>"https://www.youtube.com/@benfiddle/search?query="+encodeURIComponent(t?fixT(t.title):q),"youtube.com","chaîne YouTube"],["Fergal Scahill","▶️",(q,t)=>"https://www.youtube.com/@fergalscahill/search?query="+encodeURIComponent(t?fixT(t.title):q),"youtube.com","chaîne YouTube"]];
const ICOD={"YouTube":"youtube.com","Spotify":"spotify.com","Deezer":"deezer.com","Apple Music":"music.apple.com","SoundCloud":"soundcloud.com","Bandcamp":"bandcamp.com","The Session":"thesession.org","Tidal":"tidal.com","Qobuz":"qobuz.com"};
const icoH=(dom,em)=>dom?`<img class="pico" alt="" src="https://icons.duckduckgo.com/ip3/${esc(dom)}.ico" data-em="${esc(em||"🔗")}" onerror="this.replaceWith(document.createTextNode(this.dataset.em))">`:esc(em||"🔗");
