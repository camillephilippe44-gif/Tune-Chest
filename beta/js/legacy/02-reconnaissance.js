/* ===== 🎯 entraînement : boucle par partie avec paliers de tempo, ou question-réponse par phrases ===== */
let TRN={id:null,part:"all",mode:"loop",t0:60,t1:100,st:5,ev:2,ph:2,rp:1};try{Object.assign(TRN,JSON.parse(localStorage.getItem("tc_trn")||"{}"),{id:null})}catch(e){}
const trnSave=()=>{try{const o=Object.assign({},TRN);delete o.id;localStorage.setItem("tc_trn",JSON.stringify(o))}catch(e){}};
function abcSplitHead(abc){const L=String(abc||"").replace(/\r/g,"").split("\n"),k=L.findIndex(l=>/^K:/.test(l));return k<0?{h:"",b:String(abc||"")}:{h:L.slice(0,k+1).join("\n"),b:L.slice(k+1).filter(l=>!/^\s*[wW]:/.test(l)).join("\n")}}
function abcParts(abc){const{h,b}=abcSplitHead(abc);if(!h)return[];let segs=[];
if(/^P:/m.test(b)){segs=b.split(/^P:.*$/m).map(x=>x.trim()).filter(x=>/[A-Ga-g]/.test(x.replace(/"[^"]*"/g,"")))}
else{let last=0,pre="";const re=/:\|:|::|:\|\]?|\|\]|\|\|/g;let m;while((m=re.exec(b))){const after=b.slice(m.index+m[0].length);if(/^\s*\|?\s*\[?\s*2/.test(after))continue;const seg=pre+b.slice(last,m.index+m[0].length);pre=(m[0]==="::"||m[0]===":|:")?"|:":"";last=m.index+m[0].length;if(/[A-Ga-g]/.test(seg.replace(/"[^"]*"/g,"")))segs.push(seg.trim())}const rest=pre+b.slice(last);if(/[A-Ga-g]/.test(rest.replace(/"[^"]*"/g,"")))segs.push(rest.trim())}
return segs.length>1?segs.map((x,i)=>({l:String.fromCharCode(65+i),abc:h+"\n"+(/^\s*\|/.test(x)?"":"")+x+"\n"})):[]}
function abcUnitsPerBar(h){const m=/^M:\s*(\d+)\s*\/\s*(\d+)/m.exec(h)||(/^M:\s*C\|/m.test(h)?[0,2,2]:[0,4,4]),l=/^L:\s*1\s*\/\s*(\d+)/m.exec(h);const Ld=l?+l[1]:((+m[1]/+m[2])<.75?16:8);return Math.round(+m[1]/+m[2]*Ld)}
function abcPhrases(abc,ph,rp){const{h,b}=abcSplitHead(abc);const flat=b.replace(/\|\s*\[?\s*[12](,\d)*\s*/g,"|").replace(/\[\s*[12]\s*/g,"").replace(/:\|:|::|:\||\|:/g,"|").replace(/\|\]|\|\|/g,"|").replace(/\n/g," ");const bars=flat.split("|").map(x=>x.trim()).filter(x=>/[A-Ga-gzZx]/.test(x.replace(/"[^"]*"/g,"")));const u=abcUnitsPerBar(h),rest=Array(ph).fill("z"+u).join("|");let out=[];for(let k=0;k<bars.length;k+=ph){const p=bars.slice(k,k+ph).join("|");for(let r=0;r<rp;r++)out.push(p+"|"+rest+"|")}return h.replace(/^P:.*$/mg,"")+"\n"+out.join("\n")+"\n"}
function trnHtml(t){const P=abcParts(vAbc(t));if(TRN.part!=="all"&&!P.some(p=>p.l===TRN.part))TRN.part="all";const num=(k,mn,mx,stp,lbl,u)=>`<label class="trnn">${lbl}<input type="number" data-trv="${k}" value="${TRN[k]}" min="${mn}" max="${mx}" step="${stp}" inputmode="numeric">${u||""}</label>`;
return`<div class="trn"><div class="trnh"><b>🎯 S’entraîner</b><span class="mut" id="trst"></span></div>
<div class="trnr"><span class="mut">Partie</span><div class="seg">${[["all","Tout"],...P.map(p=>[p.l,p.l])].map(([v,l])=>`<button data-trp="${v}" class="${TRN.part===v?"on":""}">${l}</button>`).join("")}</div></div>
<div class="seg trnm"><button data-trm="loop" class="${TRN.mode==="loop"?"on":""}">🔁 En boucle</button><button data-trm="cr" class="${TRN.mode==="cr"?"on":""}">🗣 Question-réponse</button></div>
${TRN.mode==="loop"?`<div class="trnr">${num("t0",30,150,5,"Départ","%")}${num("t1",30,150,5,"Arrivée","%")}${num("st",0,50,1,"+","%")}${num("ev",1,10,1,"tous les"," tours")}</div><div class="mut trnhint">Tempo de référence : le curseur ♩ ci-dessus (= 100 %). Mettre « + 0 % » pour boucler sans accélérer.</div>`:`<div class="trnr">${num("ph",1,4,1,"Phrases de"," mes.")}${num("rp",1,4,1,"chacune","×")}${num("t0",30,150,5,"tempo","%")}</div><div class="mut trnhint">L’appli joue une phrase, puis te laisse le même temps pour la rejouer.</div>`}
<div class="row" style="margin:6px 0 0"><button class="p tg" data-trgo="1" data-l="▶ Lancer l’entraînement">▶ Lancer l’entraînement</button></div></div>`}
function trnGo(t,btn){if(btn&&btn.dataset.pl==="1"){stopA();return}const sl=$("bpm"+t.id),target=sl?+sl.value:BPM,full=pAbc(t,vAbc(t)),P=abcParts(full),fr=TRN.part==="all"?full:((P.find(p=>p.l===TRN.part)||{}).abc||full);const st=document.getElementById("trst");stopA();
if(TRN.mode==="cr"){const ab=abcPhrases(fr,Math.max(1,+TRN.ph||2),Math.max(1,+TRN.rp||1));play([ab],null,0,null,1);setBpm(Math.round(target*(+TRN.t0||100)/100));const pg=window.GHK;window.GHK=pos=>{if(pos<0){window.GHK=pg;setBpm(target);if(st)st.textContent="";return}};if(st)st.textContent="♩ "+BPM}
else{const t0=+TRN.t0||60,t1=Math.max(t0,+TRN.t1||100),sp=Math.max(0,+TRN.st||0),ev=Math.max(1,+TRN.ev||1),steps=sp?Math.ceil((t1-t0)/sp):0,loops=sp?Math.min(80,(steps+1)*ev+ev):40;const pg=window.GHK;let li=-1;const pct=i=>Math.min(t1,t0+Math.floor(i/ev)*sp);setBpm(Math.round(target*pct(0)/100));
play([fr],TRN.part==="all"?CUR:null,0,null,loops);setBpm(Math.round(target*pct(0)/100));window.GHK=pos=>{if(pos<0){window.GHK=pg;setBpm(target);if(st)st.textContent="";return}const L=window.PLEN||1,i=Math.max(0,Math.floor(pos/L));if(i!==li){li=i;const p=pct(i);setBpm(Math.round(target*p/100));if(st)st.textContent="Tour "+(i+1)+" · ♩ "+BPM+" ("+p+" %)"}}}
if(btn){btn.textContent="■ Stop";btn.dataset.pl="1"}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-trp],[data-trm],[data-trgo]");if(!b)return;e.stopPropagation();const c=b.closest(".card.tc"),t=c&&find(c.dataset.id);if(!t)return;if(b.dataset.trgo){trnGo(t,b);return}stopA();if(b.dataset.trp)TRN.part=b.dataset.trp;if(b.dataset.trm)TRN.mode=b.dataset.trm;trnSave();const box=c.querySelector(".trn");if(box)box.outerHTML=trnHtml(t)},true);
document.addEventListener("change",e=>{const x=e.target;if(!x.dataset||!x.dataset.trv)return;TRN[x.dataset.trv]=+x.value;trnSave()},true);
/* ===== Reconnaissance audio (analyse en mémoire, rien n'est conservé) ===== */
const PCN=["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"],FIF=[0,-5,2,-3,4,-1,6,1,-4,3,-2,5],LPC={C:0,D:2,E:4,F:5,G:7,A:9,B:11},MODE={maj:0,ion:0,major:0,dor:2,dorian:2,phr:4,lyd:5,mix:7,mixolydian:7,min:9,m:9,aeo:9,minor:9,loc:11};
function keyParse(k){const m=/^\s*([A-G])([#b]?)\s*(maj|major|ion|dor|dorian|phr|lyd|mix|mixolydian|min|minor|m|aeo|loc)?/i.exec(String(k||""));if(!m)return null;const pc=(LPC[m[1].toUpperCase()]+(m[2]==="#"?1:m[2]==="b"?-1:0)+12)%12,md=(m[3]||"maj").toLowerCase();return{pc,sh:MODE[md]!=null?MODE[md]:0}}
function keyFifths(kp){return FIF[((kp.pc-kp.sh)%12+12)%12]}
function spellMap(f){const alt={};if(f>0)"FCGDAEB".slice(0,f).split("").forEach(l=>alt[l]=1);else if(f<0)"BEADGCF".slice(0,-f).split("").forEach(l=>alt[l]=-1);const mp={};"CDEFGAB".split("").forEach(l=>{mp[((LPC[l]+(alt[l]||0))%12+12)%12]=l});return mp}
function abcSeq(abc){const L=String(abc||"").replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));if(ki<0)return{p:[],d:[]};
const kp=keyParse(L[ki].slice(2))||{pc:0,sh:0},f=keyFifths(kp),sp=spellMap(f),ksig={};for(const pc in sp){const l=sp[pc];ksig[l]=((+pc-LPC[l])%12+12)%12===1?1:((+pc-LPC[l])%12+12)%12===11?-1:0}
let unit=1/8;const lh=L.slice(0,ki).find(l=>/^L:/.test(l));if(lh){const m=/(\d+)\s*\/\s*(\d+)/.exec(lh);if(m)unit=+m[1]/+m[2]}else{const mh=L.slice(0,ki).find(l=>/^M:/.test(l)),m=mh&&/(\d+)\s*\/\s*(\d+)/.exec(mh);if(m&&+m[1]/+m[2]<.75)unit=1/16}
const body=L.slice(ki+1).filter(l=>!/^\s*[A-Za-z]:/.test(l)&&!/^\s*%/.test(l)).join(" ").replace(/%.*$/mg,"").replace(/"[^"]*"/g,"").replace(/![^!]*!/g,"").replace(/\+[^+]*\+/g,"").replace(/\{[^}]*\}/g,"").replace(/\[[A-Za-z]:[^\]]*\]/g,"");
const P=[],D=[];let acc={},tup=0,brk=0,tie=false,i=0;const n=body.length;
while(i<n){const c=body[i];
if(c==="|"||c===":"){if(c==="|")acc={};i++;continue}
if(c==="("&&/\d/.test(body[i+1]||"")){tup=body[i+1]==="3"?3:0;i+=2;while(body[i]===":"||/\d/.test(body[i]||""))i++;continue}
if(c==="["){const j=body.indexOf("]",i);if(j<0)break;const inner=body.slice(i+1,j);if(!/^\d/.test(inner)){let k=0;const m=/^([\^_=]*)([A-Ga-g])([,']*)/.exec(inner);if(m){/*accord : on garde la note la plus haute n'est pas fiable, on prend la première*/}}i=j+1;continue}
if(c==="-"){tie=true;i++;continue}
if(c===">"||c==="<"){brk=c===">"?1:-1;i++;continue}
const m=/^([\^_=]*)([A-Ga-gzZx])([,']*)(\d*)(\/*)(\d*)/.exec(body.slice(i,i+14));
if(!m){i++;continue}
i+=m[0].length;let len=m[4]?+m[4]:1;if(m[5]){const dv=m[6]?+m[6]:Math.pow(2,m[5].length);len=(m[4]?+m[4]:1)/dv}
if(tup>0){len*=2/3;tup--}let ln=len;if(brk>0){ln*=1.5}else if(brk<0){ln*=.5}
if(/[zZx]/.test(m[2])){if(D.length)D[D.length-1]+=0;P.push(null);D.push(ln);continue}
const up=m[2]===m[2].toUpperCase(),Lt=m[2].toUpperCase();let oct=up?0:1;for(const ch of m[3])oct+=ch==="'"?1:-1;
let a=m[1]?(m[1].split("^").length-1)-(m[1].split("_").length-1):(Lt in acc?acc[Lt]:(ksig[Lt]||0));if(m[1]){acc[Lt]=a}
const p=60+LPC[Lt]+a+12*oct;
if(tie&&P.length&&P[P.length-1]===p){D[D.length-1]+=ln;tie=false}else{P.push(p);D.push(ln);tie=false}
if(brk>0){brk=-1;}else if(brk<0){brk=0}
}
const pp=[],dd=[];P.forEach((p,k)=>{if(p!=null){pp.push(p);dd.push(D[k]*unit*8)}});return{p:pp,d:dd,kp}}
async function pcm16k(ab){const sr=16000,len=Math.max(1,Math.round(ab.duration*sr)),oc=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,len,sr),src=oc.createBufferSource();src.buffer=ab;src.connect(oc.destination);src.start();const r=await oc.startRendering();return r.getChannelData(0)}
async function yinTrack(x,prog){const sr=16000,W=512,TM=123,Tm=11,hop=192,N=Math.max(0,Math.floor((x.length-W-TM)/hop)),f0=new Float32Array(N),rms=new Float32Array(N),d=new Float32Array(TM+1),cm=new Float32Array(TM+1);
for(let i=0;i<N;i++){const o=i*hop;let e=0;for(let j=0;j<W;j++)e+=x[o+j]*x[o+j];rms[i]=Math.sqrt(e/W);
if(rms[i]>=1e-3){for(let t=1;t<=TM;t++){let s=0;for(let j=0;j<W;j++){const a=x[o+j]-x[o+j+t];s+=a*a}d[t]=s}
let run=0;cm[0]=1;for(let t=1;t<=TM;t++){run+=d[t];cm[t]=run>0?d[t]*t/run:1}
let tau=-1;const YT=RC.ses?.1:.15;for(let t=Tm;t<TM;t++){if(cm[t]<YT){while(t+1<TM&&cm[t+1]<cm[t])t++;tau=t;break}}
if(tau<0){let mn=1e9,mi=-1;for(let t=Tm;t<=TM;t++)if(cm[t]<mn){mn=cm[t];mi=t}if(mn<(RC.ses?.16:.22))tau=mi}
if(tau>0){const a=cm[tau-1],b=cm[tau],c=cm[Math.min(TM,tau+1)],den=a-2*b+c,sh=den?.5*(a-c)/den:0;f0[i]=sr/(tau+sh)}}
if(prog&&i%60===0){prog(i/N);await new Promise(r=>setTimeout(r,0))}}
return{f0,rms,hop:hop/sr}}
function segNotes(F){const{f0,rms,hop}=F,n=f0.length;if(!n)return[];const sr=[...rms].sort((a,b)=>a-b),mx=sr[Math.floor(n*.95)]||0,thr=Math.max(.004,.06*mx);
const m=new Float32Array(n).fill(NaN),dev=[];for(let i=0;i<n;i++){if(f0[i]>0&&rms[i]>thr){const v=69+12*Math.log2(f0[i]/440);m[i]=v;dev.push(v-Math.round(v))}}
if(!dev.length)return[];dev.sort((a,b)=>a-b);const off=dev[dev.length>>1];for(let i=0;i<n;i++)if(!isNaN(m[i]))m[i]-=off;
const md=new Float32Array(n).fill(NaN);for(let i=0;i<n;i++){if(isNaN(m[i]))continue;const w=[];for(let k=-2;k<=2;k++){const v=m[i+k];if(i+k>=0&&i+k<n&&!isNaN(v))w.push(v)}w.sort((a,b)=>a-b);md[i]=w[w.length>>1]}
const raw=[];let cur=null,pend=null;const endCur=e=>{if(cur){cur.e=e;raw.push(cur);cur=null}};
for(let i=0;i<n;i++){const v=md[i];if(isNaN(v)){endCur(i);pend=null;continue}
if(!cur){cur={s:i,p:Math.round(v)};pend=null;continue}
if(Math.abs(v-cur.p)<.7){pend=null;continue}
const r=Math.round(v);if(pend&&pend.p===r)pend.c++;else pend={p:r,c:1,s:i};
if(pend.c>=3){endCur(pend.s);cur={s:pend.s,p:r};pend=null}}
endCur(n);
const out=[];for(const nt of raw){const a=nt.s,b=nt.e;if(b-a<2)continue;const env=[];for(let i=a;i<b;i++)env.push((rms[Math.max(a,i-1)]+rms[i]+rms[Math.min(b-1,i+1)])/3);
let st=a,rmx=env[0],dipI=-1,dipV=1e9;for(let k=1;k<env.length;k++){const v=env[k];if(v>rmx&&dipI<0)rmx=v;
if(v<.5*rmx&&v<dipV){dipV=v;dipI=k}
if(dipI>=0&&v>1.6*dipV&&v>.5*rmx*.9&&(a+k)-st>=3&&(a+dipI)-st>=2){out.push({s:st,e:a+dipI,p:nt.p});st=a+dipI;rmx=v;dipI=-1;dipV=1e9}}
out.push({s:st,e:b,p:nt.p})}
return out.filter(o=>(o.e-o.s)*hop>=.05).map(o=>({t:o.s*hop,d:(o.e-o.s)*hop,p:o.p}))}
function estKey(notes){const h=new Array(12).fill(0);notes.forEach(n=>h[n.p%12]+=n.d);const tot=h.reduce((a,b)=>a+b,0)||1,SC={maj:[0,2,4,5,7,9,11],mix:[0,2,4,5,7,9,10],dor:[0,2,3,5,7,9,10],min:[0,2,3,5,7,8,10]},res=[];
for(let t=0;t<12;t++)for(const md in SC){const set=new Set(SC[md].map(x=>(x+t)%12));let s=0;for(let pc=0;pc<12;pc++)s+=h[pc]/tot*(set.has(pc)?1:-1.2);s+=.6*h[t]/tot+.25*h[(t+7)%12]/tot+.2*h[(t+(md==="maj"||md==="mix"?4:3))%12]/tot;res.push({pc:t,md,s})}
res.sort((a,b)=>b.s-a.s);return res}
const MDN={maj:"majeur",min:"mineur",dor:"dorien",mix:"mixolydien"};
function keyLabel(k){return PCN[k.pc]+" "+MDN[k.md]}
function matchOne(Q,D,shifts){let best=0;const nq=Q.length,nd=D.length;if(!nq||!nd)return 0;const medQ=Q.slice().sort((a,b)=>a-b)[nq>>1],medD=D.slice().sort((a,b)=>a-b)[nd>>1],base=12*Math.round((medD-medQ)/12),H=new Float32Array(nd+1),G=new Float32Array(nd+1);
matchOne.s=shifts[0];for(const s of shifts){const off=base+s;H.fill(0);for(let i=0;i<nq;i++){const q=Q[i]+off;let diag=0,left=0;for(let j=1;j<=nd;j++){const dm=D[j-1]-q,ad=dm<0?-dm:dm;const sc=dm===0?2:(ad%12===0?1.3:(ad===1?-.5:-1));const up=H[j];let v=diag+sc;const g1=up-1.2,g2=left-1.2;if(g1>v)v=g1;if(g2>v)v=g2;if(v<0)v=0;diag=up;H[j]=v;left=v;if(v>best){best=v;matchOne.s=s}}}}
return best}
function matchInt(qi,di){let best=0;const nd=di.length,H=new Float32Array(nd+1);for(let i=0;i<qi.length;i++){let diag=0,left=0;const q=qi[i];for(let j=1;j<=nd;j++){const d=di[j-1]-q,up=H[j];let v=diag+(d===0?2:(d===1||d===-1?-.4:-1));const g1=up-1.2,g2=left-1.2;if(g1>v)v=g1;if(g2>v)v=g2;if(v<0)v=0;diag=up;H[j]=v;left=v;if(v>best)best=v}}return best}
async function matchAll(Q,pool,opt,prog){const cache=matchAll.c||(matchAll.c=new Map()),res=[],q1=Q.slice(opt.w||0,(opt.w||0)+30),qi=[];for(let i=0;i+1<q1.length;i++)qi.push(q1[i+1]-q1[i]);
const ks=opt.key?[keyParse(opt.key)].filter(Boolean):(opt.keys||[]).slice(0,4).map(k=>({pc:k.pc,sh:MODE[k.md]})),ALL=[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5];
for(let ti=0;ti<pool.length;ti++){const t=pool[ti];if(opt.rh&&String(t.rhythm||"").toLowerCase()!==opt.rh)continue;let sq=cache.get(t.k);if(!sq){sq=abcSeq(t.abc);sq.i=sq.p.slice(1).map((v,k)=>v-sq.p[k]);cache.set(t.k,sq)}if(sq.p.length<8)continue;
let sh=ALL;const kt=keyParse(t.key);if(kt&&ks.length){const set=new Set();ks.forEach(k=>{let s=((kt.pc-k.pc)%12+12)%12;if(s>5)s-=12;set.add(s)});sh=[...set]}
res.push({t,sq,sc:matchOne(q1,sq.p,sh),sh,si:matchInt(qi,sq.i)});
if(prog&&ti%100===0){prog(ti/pool.length*.85);await new Promise(r=>setTimeout(r,0))}}
const A=res.slice().sort((a,b)=>b.sc-a.sc).slice(0,25),B=res.slice().sort((a,b)=>b.si-a.si).slice(0,40),top=[...new Set([...A,...B])],mx=2*Q.length;
for(const r of top){const sc=matchOne(Q,r.sq.p,ALL),s=matchOne.s,al=r.sh.length<12&&r.sh.includes(s);r.shift=s;r.al=al;r.raw=Math.max(0,Math.min(100,100*sc/mx));r.pct=Math.max(0,r.raw-(al||opt.key?0:4))}
top.sort((a,b)=>b.pct-a.pct);prog&&prog(1);return top.slice(0,25)}
function estUnit(notes){const ds=notes.map((n,i)=>(i+1<notes.length?notes[i+1].t-n.t:n.d)).filter(d=>d>.05&&d<1.5);if(ds.length<4)return .3;let best=.3,bs=-1;for(let u=.12;u<=.45;u+=.004){let ok=0;for(const d of ds){const r=d/u,k=Math.round(r);if(k>=1&&k<=8&&Math.abs(r-k)<.18*Math.max(1,k*.5))ok++}const s=ok/ds.length+u*.05;if(s>bs){bs=s;best=u}}return best}
function guessMeter(notes,u){let pos=0;const st=[];notes.forEach((n,i)=>{const d=Math.max(1,Math.round((i+1<notes.length?notes[i+1].t-n.t:n.d)/u));st.push({pos,d});pos+=d});const lg=st.filter(x=>x.d>=2);if(lg.length<4)return"reel";const r3=lg.filter(x=>x.pos%3===0).length/lg.length,r4=lg.filter(x=>x.pos%4===0).length/lg.length;return r3>r4+.2&&r3>.7?"jig":"reel"}
function notesToAbc(notes,o){const u=o.unit||estUnit(notes),rh=o.rh||guessMeter(notes,u),R2={reel:[8,"4/4"],jig:[6,"6/8"],"slip jig":[9,"9/8"],hornpipe:[8,"4/4"],polka:[4,"2/4"],slide:[12,"12/8"],waltz:[6,"3/4"],mazurka:[6,"3/4"],"slow air":[6,"3/4"],march:[8,"4/4"],barndance:[8,"4/4"]},[bl,mt]=R2[rh]||R2.reel;
const k=o.key||estKey(notes)[0],kp={pc:k.pc,sh:MODE[k.md]},f=keyFifths(kp),sp=spellMap(f);
const lt=(p)=>{const pc=p%12;let letter,ac="";if(sp[pc])letter=sp[pc];else if([0,2,4,5,7,9,11].includes(pc)){letter=Object.keys(LPC).find(x=>LPC[x]===pc);ac="="}else{letter=Object.keys(LPC).find(x=>LPC[x]===pc-1);ac="^"}
const lp=LPC[letter]+(ac==="^"?1:(sp[pc]===letter?(((pc-LPC[letter])%12+12)%12===1?1:((pc-LPC[letter])%12+12)%12===11?-1:0):0));const oct=Math.floor((p-(lp-LPC[letter]))/12)-5;let s=ac+(oct>=1?letter.toLowerCase()+"'".repeat(oct-1):letter+",".repeat(Math.max(0,-oct)));return s};
const toks=[];let pos=0;const put=(tk,len)=>{toks.push(tk+(len>1?len:""));pos+=len;if(pos>=bl){toks.push("|");pos=0}};
notes.forEach((n,i)=>{const nx=notes[i+1],ioi=nx?nx.t-n.t:n.d;let len=Math.max(1,Math.round(ioi/u));let gap=nx?(nx.t-(n.t+n.d)):0;let rest=0;if(nx&&gap>.8*u&&len>1){rest=Math.min(len-1,Math.round(gap/u));len-=rest}
let rem=len;while(rem>0){const take=Math.min(rem,bl-pos);const tk=lt(n.p)+(rem>take?"":"");toks.push(tk+(take>1?take:"")+(rem>take?"-":""));pos+=take;rem-=take;if(pos>=bl){toks.push("|");pos=0}}
let r=rest;while(r>0){const take=Math.min(r,bl-pos);toks.push("z"+(take>1?take:""));pos+=take;r-=take;if(pos>=bl){toks.push("|");pos=0}}});
const G={jig:3,"slip jig":3,slide:3,polka:2,waltz:2,mazurka:2,"slow air":2}[rh]||4;let body="",bars=0,line="",bp=0,prev=0;const tl=t=>{const m=/(\d+)-?$/.exec(t);return m?+m[1]:1};toks.forEach(t=>{if(t==="|"){line+=" |";bars++;bp=0;prev=0;if(bars%4===0){body+=line.trim()+"\n";line=""}return}const L=tl(t),join=prev>0&&prev<G&&L<G&&Math.floor(bp/G)===Math.floor((bp-1)/G)&&bp%G!==0&&!/^z/.test(t);line+=(join?"":" ")+t;bp+=L;prev=/^z/.test(t)?0:L});if(line.trim())body+=line.trim()+"\n";
body=body.replace(/\s*\|\s*$/,"")+" |]";
const kn=PCN[k.pc]+(k.md==="maj"?"maj":k.md);
return["X:1","T:"+(o.title||"Enregistrement"),"R:"+rh,"M:"+mt,"L:1/8","K:"+kn,body.trim()].join("\n")}

/* ===== Reconnaissance en session : d’après la méthode de TunePal (Bryan Duggan, code publié sous licence MIT) — repli d’octave, découpe en croches, distance d’édition n’importe où dans le morceau — avec des notes pondérées plutôt qu’une seule note à la fois, pour les sons mélangés ===== */
const TPMIN=33,TP={ix:null,sg:"",H:null,G:null,D:new Float32Array(1300)},tick0=()=>new Promise(r=>setTimeout(r,0));
function tpFft(N){const c=new Float32Array(N/2),s=new Float32Array(N/2),rv=new Uint16Array(N),b=Math.log2(N);for(let i=0;i<N/2;i++){c[i]=Math.cos(2*Math.PI*i/N);s[i]=Math.sin(2*Math.PI*i/N)}for(let i=0;i<N;i++){let r=0;for(let k=0;k<b;k++)r|=((i>>k)&1)<<(b-1-k);rv[i]=r}
return(re,im)=>{for(let i=0;i<N;i++){const j=rv[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}for(let L=2;L<=N;L<<=1){const h=L>>1,st=N/L;for(let i=0;i<N;i+=L)for(let k=0,q=0;k<h;k++,q+=st){const a=i+k,d=a+h,xr=re[d]*c[q]+im[d]*s[q],xi=im[d]*c[q]-re[d]*s[q];re[d]=re[a]-xr;im[d]=im[a]-xi;re[a]+=xr;im[a]+=xi}}}}
/* force des 12 notes toutes les 20 ms (4 harmoniques, accordage du groupe estimé) ; deux trames par transformée */
async function tpChroma(x,prog){const N=4096,W=1024,hop=320,sr=16000,H=N/2,F=Math.max(0,Math.floor((x.length-W)/hop)),fft=tpFft(N),w=new Float32Array(W),re=new Float32Array(N),im=new Float32Array(N),mg=[];for(let i=0;i<W;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/W);
for(let f=0;f<F;f+=2){re.fill(0);im.fill(0);const a=f*hop,b=a+hop;for(let i=0;i<W;i++){re[i]=x[a+i]*w[i];im[i]=(x[b+i]||0)*w[i]}fft(re,im);const A=new Float32Array(H),B=new Float32Array(H);for(let k=1;k<H;k++){const r1=(re[k]+re[N-k])/2,i1=(im[k]-im[N-k])/2,r2=(im[k]+im[N-k])/2,i2=(re[N-k]-re[k])/2;A[k]=Math.pow(r1*r1+i1*i1,.25);B[k]=Math.pow(r2*r2+i2*i2,.25)}mg.push(A,B);if(f%100===0){prog&&prog(f/F);await tick0()}}
let cs=0,sn=0;for(let f=0;f<mg.length;f+=5){const m=mg[f];for(let k=70;k<500;k++)if(m[k]>m[k-1]&&m[k]>=m[k+1]){const d=m[k-1]-2*m[k]+m[k+1],q=k+(d?.5*(m[k-1]-m[k+1])/d:0),p=69+12*Math.log2(q*sr/N/440),v=m[k]*m[k];cs+=v*Math.cos(2*Math.PI*p);sn+=v*Math.sin(2*Math.PI*p)}}
const tn=Math.atan2(sn,cs)/2/Math.PI,at=(m,k)=>{const j=Math.round(k);return j+1<H?Math.max(m[j-1],m[j],m[j+1]):0},C=new Float32Array(mg.length*12);
for(let f=0;f<mg.length;f++){const m=mg[f];for(let p=60;p<=88;p++){const b=440*Math.pow(2,(p+tn-69)/12)*N/sr;let v=0,g=1;for(let h=1;h<=4;h++){v+=g*(at(m,b*h)-Math.min(at(m,b*h*.971),at(m,b*h*1.03)));g*=.7}const c=f*12+p%12;if(v>C[c])C[c]=v}}
return{C,n:mg.length,hop:hop/sr}}
/* durée de la croche (3 hypothèses) et place de chaque croche */
function tpGrid(K){const{C,n,hop}=K,fl=new Float32Array(n),on=new Float32Array(n);for(let f=2;f<n;f++){let s=0;for(let k=0;k<12;k++){const d=C[f*12+k]-C[(f-2)*12+k];if(d>0)s+=d}fl[f]=s}
for(let f=0;f<n;f++){let a=0,c=0;for(let k=Math.max(0,f-25);k<Math.min(n,f+25);k++){a+=fl[k];c++}on[f]=Math.max(0,fl[f]/(a/c+1e-9)-1)}
const ac=l=>{const j=Math.floor(l),r=l-j;let s=0;for(let f=0;f+j+1<n;f++)s+=on[f]*(on[f+j]*(1-r)+on[f+j+1]*r);return s/Math.max(1,n-j)},cd=[],us=[];
for(let u=.1;u<=.3;u+=.0025){let s=0;for(let m=1;m<=8;m++)s+=ac(u/hop*m)/Math.sqrt(m);cd.push({u,s:s*Math.exp(-.5*(Math.log(u/.155)/.35)**2)})}cd.sort((a,b)=>b.s-a.s);for(const c of cd){if(us.every(v=>Math.abs(Math.log(v/c.u))>.12))us.push(c.u);if(us.length>2)break}
return us.map(u=>{const l=u/hop,D=new Float32Array(n),P=new Int32Array(n).fill(-1);for(let f=0;f<n;f++){let b=0,bi=-1;for(let k=Math.round(l*.7);k<=Math.round(l*1.4);k++){if(f-k<0)break;const v=D[f-k]-12*Math.log(k/l)**2;if(v>b){b=v;bi=f-k}}D[f]=on[f]+b;P[f]=bi}let e=n-1;for(let f=Math.max(0,n-Math.round(l*1.5));f<n;f++)if(D[f]>D[e])e=f;const t=[];while(e>=0){t.push(e);e=P[e]}return{u,t:t.reverse()}})}
/* pour chaque croche entendue : note de vraisemblance des 12 notes (bourdons et accords tenus atténués) */
function tpQuery(K,g){const{C}=K,T=g.t,n=Math.max(0,T.length-1),Q=new Float32Array(n*12),R=new Float32Array(n*12);for(let i=0;i<n;i++)for(let k=0;k<12;k++){let s=0;for(let f=T[i];f<T[i+1];f++)s+=C[f*12+k];Q[i*12+k]=s/(T[i+1]-T[i])}
for(let k=0;k<12;k++)for(let i=0;i<n;i++){let a=0,c=0;for(let j=Math.max(0,i-30);j<Math.min(n,i+30);j++){a+=Q[j*12+k];c++}R[i*12+k]=Q[i*12+k]-.6*a/c}
for(let i=0;i<n;i++){let m=0,v=0;for(let k=0;k<12;k++)m+=R[i*12+k]/12;for(let k=0;k<12;k++)v+=(R[i*12+k]-m)**2;v=Math.sqrt(v/12)+1e-9;for(let k=0;k<12;k++)R[i*12+k]=Math.max(-1,Math.min(2.2,(R[i*12+k]-m)/v))}return{Q:R,n}}
/* partition → une note (0 à 11) par croche, les notes longues comptent plusieurs fois */
function tpSeq(abc){const q=abcSeq(abc),o=[];let t=0,e=0;for(let i=0;i<q.p.length;i++){t+=q.d[i];while(e+.5<t){o.push((q.p[i]%12+12)%12);e++;if(o.length>=1200)return Uint8Array.from(o)}}return Uint8Array.from(o)}
/* index de tous les morceaux et de leurs versions (groupes de 4 croches) */
function tpIndex(L){let n=0;for(const t of L)n+=t.s.length;const X=new Uint16Array(n),O=new Int32Array(L.length+1);let o=0;L.forEach((t,i)=>{O[i]=o;const s=t.s,m=s.length;for(let j=0;j<m;j++)X[o+j]=((s[j]*12+s[(j+1)%m])*12+s[(j+2)%m])*12+s[(j+3)%m];o+=m});O[L.length]=o;return{X,O}}
async function tpBase(pool,prog){const db=await dbAll(),sg=db.length+"|"+pool.length+"|"+S.tunes.reduce((a,t)=>a+(t.abc||"").length,0);if(TP.ix&&TP.sg===sg)return TP.ix;const byT=new Map(db.filter(r=>r.tid!=null).map(r=>[String(r.tid),r])),L=[];let i=0;
for(const e of pool){const m=e.mine?S.tunes.find(t=>t.id===e.mine):null,r=e.rec||(m&&m.tsid!=null?byT.get(String(m.tsid)):null),V=[{abc:e.abc,key:e.key}];if(r){if(m)V.push({abc:r.abc,key:r.key});(r.alts||[]).forEach(a=>V.push(a))}const tb=Math.log10(1+(r&&r.tb||0))*.03;V.forEach((v,nv)=>{let s;try{s=tpSeq(v.abc)}catch(x){return}if(s.length>=24)L.push({k:e.k,s,tb,nv,pc:(keyParse(v.key||e.key)||{pc:-1}).pc})});if(++i%1500===0){prog&&prog(i/pool.length);await tick0()}}
const P=L.filter(t=>t.nv<4&&(t.tb>.065||L.length<6000));TP.sg=sg;return TP.ix={L,ix:tpIndex(L),P,px:tpIndex(P),e:new Map(pool.map(e=>[e.k,e]))}}
/* tri rapide sur toute la base */
async function tpCoarse(q,I,sh){const{X,O}=I,np=Math.floor(q.n/4),N=O.length-1,out=new Float32Array(N),tab=new Float32Array(20736),g=1.2,L=X.length;let H=TP.H,G=TP.G;TP.H=TP.G=null;if(!H||H.length<L){H=new Float32Array(L);G=new Float32Array(L)}
for(let p=0;p<np;p++){const a=[0,1,2,3].map(k=>Array.from({length:12},(_,n)=>q.Q[p*48+k*12+(n+sh)%12]));let z=0;for(let i=0;i<12;i++)for(let j=0;j<12;j++)for(let k=0;k<12;k++){const v=a[0][i]+a[1][j]+a[2][k];for(let l=0;l<12;l++)tab[z++]=v+a[3][l]}
if(p%10===0)for(let j=0;j<L;j++)G[j]=tab[X[j]];else{for(let j=0;j<5&&j<L;j++)G[j]=tab[X[j]];for(let j=5;j<L;j++){const x4=H[j-4],x3=H[j-3]-g,x5=H[j-5]-g;let b=x4>x3?x4:x3;if(x5>b)b=x5;G[j]=b+tab[X[j]]}}
const t=H;H=G;G=t;if(p%10===9||p===np-1)for(let i=0;i<N;i++){let b=-1e9;for(let j=O[i];j<O[i+1];j++)if(H[j]>b)b=H[j];out[i]+=b}if(L>1e6&&p%4===3)await tick0()}
TP.H=H;TP.G=G;for(let i=0;i<N;i++)out[i]/=np*4;return out}
/* comparaison précise : chaque phrase de 40 croches est placée au mieux, notes en plus ou en moins tolérées */
function tpFine(q,s,sh){const m=s.length,H=TP.D,g=1.1;let tot=0;for(let a=0;a===0||a+20<q.n;a+=40){const b=q.n-a-40<20?q.n:a+40;H.fill(0,0,m+1);for(let i=a;i<b;i++){let d=H[0];H[0]=d-g;for(let j=1;j<=m;j++){const up=H[j],u=up-g,l=H[j-1]-g;let v=d+q.Q[i*12+(s[j-1]+sh)%12];if(u>v)v=u;if(l>v)v=l;H[j]=v;d=up}}let z=-1e9;for(let j=0;j<=m;j++)if(H[j]>z)z=H[j];tot+=z}return tot/q.n}
/* recherche complète ; pct = confiance : avance du morceau sur le lot des autres candidats (50 % ≈ fiable) */
const tpHalf=K=>{const n=K.n>>1,C=new Float32Array(n*12);for(let f=0;f<n;f++)for(let k=0;k<12;k++)C[f*12+k]=(K.C[2*f*12+k]+K.C[(2*f+1)*12+k])/2;return{...K,C,n}};
async function tpFind(x,pool,opt,prog){const K=await tpChroma(x,p=>prog&&prog(p*.15,"Analyse des notes…")),G=tpGrid(K).filter(g=>g.t.length>24),B=await tpBase(pool,p=>prog&&prog(.15+p*.25,"Préparation de la base…")),rh=opt&&opt.rh,kp=opt&&opt.key?keyParse(opt.key):null,M1=new Map,M2=new Map;let best=M1;if(!G.length||!B.L.length)return[];
const okT=(t,sh)=>(!rh||String(B.e.get(t.k).rhythm||"").toLowerCase()===rh)&&(!kp||t.pc<0||(t.pc+sh)%12===kp.pc);
const go=async(g,sh,L,I,top)=>{const q=tpQuery(g.K||K,g),co=await tpCoarse(q,I,sh),id=[];for(let i=0;i<co.length;i++){co[i]+=L[i].tb;if(okT(L[i],sh))id.push(i)}id.sort((a,b)=>co[b]-co[a]);for(const i of id.slice(0,top)){const t=L[i],s=tpFine(q,t.s,sh)+t.tb-(sh&&!kp?.06:0),o=best.get(t.k);if(!o||s>o.s)best.set(t.k,{s,k:t.k,pc:t.pc<0?-1:(t.pc+sh)%12})}await tick0()};
const fin1=b=>{const r=[...b.values()].sort((a,b)=>b.s-a.s),z=r.slice(8,30),m=z.length>5?z.reduce((a,v)=>a+v.s,0)/z.length:.85;r.forEach(v=>v.c=v.s-m);return r},fin=()=>{const a=fin1(M1),b=fin1(M2);return b[0]&&(!a[0]||b[0].c>a[0].c)?b:a},msg="Comparaison avec "+pool.length+" morceaux…";
prog&&prog(.45,msg);await go(G[0],0,B.L,B.ix,300);let r=fin();const low=()=>!r[0]||r[0].c<.3;if(low()&&G[1]){prog&&prog(.65,msg);await go(G[1],0,B.L,B.ix,300);r=fin()}
/* jeu lent (seul) : on réécoute deux fois plus vite */let V=[];if(low()&&opt&&opt.slow){const K2=tpHalf(K);V=tpGrid(K2).filter(g=>g.t.length>24).slice(0,2);best=M2;for(const g of V){g.K=K2;if(low()){prog&&prog(.72,msg);await go(g,0,B.L,B.ix,300);r=fin()}}}
if(low())for(let h=1;h<12;h++){prog&&prog(.8+h*.018,msg);best=M1;await go(G[0],h,B.P,B.px,60);if(V[0]){best=M2;await go(V[0],h,B.P,B.px,60)}}r=fin();prog&&prog(1);return r.slice(0,10).map(v=>({t:B.e.get(v.k),pct:100*(1-Math.exp(-Math.max(0,v.c)/.2)),shift:tpSh(B.e.get(v.k),v.pc)}))}
/* écart entre la tonalité entendue et celle de la version affichée (négatif : joué plus haut) */
function tpSh(e,pc){const k=keyParse(e.key);if(!k||pc<0)return 0;const d=((pc-k.pc)%12+12)%12;return d>6?12-d:d?-d:0}

const RC={blob:null,notes:null,mr:null,stream:null,an:null,raf:0,t0:0,res:null,busy:false,rh:"",key:"",abc:""};
async function recDecode(ab){const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;let err;for(const sr of[16000,22050,44100]){try{const c=new OAC(1,1,sr);return await new Promise((ok,ko)=>{const p=c.decodeAudioData(ab.slice(0),ok,ko);if(p&&p.catch)p.catch(ko)})}catch(e){err=e}}throw err||new Error("format audio non lu")}
RC.pool=async function(){let db=await dbAll();const mine=S.tunes.filter(t=>t.abc),byT=new Map(mine.filter(t=>t.tsid).map(t=>[String(t.tsid),t])),byN=new Map(mine.map(t=>[norm(t.title),t])),pool=[],seen=new Set();
for(const r of db){const m=byT.get(String(r.tid))||byN.get(r.n);const e={k:r.k,title:m?m.title:r.title,rhythm:m?m.rhythm:r.rhythm,key:m?m.key:r.key,abc:m?m.abc:r.abc,mine:m?m.id:null,rec:m?null:r,db:r};if(m)seen.add(m.id);pool.push(e)}
for(const t of mine)if(!seen.has(t.id))pool.push({k:"m|"+t.id,title:t.title,rhythm:t.rhythm,key:t.key,abc:t.abc,mine:t.id,rec:null});return pool};
RC.analyze=async function(x,sr,prog){if(sr!==16000){const n=Math.round(x.length*16000/sr),y=new Float32Array(n);for(let i=0;i<n;i++)y[i]=x[Math.min(x.length-1,Math.floor(i*sr/16000))];x=y}
if(x.length>16000*60)x=x.subarray(0,16000*60);
if(!RC.tx){const pool=await RC.pool(),res=await tpFind(x,pool,{rh:RC.rh,key:RC.key,slow:!RC.ses},prog),notes=segNotes(await yinTrack(RC.ses?bandF(x,16000):x,()=>{}));return{notes,res,keys:estKey(notes),pn:pool.length,tp:1}}
const F=await yinTrack(x,p=>prog&&prog(p*.3,"Analyse des notes…")),notes=segNotes(F);if(notes.length<6)return{notes,res:[],keys:[]};
const keys=estKey(notes),Q=notes.map(n=>n.p),pool=await RC.pool(),res=await matchAll(Q,pool,{rh:RC.rh,key:RC.key,keys,w:RC.ses?bestWin(notes):0},p=>prog&&prog(.3+p*.7,"Comparaison avec "+pool.length+" morceaux…"));
return{notes,res,keys,pn:pool.length}};
async function recProcess(ab,pcm){if(RC.busy)return;RC.busy=true;const st=$("rcst"),pb=$("rcpb");try{pb.style.display="block";const buf=pcm?null:await recDecode(ab);ab=null;if(pcm?pcm.length<16000*5:buf.duration<5){st.textContent="Enregistrement trop court (10 s minimum conseillées).";RC.from=0;return}
if(!(await dbAll()).length&&await cfm("La base The Session n’est pas encore téléchargée (environ 20 Mo). La télécharger pour comparer avec tous les morceaux ?")){st.textContent="Téléchargement de la base The Session…";try{await tsUpdate(true)}catch(e){st.textContent="Téléchargement impossible, comparaison avec tes morceaux seulement."}}let x=pcm?pcm:buf.sampleRate===16000?buf.getChannelData(0):await pcm16k(buf);if(RC.from>0){const a=Math.floor(RC.from*16000);x=x.subarray(a,a+45*16000)}RC.from=0;if(x.length<16000*5){st.textContent="Passage trop court (au moins 5 s après le point choisi).";return}if(RC.ses&&RC.tx)x=bandF(x,16000);const o=await RC.analyze(x,16000,(p,m)=>{pb.value=p;st.textContent=m});RC.notes=o.notes;RC.res=o.res;RC.keys=o.keys;RC.pn=o.pn;RC.tp=o.tp;RC.blob=null;st.textContent="";recShow()}catch(e){st.textContent="Analyse impossible : "+(e&&e.message||e)}finally{RC.busy=false;pb.style.display="none"}}
/* résultats présentés comme ceux de « Ajouter un morceau » (mêmes cartes, mêmes boutons) */
const rcRec=r=>{const e=r.t,d=e.db||{},m=(e.mine&&find(e.mine))||(d.tid!=null&&S.tunes.find(t=>String(t.tsid)===String(d.tid)))||null;return{...d,k:e.k,title:e.title,rhythm:e.rhythm,key:e.key,abc:e.abc,src:d.src||"",_mid:m?m.id:null,_pct:r.pct,_sh:r.shift||0}};
function rcDraw(){const w=$("rcres");if(!w)return;RES=resExp((RC.R||[]).map(rcRec));w.innerHTML=RES.map(rCard).join("");rPrev(RES)}
const rcSh=r=>`joué ${Math.abs(r._sh)} demi-ton${Math.abs(r._sh)>1?"s":""} plus ${r._sh<0?"haut":"bas"} que la version (≈ ${PCN[(((keyParse(r.key)||{pc:0}).pc-r._sh)%12+12)%12]} ${esc(String(r.key||"").split(" ")[1]||"")})`;
function recShow(){const el=$("rcout");if(!el)return;const n=RC.notes||[],TPN=!!RC.tp;if(n.length<6&&!TPN){el.innerHTML='<p class="mut">Pas assez de notes détectées. Rapproche l’appareil, joue une seule voix, au moins 10 secondes.</p>';return}
const k=TPN?null:RC.keys[0],dur=TPN?1:n[n.length-1].t+n[n.length-1].d-n[0].t,R0=RC.res||[],NO=TPN&&!(R0[0]&&R0[0].pct>=TPMIN);
let h=`<div class="card"><b>🎯 Résultats</b>`+(TPN?`<p class="mut">${RC.pn?"comparé à "+RC.pn+" morceaux":""}</p>${NO?`<p><b>Pas reconnu.</b> ${RC.ses?"Réessaie plus près des mélodistes, pendant 30 à 40 secondes du même morceau.":"Réessaie plus près du téléphone, pendant 20 à 30 secondes du même morceau, à un tempo régulier."}</p>`:R0[0].pct<50?`<p class="mut">Pas reconnu avec certitude : écoute pour vérifier.</p>`:""}`:`<p class="mut">${RC.pn?"comparé à "+RC.pn+" morceaux · ":""}${n.length} notes · tonalité probable : ${keyLabel(k)} (ou ${keyLabel(RC.keys[1])}) · ${(n.length/dur).toFixed(1)} notes/s</p>`);
RC.R=R0.slice(0,TPN?5:10).filter((r,i)=>!TPN||NO||!i||r.pct>=20);h+=!RC.R.length?'<p class="mut">Aucun morceau comparable.</p>':NO?`<details id="rcdt"><summary class="mut">Voir quand même les pistes</summary><div id="rcres"></div></details>`:'<div id="rcres"></div>';
h+=n.length<6?"</div>":`</div><div class="card"><b>✍ Pas trouvé ? Créer la partition</b><p class="mut">Transcrit l’enregistrement en ABC (à corriger ensuite dans l’éditeur).</p><div class="row"><button class="p" id="rcmk">✍ Créer la partition</button></div><div id="rcabc"></div></div>`;
el.innerHTML=h;PV=null;rcDraw();{const w=$("rcres");if(w){w.onclick=e=>resClick(e,rcDraw);w.oninput=e=>{if(e.target.type==="range")setBpm(e.target.value)}}}
if($("rcmk"))$("rcmk").onclick=()=>{const rh=RC.rh||undefined,key=RC.key&&keyParse(RC.key)?(()=>{const kp=keyParse(RC.key),md=/min|^[^ ]+ ?m$/i.test(RC.key)?"min":/dor/i.test(RC.key)?"dor":/mix/i.test(RC.key)?"mix":"maj";return{pc:kp.pc,md}})():undefined;
RC.abc=notesToAbc(RC.notes,{rh,key});$("rcabc").innerHTML=`<textarea id="rcta" style="min-height:140px;font-family:monospace">${esc(RC.abc)}</textarea><div class="row"><button id="rcpl" style="flex:none">▶ Écouter</button><button class="p" id="rcok">Corriger et créer</button></div>`;
$("rcpl").onclick=()=>play([$("rcta").value]);$("rcok").onclick=async ()=>{const abc=$("rcta").value;const ti=(await ask("Titre du morceau ?","")||"").trim();if(!ti)return;openFix(null,{title:ti,abc:abc.replace(/^T:.*$/m,"T:"+ti),dk:"rec",onSave:a=>{const n=parse(a);if(!n.length){note("Partition invalide.");return}const t=n[0];t.title=fixT(ti);t.added=Date.now();t.draft=1;S.tunes.push(t);save();nav();RC.tx=false;note("📝 « "+t.title+" » est enregistré en brouillon.");toast("📝 Brouillon enregistré",t.title+" · Mes morceaux → Brouillons",true)}})}};if(RC.tx&&$("rcmk")){$("rcmk").click();setTimeout(()=>{const c=$("rcabc");if(c)c.closest(".card").scrollIntoView({block:"start",behavior:"smooth"})},60)}}
async function recAcquire(force){try{if(navigator.audioSession)navigator.audioSession.type="play-and-record"}catch(e){}if(!force&&RC.stream)return;recRelease(true);const cs=[{audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}},{audio:true}],dl=[0,400,900,1600];let err;
for(let k=0;k<dl.length;k++){if(dl[k])await new Promise(r=>setTimeout(r,dl[k]));try{RC.stream=await navigator.mediaDevices.getUserMedia(cs[k%2]);RC.stream.getAudioTracks().forEach(t=>t.enabled=true);return}catch(e){err=e;if(e&&e.name==="NotAllowedError"&&k>0)break}}throw err}
function micErr(e){const n=e&&e.name||"erreur";return n==="NotAllowedError"?"Micro refusé. Autorise le micro quand l’iPhone le demande (ou dans Réglages → Safari → Micro), puis touche à nouveau le bouton.":"Micro indisponible ("+n+"). Touche à nouveau le bouton ; si ça persiste, ferme complètement l’appli (balaye-la vers le haut) puis rouvre-la."}
async function recStart(){stopA();RC.notes=null;RC.res=null;if($("rcout"))$("rcout").innerHTML="";RC.mr=null;const bt=$("rcrec"),tm=$("rctm"),st=$("rcst");
try{await micGet()}catch(e){st.textContent=micErr(e);return}
bt.textContent="✕ Annuler";RC.cd=true;const NCD=localStorage.getItem("tc_rcnocd")==="1";
const beep=(f,d)=>{try{const o=RC.ac.createOscillator(),g=RC.ac.createGain();o.frequency.value=f;g.gain.value=.25;g.gain.exponentialRampToValueAtTime(.001,RC.ac.currentTime+d);o.connect(g);g.connect(RC.ac.destination);o.start();o.stop(RC.ac.currentTime+d)}catch(e){}};
for(let n=4;n>=1&&!NCD;n--){if(!RC.cd)return;st.innerHTML='<b style="font-size:2.4em">'+n+'</b>';tm.textContent="";beep(n===1?1000:700,.12);await new Promise(r=>setTimeout(r,480))}
if(!RC.cd)return;RC.cd=false;if(!NCD){beep(1400,.2);await new Promise(r=>setTimeout(r,250))}
try{await micGet()}catch(e){bt.textContent="⏺ Enregistrer";st.textContent=micErr(e);return}
const ch=[],rs=mkRes(16000);let n=0;const sink=(d,sr)=>{const o=rs(d,sr);ch.push(Float32Array.from(o));n+=o.length};MIC.sinks.add(sink);
setTimeout(()=>{try{awkSync()}catch(e){}},60);RC.mr={state:"recording",stop(){setTimeout(()=>{try{awkSync()}catch(e){}},80);if(this.state!=="recording")return;this.state="inactive";MIC.sinks.delete(sink);cancelAnimationFrame(RC.raf);micIdle();if(RC.discard){RC.discard=false;ch.length=0;const s2=$("rcst");if(s2)s2.textContent="Enregistrement annulé.";return}const x=new Float32Array(n);let o=0;for(const c of ch){x.set(c,o);o+=c.length}ch.length=0;recProcess(null,x)}};
RC.t0=Date.now();RC.ls=RC.t0;RC.pk=0;
const tick=()=>{if(!RC.mr||RC.mr.state!=="recording")return;const rm=micLevel(),l=Math.min(1,rm*6),s=(Date.now()-RC.t0)/1000;const lv=$("rcl");if(lv)lv.style.width=(l*100)+"%";const t2=$("rctm");if(t2)t2.textContent=s.toFixed(0)+" s";RC.pk=Math.max(RC.pk*.999,rm);if(rm>Math.max(.006,.2*RC.pk))RC.ls=Date.now();if(RC.pk>.01&&Date.now()-RC.ls>3500&&s>=8){recStop();return}if(s>=60){recStop();return}RC.raf=requestAnimationFrame(tick)};tick();
bt.textContent="⏹ Arrêter";$("rccn").style.display="";RC.discard=false;st.textContent="Enregistrement… joue au moins 10 secondes (arrêt auto après 3 s de silence)."}
function recRelease(quiet){try{cancelAnimationFrame(RC.raf)}catch(e){}try{RC.src&&RC.src.disconnect()}catch(e){}RC.src=null;if(RC.stream){try{RC.stream.getTracks().forEach(t=>t.stop())}catch(e){}RC.stream=null}if(!quiet&&RC.ac&&RC.ac.state!=="closed"){try{RC.ac.close()}catch(e){}RC.ac=null}}
function recCancel(){RC.cd=false;try{RC.stream.getAudioTracks().forEach(t=>t.enabled=false)}catch(e){}const b=$("rcrec");if(b)b.textContent="⏺ Enregistrer";const st=$("rcst");if(st)st.textContent=""}
function recStop(){const c=$("rccn");if(c)c.style.display="none";if(RC.mr&&RC.mr.state!=="inactive")RC.mr.stop();const b=$("rcrec");if(b)b.textContent="⏺ Enregistrer"}
function vRec(){RC.pv=1;PV=null;const RK=["","D maj","G maj","A maj","C maj","F maj","Bb maj","E maj","E min","A min","B min","D min","G min","E dor","A dor","D dor","G dor","A mix","D mix","G mix"];
RC.ses=localStorage.getItem("tc_rcses")==="1";const NCD=localStorage.getItem("tc_rcnocd")==="1";
$("v").innerHTML=`${RC.tx?`<div class="card" style="border:2px solid var(--ac);display:flex;gap:8px;align-items:center"><div style="flex:1 1 auto;font-size:var(--fs-l,15px)"><b>✍ Créer la partition d’un morceau</b><br><span class="mut" style="font-size:var(--fs-m,13.5px)">Joue le morceau (une voix, pas trop vite) : il sera transcrit en partition, à corriger puis à garder en brouillon.</span></div><button id="rctxx" style="flex:none" aria-label="Quitter ce mode">✕</button></div>`:""}<div class="card"><div class="seg" id="rcmode" style="margin:0 0 8px;box-shadow:none"><button data-m="0" class="${RC.ses?"":"on"}">🎻 Je joue seul</button><button data-m="1" class="${RC.ses?"on":""}">👥 En session</button></div><p class="mut" style="font-size:var(--fs-m,13.5px);margin:2px 0 6px">${RC.ses?"Enregistre 20 à 40 secondes, téléphone tourné vers les mélodistes.":"Joue au moins 10 secondes, pas trop vite. Idéal : la 1ʳᵉ partie une fois, puis la 2ᵉ une fois."}</p><label class="mut" style="display:flex;align-items:center;gap:6px;font-size:var(--fs-m,13.5px);margin:0 0 4px"><input type="checkbox" id="rccd" ${NCD?"":"checked"} style="width:auto;margin:0"> Décompte avant d’enregistrer</label>
<div class="row"><select id="rcr" style="flex:1 1 120px"><option value="">Rythme : auto</option>${Object.keys(RHY).map(r=>`<option${RC.rh===r?" selected":""}>${r}</option>`).join("")}</select><select id="rck" style="flex:1 1 120px">${RK.map(k=>`<option value="${k}"${RC.key===k?" selected":""}>${k||"Tonalité : auto"}</option>`).join("")}</select></div>
<div class="row" style="align-items:center"><button class="p" id="rcrec" style="flex:none">⏺ Enregistrer</button><button id="rccn" style="flex:none;display:none">✕ Annuler</button><label class="btn alt" style="flex:none">📂 Importer<input type="file" id="rcf" accept="audio/*" style="display:none"></label><span id="rctm" class="mut"></span></div>
<div style="height:6px;background:rgba(128,128,128,.25);border-radius:3px;margin:6px 0"><div id="rcl" style="height:6px;width:0;background:#2a7;border-radius:3px"></div></div>
<progress id="rcpb" max="1" value="0" style="display:none;width:100%"></progress><div class="mut" id="rcst" style="min-height:18px"></div></div><div id="rcout"></div>`;
$("rccn").onclick=()=>{RC.discard=true;recStop()};toolSegBind();if($("rctxx"))$("rctxx").onclick=()=>{RC.tx=false;vRec()};$("rccd").onchange=e=>{try{localStorage.setItem("tc_rcnocd",e.target.checked?"0":"1")}catch(x){}};$("rcmode").onclick=e=>{const b=e.target.closest("[data-m]");if(!b)return;try{localStorage.setItem("tc_rcses",b.dataset.m)}catch(x){}vRec()};$("rcr").onchange=e=>{RC.rh=e.target.value};$("rck").onchange=e=>{RC.key=e.target.value};
$("rcrec").onclick=()=>{if(RC.cd)recCancel();else if(RC.mr&&RC.mr.state==="recording")recStop();else if(!RC.busy)recStart()};
$("rcf").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;$("rcst").textContent="Lecture du fichier…";recProcess(await f.arrayBuffer())};
if(RC.notes)recShow()}

