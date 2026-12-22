/* Suites, outils partagés (aussi par Groupe, Enseignement, catalogue) : catégorie et nom d’une suite (autoCat, setName), début d’un morceau (first4), transitions entre morceaux (endSplit, trSp, withEnd, trBlue), accompagnement d’une suite (gAccSet), aperçu (setPrev). Étape 7 : code déplacé tel quel depuis js/legacy/10 ; chargé après js/features/grids/. */
const autoCat=ids=>{const r=new Set(ids.map(id=>find(id)?.rhythm).filter(Boolean));if(r.size===2&&r.has("reel")&&r.has("single reel"))return"reel";return r.size===1?[...r][0]:"medley"};
function setCat(s){return autoCat(s.ids)}
const catLbl=c=>c==="medley"?"Medley":c==="?"?"Rythme non précisé":c;
const setName=ids=>ids.map(id=>find(id)?.title).filter(Boolean).join(" / ");
const barsOf=ids=>ids.reduce((a,id)=>a+(find(id)?.bars||0),0);
let SF={q:"",g:"cat",o:"name",c:""},OS=new Set(),XS=new Set(),OSG=new Set();
function first4(abc,NM){NM=NM||4;const L=abc.replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));if(ki<0)return abc;
const hd=l=>(L.slice(0,ki+1).find(x=>x.startsWith(l+":"))||"").trim();
let body=L.slice(ki+1).map(l=>l.replace(/%.*$/,"")).filter(l=>!/^[A-Za-z]:/.test(l)).join(" ").replace(/\s+/g," ");
const ch=body.split("|"),ln=ch.map(c=>c.replace(/[\s:]/g,"").length).filter(x=>x>1).sort((a,b)=>a-b),med=ln[ln.length>>1]||8;
const notes=ch.map(c=>/[A-Ga-gz]/.test(c));const fi=notes.indexOf(true);let n=0,end=ch.length;
const skip=fi>=0&&notes.filter(Boolean).length>2&&ch[fi].replace(/[\s:]/g,"").length<.65*med;
for(let i=0;i<ch.length;i++){if(notes[i]&&!(skip&&i===fi)){n++;if(n===NM){end=i+1;break}}}
const out=ch.slice(0,end).join("|").replace(/\s+$/,"")+"|]";
return["X:1",hd("M"),hd("L"),hd("K"),out].filter(Boolean).join("\n")}
let TO=new Set();
/* (grilles d’accords : déplacé dans js/features/grids/manage.js) */
function endSplit(abc){const L=String(abc||"").replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));if(ki<0)return null;let li=-1;for(let i=L.length-1;i>ki;i--){const l=L[i].replace(/%.*$/,"").trim();if(l&&!/^[A-Za-z]:/.test(l)){li=i;break}}if(li<0)return null;const line=L[li].replace(/%.*$/,"").replace(/\s+$/,""),m=/^([\s\S]*?)(\|\]|:\|\]?|\|\||\|)$/.exec(line),pre=m?m[1]:line,fin=m?m[2]:"";let ix=0,r,re=/(\|\]|\[\||\|\||::\d?|:\|\d?|\|:|\|\d?|\[\d)/g;while((r=re.exec(pre)))ix=r.index+r[0].length;const meas=pre.slice(ix).trim();if(!meas)return null;return{L,li,before:pre.slice(0,ix),meas,fin}}
function trSp(tr){const p=String(tr||"").split("‖");return{rep:(p[0]||"").trim(),ex:(p[1]||"").trim()}}
function withEnd(abc,meas){const{rep:rp,ex}=trSp(meas);let out=abc;if(rp){const e=endSplit(abc);if(e){const L=e.L.slice();L[e.li]=e.before+" "+rp+" "+(e.fin||"|");out=L.join("\n")}}if(ex)out=out.replace(/\s*$/,"")+"\n"+ex+" |]";return out}
function abcHead(abc){const L=String(abc||"").replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));return ki<0?"":L.slice(0,ki+1).join("\n")}
function measOf(abc){const L=String(abc||"").replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));if(ki<0)return"";return L.slice(ki+1).map(l=>l.replace(/%.*$/,"").trim()).filter(l=>l&&!/^[A-Za-z]:/.test(l)).join(" ").replace(/^\|+:?\s*/,"").replace(/\s*(\|\]|:\|\]?|\|\||\|)\s*$/,"").trim()}
const hasAcc=a=>{const k=String(a||"").search(/^K:/m);return k>=0&&/"[A-G][^"]*"/.test(String(a).slice(k))},pAbc=(t,a)=>t&&t.accOff?abcNoCh(a):a;
function gAccEvs(t,ab){try{if(!t||t.accOff||!gHas(t))return null;const gi=buildGI(Object.assign({},t,{abc:ab}));return chordEvsG(gAll(t)[0],gi)}catch(e){return null}}
function gAccSet(st,A){try{if(st.accOff)return null;const T=st.ids.map(find).filter(t=>t&&t.abc);if(!T.some(t=>gHas(t)))return null;const per=T.map((t,q)=>{try{const g=gHas(t)?gAll(t)[0]:chordGrid(A[q]);if(!g||!g.m||!g.m.length)return[];return chordEvsG(g,buildGI(Object.assign({},t,{abc:A[q]})))||[]}catch(e){return[]}});return{per}}catch(e){return null}}
function setAbcs(st){return st.ids.map(find).filter(t=>t&&t.abc).map(t=>pAbc(t,st.tr&&st.tr[String(t.id)]?withEnd(t.abc,st.tr[String(t.id)]):t.abc))}
function trBlue(id,tr){const q=trSp(tr);if(q.rep)trBlue0(id,q.rep);if(q.ex)try{const svg=document.getElementById(id).querySelector("svg"),els=[...svg.querySelectorAll('[class*="abcjs-n"],[class*="abcjs-rest"],[class*="abcjs-bar"],[class*="abcjs-beam"],[class*="abcjs-staff"]')],lo=e=>{const m=/abcjs-l(\d+)/.exec(String(e.getAttribute("class")||""));return m?+m[1]:-1},mx=Math.max(...els.map(lo)),rs=els.filter(e=>lo(e)===mx).map(e=>e.getBoundingClientRect()).filter(r=>r.width||r.height);if(!rs.length)return;const M=svg.getScreenCTM().inverse(),pt=svg.createSVGPoint(),cv=(x,y)=>{pt.x=x;pt.y=y;const r=pt.matrixTransform(M);return[r.x,r.y]},nr=els.filter(e=>lo(e)===mx&&!/abcjs-staff/.test(e.getAttribute("class"))).map(e=>e.getBoundingClientRect()).filter(r=>r.width||r.height),a=cv(Math.min(...nr.map(r=>r.left))-4,Math.min(...rs.map(r=>r.top))-3),b=cv(Math.max(...nr.map(r=>r.right))+4,Math.max(...rs.map(r=>r.bottom))+3),rc=document.createElementNS("http://www.w3.org/2000/svg","rect");rc.setAttribute("x",a[0]);rc.setAttribute("y",a[1]);rc.setAttribute("width",b[0]-a[0]);rc.setAttribute("height",b[1]-a[1]);rc.setAttribute("rx",4);rc.setAttribute("fill","rgba(30,111,224,.16)");rc.setAttribute("class","trbg");svg.insertBefore(rc,svg.firstChild)}catch(e){}}
function trBlue0(id,tr){try{const root=document.getElementById(id),svg=root&&root.querySelector("svg");if(!svg)return;
const bars=[...svg.querySelectorAll('[class*="abcjs-bar"]')].filter(b=>!b.parentNode.closest('[class*="abcjs-bar"]')),ni=Math.max(0,String(tr||"").split("|").filter(x=>/[A-Ga-gz]/.test(x)).length-1),db=bars[bars.length-2-ni];if(!db)return;
db.classList.add("dbo");
const pt=svg.createSVGPoint(),M=svg.getScreenCTM();if(!M)return;const inv=M.inverse(),cv=(x,y)=>{pt.x=x;pt.y=y;const q=pt.matrixTransform(inv);return[q.x,q.y]};
const els=[...svg.querySelectorAll('[class*="abcjs-n"],[class*="abcjs-rest"],[class*="abcjs-bar"],[class*="abcjs-beam"],[class*="abcjs-slur"]')],lineOf=e=>{const m=/abcjs-l(\d+)/.exec(String(e.getAttribute("class")||""));return m?+m[1]:0};
const dbR=db.getBoundingClientRect(),after=els.filter(e=>e!==db&&!db.contains(e)&&(db.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&!e.contains(db)),L={};
after.forEach(e=>{const r=e.getBoundingClientRect();if(!r.width&&!r.height)return;(L[lineOf(e)]??=[]).push(r)});
const ns="http://www.w3.org/2000/svg",first=svg.firstChild;
Object.keys(L).forEach(l=>{const rs=L[l],all=els.filter(e=>lineOf(e)===+l).map(e=>e.getBoundingClientRect()).filter(r=>r.width||r.height),x0=Math.min(...rs.map(r=>r.left)),x1=Math.max(...rs.map(r=>r.right)),y0=Math.min(...all.map(r=>r.top)),y1=Math.max(...all.map(r=>r.bottom)),sx=(rs.some(r=>r.left>=dbR.right-1)&&Math.abs(+l-lineOf(db))<1&&(lineOf(db)===+l))?dbR.right:x0-4,a=cv(sx,y0-3),b=cv(x1+4,y1+3),rc=document.createElementNS(ns,"rect");
rc.setAttribute("x",Math.min(a[0],b[0]));rc.setAttribute("y",Math.min(a[1],b[1]));rc.setAttribute("width",Math.abs(b[0]-a[0]));rc.setAttribute("height",Math.abs(b[1]-a[1]));rc.setAttribute("rx",4);rc.setAttribute("fill","rgba(30,111,224,.16)");rc.setAttribute("class","trbg");svg.insertBefore(rc,first)})}catch(e){}}
function setPrev(st,k,t){const tr=st.tr&&st.tr[String(t.id)];if(!tr)return first4(t.abc);const{rep:rp,ex}=trSp(tr);let out=rp?first4(t.abc,3).replace(/\|\]\s*$/,"||")+" "+rp+" |]":first4(t.abc);if(ex)out=out.replace(/\s*$/,"")+"\n"+ex+" |]";return out}
