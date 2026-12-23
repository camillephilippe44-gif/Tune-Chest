/* ===== transposition ABC ===== */
const T_NAT=[0,2,4,5,7,9,11],T_LET="CDEFGAB",T_FB={C:0,G:1,D:2,A:3,E:4,B:5,F:-1},T_MODE={maj:0,ion:0,mix:-1,dor:-2,min:-3,aeo:-3,m:-3,phr:-4,lyd:1,loc:-5},T_SH="FCGDAEB",T_FL="BEADGCF";
const T_TONICS=["C","C#","Db","D","Eb","E","F","F#","Gb","G","Ab","A","Bb","B"],T_SPELL=[["C"],["C#","Db"],["D"],["D#","Eb"],["E"],["F"],["F#","Gb"],["G"],["G#","Ab"],["A"],["A#","Bb"],["B"]];
function ksOf(f){const a=[0,0,0,0,0,0,0];if(f>=0)for(let i=0;i<7;i++)a[T_LET.indexOf(T_SH[i])]+=Math.floor((f+6-i)/7);else for(let i=0;i<7;i++)a[T_LET.indexOf(T_FL[i])]-=Math.floor((-f+6-i)/7);return a}
function parseK(line){const m=/^K:\s*([A-Ga-g])([#b]?)(\s*)([A-Za-z]*)\s*(%.*)?$/.exec(line.trim());if(!m)return null;
const w=m[4],mk=w===""?"maj":(w.toLowerCase()==="m"?"m":w.slice(0,3).toLowerCase());if(!(mk in T_MODE))return null;
const L=m[1].toUpperCase(),acc=m[2]==="#"?1:m[2]==="b"?-1:0;return{L,acc,sp:m[3],word:w,tf:T_FB[L]+7*acc,f:T_FB[L]+7*acc+T_MODE[mk]}}
function kPlan(k,s,forced){const sL=T_LET.indexOf(k.L),sP=T_NAT[sL]+k.acc,tp=(((sP+s)%12)+12)%12;let best=null;
for(const nm of(forced?[forced]:T_SPELL[tp])){const L=nm[0],acc=nm[1]==="#"?1:nm[1]==="b"?-1:0,tl=T_LET.indexOf(L),f=T_FB[L]+7*acc+(k.f-k.tf);let dl=null;
for(let kk=-4;kk<=4&&dl===null;kk++){const d=((tl-sL+7)%7)+7*kk,L2=(((sL+d)%7)+7)%7,o2=Math.floor((sL+d)/7);if(T_NAT[L2]+12*o2+acc===sP+s)dl=d}
if(dl===null)continue;if(!best||Math.abs(f)<Math.abs(best.f))best={name:nm,dl,f}}
if(!best)throw new Error("Transposition impossible pour cette tonalité.");return best}
/* spec : {tonic:"G"} ou {semi:+3} */
function transposeAbc(abc,spec){const lines=abc.replace(/\r/g,"").split("\n"),ki=lines.findIndex(l=>/^K:/.test(l));
if(ki<0)throw new Error("Pas de tonalité (K:) dans l’ABC.");const sk=parseK(lines[ki]);if(!sk)throw new Error("Tonalité non standard : transposition impossible.");
let s;if(spec.tonic!==undefined){const tm=/^([A-G])([#b]?)$/.exec(spec.tonic);if(!tm)throw new Error("Tonalité cible inconnue.");
const sS=(T_NAT[T_LET.indexOf(sk.L)]+sk.acc+120)%12,tS=(T_NAT[T_LET.indexOf(tm[1])]+(tm[2]==="#"?1:tm[2]==="b"?-1:0)+120)%12;s=(tS-sS+12)%12;if(s>6)s-=12}else s=spec.semi|0;
if(s===0&&spec.tonic===undefined)throw new Error("Choisis un intervalle différent de zéro.");
let sKs,tKs,dl,flat;const useKey=(k,forced)=>{const p=kPlan(k,s,forced);sKs=ksOf(k.f);tKs=ksOf(p.f);dl=p.dl;flat=p.f<0;return"K:"+p.name+(k.word?k.sp+k.word:"")};
const first=useKey(sk,spec.tonic);
const SH=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],FL=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"],nm=x=>(flat?FL:SH)[((x%12)+12)%12];
const chord=t=>{const m=/^([A-G])([#b]?)([^\/]*)(?:\/([A-G])([#b]?))?$/.exec(t);if(!m||!/^(?:m|maj|min|dim|aug|sus|add|M|\d|[()#b+\-°ø])*$/.test(m[3]))return t;
const r=(L,a)=>nm(T_NAT[T_LET.indexOf(L)]+(a==="#"?1:a==="b"?-1:0)+s);return r(m[1],m[2])+m[3]+(m[4]?"/"+r(m[4],m[5]):"")};
const AC={2:"^^",1:"^",0:"=",[-1]:"_",[-2]:"__"},EX={"^^":2,"^":1,"=":0,"__":-2,"_":-1};let cS=new Map(),cT=new Map();
const line=str=>{let o="",i=0;while(i<str.length){const c=str[i];
if(c==="%"){o+=str.slice(i);break}
if(c==='"'){const j=str.indexOf('"',i+1);if(j<0){o+=str.slice(i);break}o+='"'+chord(str.slice(i+1,j))+'"';i=j+1;continue}
if(c==="!"){const j=str.indexOf("!",i+1);if(j<0){o+=str.slice(i);break}o+=str.slice(i,j+1);i=j+1;continue}
if(c==="+"){const j=str.indexOf("+",i+1);if(j>0){o+=str.slice(i,j+1);i=j+1;continue}}
if(c==="["&&/^\[[A-Za-z]:/.test(str.slice(i,i+3))){const j=str.indexOf("]",i),e=j<0?str.length:j+1;
if(/^\[K:/.test(str.slice(i,i+3))){const k=parseK(str.slice(i+1,j<0?str.length:j));if(!k)throw new Error("Changement de tonalité non standard : transposition impossible.");o+="["+useKey(k)+"]"}else o+=str.slice(i,e);i=e;continue}
if(c==="|"){cS=new Map();cT=new Map();o+=c;i++;continue}
const m=/^(\^\^|__|\^|_|=)?([A-Ga-g])([',]*)/.exec(str.slice(i));
if(m){const L=T_LET.indexOf(m[2].toUpperCase()),oc=(m[2]>="a"?1:0)+(m[3].match(/'/g)||[]).length-(m[3].match(/,/g)||[]).length,key=L+7*oc;
let a;if(m[1]!==undefined){a=EX[m[1]];cS.set(key,a)}else a=cS.has(key)?cS.get(key):sKs[L];
const p=60+12*oc+T_NAT[L]+a,d2=7*oc+L+dl,L2=((d2%7)+7)%7,o2=Math.floor(d2/7),a2=p+s-(60+12*o2+T_NAT[L2]),k2=L2+7*o2;
if(Math.abs(a2)>2)throw new Error("Altération trop complexe : transposition impossible.");
const imp=cT.has(k2)?cT.get(k2):tKs[L2];let acc="";if(a2!==imp){acc=AC[a2];cT.set(k2,a2)}
o+=acc+(o2>=1?T_LET[L2].toLowerCase()+"'".repeat(o2-1):T_LET[L2]+",".repeat(-o2));i+=m[0].length;continue}
o+=c;i++}return o};
const out=lines.slice();out[ki]=first;
for(let n=ki+1;n<lines.length;n++){const l=lines[n];if(/^\s*%/.test(l)||l.trim()==="")continue;
if(/^K:/.test(l)){const k=parseK(l);if(!k)throw new Error("Changement de tonalité non standard : transposition impossible.");out[n]=useKey(k);continue}
if(/^[A-Za-z+]:/.test(l))continue;out[n]=line(l)}
return{abc:out.join("\n"),s}}

const CHRE=/^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|\+|-|°|ø|b|#|\d)*(?:\/[A-G][#b]?)?$/;
function chordsOf(tn){if(!tn||!tn.lines)return null;const ms=[];let ch=[],has=false,any=false;const push=()=>{if(has)ms.push(ch.slice(0,4));ch=[];has=false};
for(const ln of tn.lines){if(!ln.staff)continue;const v=ln.staff[0]&&ln.staff[0].voices&&ln.staff[0].voices[0];if(!v)continue;for(const el of v){if(el.el_type==="note"){has=true;for(const c of el.chord||[]){const x=String(c.name||"").replace(/♭/g,"b").replace(/♯/g,"#").trim();if(CHRE.test(x)){if(ch[ch.length-1]!==x)ch.push(x);any=true}}}else if(el.el_type==="bar")push()}}push();
let pk=0;try{pk=+tn.getPickupLength()||0}catch(e){}if(pk>0&&ms.length>1)ms.shift();
return any&&ms.length?ms:null}
/* ===== grille automatique (harmonisation modale simple) ===== */
function mkDur(){let on=false,tm=1;return el=>{const raw=typeof el.duration==="number"?el.duration:(el.duration&&el.duration[0])||0;if(el.startTriplet){on=true;tm=el.tripletMultiplier||2/3}const d=raw*(on?tm:1);if(el.endTriplet)on=false;return d}}
const keysOf=t=>{const n=+t.parts||0,pk=t.pk||[];if(n<2||!pk.some(Boolean))return [t.key];return Array.from({length:n},(_,i)=>i&&pk[i]?pk[i]:t.key)};
const keyLbl=t=>{const L=keysOf(t);const u=[];L.forEach(k=>{if(k&&!u.includes(k))u.push(k)});return u.length?u.join(" / "):(t.key||"?")};
function autoGrid(abc,keyStr,rich,avoid,col){let d=null;try{if(typeof ABCJS==="undefined"||!document.body)return null;d=document.createElement("div");d.style.cssText="position:absolute;left:-9999px;top:0;width:700px;visibility:hidden";document.body.appendChild(d);
const clean=abcNoCh(abc),tn=RAbc(d,clean,{add_classes:true})[0];if(!tn)return null;prep(tn);const T=tn.noteTimings,mm=measMap(tn);if(!T||!T.length||!mm.length)return null;let W=ordOf(T,mm).W;if(!W.length)return null;
if(W.length%2===0){const h=W.length/2;if(W.slice(0,h).every((x,i)=>x===W[h+i]))W=W.slice(0,h)}
const mf=tn.getMeterFraction?tn.getMeterFraction():{num:4,den:4},ml=mf.num/mf.den,num=mf.num,den=mf.den;let pk=0;try{pk=+tn.getPickupLength()||0}catch(e){}
const comp=den===8&&num%3===0,nS=num===9&&den===8?3:(num===3&&(den===4||den===8))?1:num===3&&den===2?3:2,sl=ml/nS,beat=comp?3/8:1/den;
const NM=["C","D","E","F","G","A","B"],PC=[0,2,4,5,7,9,11],AC={sharp:1,flat:-1,natural:0,dblsharp:2,dblflat:-2};
const KS=(Array.isArray(keyStr)?keyStr:[keyStr]).map(x=>String(x||"").trim()),pkp=ky=>{const km=ky.match(/^([A-Ga-g])([#b♯♭]?)\s*([A-Za-z]*)/);if(!km)return null;const md=km[3].toLowerCase();return{ton:(PC[NM.indexOf(km[1].toUpperCase())]+(/[#♯]/.test(km[2])?1:/[b♭]/.test(km[2])?-1:0)+12)%12,mode:/^(m$|min|aeo)/.test(md)?"aeo":/^dor/.test(md)?"dor":/^mix/.test(md)?"mix":/^phr/.test(md)?"aeo":"maj"}};let ton=null,mode="maj";{const k1=pkp(KS[0]);if(k1){ton=k1.ton;mode=k1.mode}}
let KA={};const k0=tn.lines&&tn.lines.find(l=>l.staff)?.staff[0].key;if(k0){(k0.accidentals||[]).forEach(a=>{KA[String(a.note).toUpperCase()]=AC[a.acc]||0});if(ton===null){ton=(PC[NM.indexOf(String(k0.root||"C").toUpperCase())]+(k0.acc==="#"?1:k0.acc==="b"?-1:0)+12)%12;const md=String(k0.mode||"").toLowerCase();mode=md==="m"||/^min|^aeo/.test(md)?"aeo":/^dor/.test(md)?"dor":/^mix/.test(md)?"mix":"maj"}}if(ton===null)ton=0;
const per={},M={};let raw=0,has=false,t=0,BS={};const DU=mkDur();
for(const ln of tn.lines||[]){if(!ln.staff)continue;const v=ln.staff[0]&&ln.staff[0].voices&&ln.staff[0].voices[0];if(!v)continue;for(const el of v){if(el.el_type==="note"){has=true;const du=DU(el);if(!el.rest&&el.pitches&&el.pitches.length&&du>0){const p=el.pitches[el.pitches.length-1],st=((p.pitch%7)+7)%7,L=NM[st],k=L+Math.floor(p.pitch/7);let a;if(p.accidental&&p.accidental in AC){a=AC[p.accidental];BS[k]=a}else a=k in BS?BS[k]:(KA[L]||0);const pc=(PC[st]+a+120)%12;let w=du*(t<1e-6?2.2:Math.abs(t/beat-Math.round(t/beat))<1e-6?1.5:1);(M[raw]=M[raw]||[]).push({pc,t,w,d:du})}t+=du}else if(el.el_type==="bar"&&has){raw++;has=false;t=0;BS={}}}}
const sh=pk>0&&raw>0?1:0,nW=Math.max(...W)+1;
const CANDS={maj:[[0,"",1],[5,"",.8],[7,"",.8],[9,"m",.45],[2,"m",.4]],mix:[[0,"",1],[10,"",.85],[5,"",.6],[7,"m",.3],[2,"m",.3]],dor:[[0,"m",1],[10,"",.85],[5,"",.55],[3,"",.5],[7,"m",.3]],aeo:[[0,"m",1],[10,"",.8],[8,"",.6],[3,"",.6],[5,"m",.5],[7,"m",.3]]};
const PKS=KS.map(k=>pkp(k)||{ton,mode});if(!PKS.length)PKS.push({ton,mode});const NP=PKS.length,SCM={maj:[0,2,4,5,7,9,11],mix:[0,2,4,5,7,9,10],dor:[0,2,3,5,7,9,10],aeo:[0,2,3,5,7,8,10]};
const C=[];PKS.forEach((K,pi)=>CANDS[K.mode].forEach(([o,q,pr])=>{const r=(K.ton+o)%12;let c=C.find(x=>x.r===r&&x.q===q);if(!c){c={o:(r-ton+12)%12,r,q,pr:0,tri:[r,(r+(q==="m"?3:4))%12,(r+7)%12],pp:new Array(NP).fill(null),ist:new Array(NP).fill(false),isd:new Array(NP).fill(false)};C.push(c)}c.pp[pi]=pr;if(o===0)c.ist[pi]=true;if(o===(K.mode==="maj"?7:10))c.isd[pi]=true}));
const partOf=q=>NP<2?0:Math.min(NP-1,Math.floor(q*NP/Math.max(1,W.length)));
const sc=(notes,c)=>{let s=0,tw=0;for(const n of notes){tw+=n.w;s+=n.w*(n.pc===c.tri[0]?1.25:n.pc===c.tri[2]?1:n.pc===c.tri[1]?1:(n.pc===(c.r+10)%12&&c.q!=="m")?-.2:-.8)}return tw?s/tw:0};
const FLx=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"],SHx=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],relx=(ton+(mode==="maj"?0:mode==="mix"?5:mode==="dor"?10:3))%12,nmX=c=>([5,10,3,8,1,6].includes(relx)?FLx:SHx)[c.r]+c.q;
const AV=[];(avoid||[]).forEach(g=>{try{const E=gridFlat(g);if(E.length!==W.length)return;let prev="";E.forEach((gi,q)=>{const ms=(g.m[gi]||[]).map(x=>x==="%"?"%":chSh(x).c);for(let k=0;k<nS;k++){let c;if(!ms.length||(ms.length===1&&ms[0]==="%"))c=prev;else{const e=ms[Math.min(ms.length-1,Math.floor(k*ms.length/nS))];c=e==="%"?prev:e}if(c){prev=c;const ix=q*nS+k;(AV[ix]=AV[ix]||new Set()).add(c)}}})}catch(e){}});const pen=(avoid&&avoid.pen)||0;let sd=(avoid&&avoid.seed)||0;const rnd=()=>{sd=(sd*9301+49297)%233280;return sd/233280};
const slots=[];for(let q=0;q<W.length;q++){const m=W[q],notes=M[m+sh]||[];for(let k=0;k<nS;k++){const ns=notes.filter(n=>n.t>=k*sl-1e-6&&n.t<(k+1)*sl-1e-6),p=q%8,last=q===W.length-1;slots.push({m,k,v:C.map(c=>{let v=ns.length?sc(ns,c):0;const pi=partOf(q);v+=c.pp[pi]!=null?c.pp[pi]*.16:-.3;if(c.ist[pi]&&((p===7&&k===nS-1)||(p===0&&k===0)))v+=p===7?.55:.3;if(c.ist[NP-1]&&last&&k===nS-1)v+=1;if(c.isd[pi]&&p===3&&k===nS-1)v+=.15;if(c.isd[pi]&&p===6&&k===nS-1)v+=.12;if(pen){const A=AV[q*nS+k];if(A&&A.has(nmX(c)))v-=pen;v+=(rnd()-.5)*.1}return v}),ns})}}
const cB=rich?.12:.2,cM=rich?.32:.5;let D=slots[0].v.map(x=>({s:x,b:[]}));const BK=[];
for(let i=1;i<slots.length;i++){const bar=slots[i].k===0,cost=bar?cB:cM,nd=[],bk=[];for(let j=0;j<C.length;j++){let bs=-1e9,bj=0;for(let q=0;q<C.length;q++){const s=D[q].s-(q===j?0:cost);if(s>bs){bs=s;bj=q}}nd.push({s:bs+slots[i].v[j]});bk.push(bj)}D=nd;BK.push(bk)}
let j=0,bs=-1e9;D.forEach((x,q)=>{if(x.s>bs){bs=x.s;j=q}});const ch=new Array(slots.length);ch[slots.length-1]=j;for(let i=slots.length-1;i>0;i--){j=BK[i-1][j];ch[i-1]=j}
const FL=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"],SH=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],rel=(ton+(mode==="maj"?0:mode==="mix"?5:mode==="dor"?10:3))%12,useF=[5,10,3,8,1,6].includes(rel),nm=c=>(useF?FL:SH)[c.r]+c.q;
const SCP=PKS.map(K=>SCM[K.mode].map(x=>(x+K.ton)%12));
const col7=(c,ns,q)=>{if(!col)return nm(c);const SC=SCP[partOf(q)];const s10=(c.r+10)%12,s11=(c.r+11)%12,sev=SC.includes(s11)&&c.q!=="m"?s11:s10;if(!SC.includes(sev))return nm(c);const has=ns.some(n=>n.pc===sev),clash=ns.some(n=>n.w>.06&&(n.pc===(sev+1)%12||n.pc===(sev+11)%12));if(!has&&clash)return nm(c);return nm(c)+(c.q==="m"?"7":sev===s11?"maj7":"7")};
const P=[];for(let q=0;q<W.length;q++){const cs=[];for(let k=0;k<nS;){let e=k;const ci=ch[q*nS+k];while(e+1<nS&&ch[q*nS+e+1]===ci)e++;let ns=[];for(let z=k;z<=e;z++)ns=ns.concat(slots[q*nS+z].ns);const nmC=col7(C[ci],ns,q);for(let z=k;z<=e;z++)cs.push(nmC);k=e+1}let out;if(cs.every(x=>x===cs[0]))out=[cs[0]];else if(nS===2)out=cs;else out=cs.map((x,i)=>i&&x===cs[i-1]?"%":x);P.push(out)}
const Q=P.map((x,i)=>i%8&&x.length===1&&P[i-1].length===1&&P[i-1][0]===x[0]?["%"]:x);
const fb=foldBlocks(Q);if(!fb.rep.some(x=>x>1))delete fb.rep;try{fb.mel=fb.src.map(q=>M[W[q]+sh]||[]);fb.ml=ml;fb.beat=beat;fb.scale=SCP[0]}catch(e){}delete fb.src;return fb}catch(e){console.log(e);return null}finally{if(d)d.remove()}}

const AH={};
/* couleurs harmoniques des grilles auto : chaque changement est vérifié avec la mélodie */
function gStyle(r,t,sty,dec,keep){const clean=x=>{if(keep)return x;const o=Object.assign({},x);delete o.mel;delete o.ml;delete o.beat;delete o.scale;delete o.src;return o};try{if(!r||!Array.isArray(r.m))return clean(r);const m=r.m.map(x=>(x||[]).slice()),mel=r.mel||[],ml=r.ml||1,bt=r.beat||.25,E8=1/8,SC=r.scale||null;
const km=/^([A-G][#b]?)\s*(\w*)/.exec(String((keysOf(t)||[])[0]||t.key||""));const ton=km?PCI[km[1]]:null,rnd=Math.random;
const QT={"":[0,4,7],m:[0,3,7],"7":[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],dim:[0,3,6,9],dim7:[0,3,6,9],m7b5:[0,3,6,10],"6":[0,4,7,9],m6:[0,3,7,9],"9":[0,4,7,10,2],sus4:[0,5,7],sus2:[0,2,7],aug:[0,4,8]};
const pz=x=>{const z=chSh(x),mm=/^([A-G][#b]?)([^\/]*)(\/.+)?$/.exec(z.c);return mm&&PCI[mm[1]]!=null?{z,r:PCI[mm[1]],root:mm[1],q:mm[2],b:mm[3]||""}:null},mk=(o,q,sh,ant)=>chMk(o.root+q+o.b,sh!=null?sh:o.z.sh,ant!=null?ant:o.z.ant);
const tones=(o,q)=>{const iv=QT[q!=null?q:o.q];return iv?new Set(iv.map(x=>(o.r+x)%12)):null};
const win=(i,a,b)=>(mel[i]||[]).filter(n=>n.t<b-1e-6&&n.t+(n.d||E8)>a+1e-6);
const strong=n=>Math.abs(n.t/bt-Math.round(n.t/bt))<1e-6||(n.d||0)>=bt-1e-6;
const fits=(T,ns,min,soft)=>{if(!T)return false;let w=0,inw=0;for(const n of ns){w+=n.w;if(T.has(n.pc))inw+=n.w;else if((soft?(n.d||0)>=bt-1e-6:strong(n))&&[1,11].some(k=>T.has((n.pc+k)%12)))return false}return !w||inw/w>=(min||0)};
const span=(i,j)=>{const n=m[i].length||1;return[j*ml/n,(j+1)*ml/n]};
const flat=i=>{for(let j=i;j>=0;j--){const A=m[j].filter(x=>x!=="%");if(A.length)return A[A.length-1]}return null};
const each=f=>m.forEach((a,i)=>a.forEach((x,j)=>{if(x==="%")return;const o=pz(x);if(!o||o.b)return;const v=f(o,i,j);if(v)m[i][j]=v}));
if(sty==="7e")each((o,i,j)=>{if(/7|9|6/.test(o.q))return;const[a,b]=span(i,j),ns=win(i,a,b),cands=o.q==="m"?["m7"]:o.q===""?["7","maj7"]:[];for(const q of cands){const sev=(o.r+(q==="maj7"?11:10))%12;if(SC&&!SC.includes(sev))continue;const inMel=ns.some(n=>n.pc===sev),p=inMel?.7:.28;if(rnd()<p&&fits(tones(o,q),ns,.35))return mk(o,q)}});
if(sty==="surf"&&ton!=null)each((o,i,j)=>{const iv=(o.r-ton+12)%12;if(![3,4,5,7].includes(iv)||o.q==="7")return;const[a,b]=span(i,j),ns=win(i,a,b);if(fits(tones(o,"7"),ns,.4))return mk(o,"7")});
if(sty==="jazz"){const useF=km&&/b/.test(km[1]);for(let i=0;i<m.length-1;i++){const a=m[i],nx=m[i+1].find(x=>x!=="%");if(!nx)continue;const real=a.filter(x=>x!=="%");if(real.length>1)continue;const pv=flat(i);if(!pv)continue;const o1=pz(pv),o2=pz(nx);if(!o1||!o2)continue;const d=(o2.r-o1.r+12)%12;if(d!==2&&d!==10)continue;const up=d===2,pc=(o1.r+(up?1:11))%12,q=up?"dim":"m7b5",nm=(up?NOTES_S:NOTES_F)[pc]+q;const ns=win(i,ml/2,ml);if(rnd()<.75&&fits(new Set(QT[q].map(x=>(pc+x)%12)),ns,.4)&&fits(tones(o1),win(i,0,ml/2),.3))m[i]=[real[0]||pv,nm]}}
if(sty==="dervish"&&ton!=null){const hasB7=SC?SC.includes((ton+10)%12):false,tonM=!(SC&&SC.includes((ton+4)%12)),tq=tonM?"m":"";
each((o,i,j)=>{const iv=(o.r-ton+12)%12,[a,b]=span(i,j),ns=win(i,a,b);
if(iv!==0&&rnd()<.35){const to={r:ton,root:o.root,q:tq,b:"",z:o.z};const tn=new Set((tonM?[0,3,7]:[0,4,7]).map(x=>(ton+x)%12));if(fits(tn,ns,.5)){const nm=NOTES_S[ton];return chMk((km&&/b/.test(km[1])?NOTES_F[ton]:km?km[1]:nm)+tq,o.z.sh,o.z.ant)}}
if(hasB7&&(iv===7)&&rnd()<.5){const r7=(ton+10)%12,T7=new Set([r7,(r7+4)%12,(r7+7)%12]);if(fits(T7,ns,.4))return chMk((km&&/b/.test(km[1])?NOTES_F:NOTES_F)[r7],o.z.sh,o.z.ant)}
if((iv===0||iv===10||iv===7)&&!/7|9|6|dim|aug|sus/.test(o.q)&&rnd()<.5){const thirds=[(o.r+3)%12,(o.r+4)%12];if(!ns.some(n=>thirds.includes(n.pc)))return mk(o,"5")}});
for(let i=1;i<m.length;i+=2){const a=m[i];if(!a.length||a[0]==="%")continue;const o=pz(a[0]),pv=flat(i-1);if(!o||o.z.ant||o.z.sh||(pv&&chSh(pv).c===o.z.c))continue;if(rnd()<.3&&fits(tones(o)||new Set([o.r,(o.r+7)%12]),win(i-1,ml-bt,ml),.3,true))m[i][0]=mk(o,o.q,0,true)}}
if(dec){for(let i=1;i<m.length;i+=2){const a=m[i];if(!a.length||a[0]==="%")continue;const o=pz(a[0]),pv=flat(i-1);if(!o||o.z.ant||o.z.sh||(pv&&chSh(pv).c===o.z.c))continue;if(rnd()<.3&&fits(tones(o)||new Set([o.r,(o.r+7)%12]),win(i-1,ml-bt,ml),.3,true))m[i][0]=mk(o,o.q,0,true)}}
return clean(Object.assign({},r,{m}))}catch(e){console.log(e);return clean(r)}}
function autoGridNew(t,rich,col){const prev=gAll(t).filter(g=>g.src==="auto"||gFull(g)).concat(AH[t.id]||[]);let r=autoGrid(t.abc,keysOf(t),rich,null,col);if(!r||!prev.length)return r;const sig=g=>JSON.stringify(gridFlat(g).map(i=>g.m[i]));const P=prev.map(sig);const diff=g=>{const a=gridFlat(g).map(i=>JSON.stringify(g.m[i]));return Math.min(...prev.map(p=>{const b=gridFlat(p).map(i=>JSON.stringify(p.m[i]));if(b.length!==a.length)return 1;let d=0;a.forEach((x,i)=>{if(x!==b[i])d++});return d/a.length}))};let pen=.3,best=r,bd=diff(r);for(let n=0;n<7&&(bd<.3||P.includes(sig(best)));n++){const av=prev.slice();av.pen=pen;av.seed=n*7919+prev.length*101+1;const x=autoGrid(t.abc,keysOf(t),rich||n%2===1,av,col);if(x){const dx=diff(x);if(dx>bd&&!P.includes(sig(x))){best=x;bd=dx}}pen*=1.6}return best}
function chordGridA(abc){try{if(typeof ABCJS==="undefined")return null;const ms=chordsOf(RAbc("*",abc)[0]);return ms?{m:ms,k:4}:null}catch(e){return null}}
function fillPct(P){let prev=false;return P.map(c=>{if(c.length){prev=true;return c}return prev?["%"]:c})}
function foldBlocks(P){const B=8,out=[];for(let i=0;i<P.length;i+=B){const b=P.slice(i,i+B),key=JSON.stringify(b),l=out[out.length-1];if(l&&l.key===key&&b.length===B&&l.b.length===B)l.n++;else out.push({b,key,n:1,i})}return{m:out.flatMap(x=>x.b),k:4,rep:out.map(x=>x.n),src:out.flatMap(x=>x.b.map((_,j)=>x.i+j))}}
function chordGridFull(abc){let d=null;try{if(typeof ABCJS==="undefined"||!document.body)return null;d=document.createElement("div");d.style.cssText="position:absolute;left:-9999px;top:0;width:700px;visibility:hidden";document.body.appendChild(d);const tn=RAbc(d,abc,{add_classes:true})[0],ms=chordsOf(tn);if(!ms)return null;prep(tn);const T=tn.noteTimings,mm=measMap(tn);if(!T||!T.length||!mm.length||!tn._mpw)return null;
const W=ordOf(T,mm).W;if(!W.length)return null;return foldBlocks(fillPct(W.map(i=>ms[Math.min(i,ms.length-1)]||[])))}catch(e){return null}finally{if(d)d.remove()}}
function ordOf(T,mm){const ord=[],W=[];let prev=-1,o=-1;for(const ev of T){let i=-1;if(ev.startChar!=null&&mm.length){let a=0,z=mm.length-1;while(a<z){const m=(a+z+1)>>1;if(mm[m].s<=ev.startChar)a=m;else z=m-1}i=mm[a].i}if(i<0){ord.push(Math.max(0,o));continue}if(i!==prev){o++;W.push(i);prev=i}ord.push(o)}return{ord,W}}
function measMap(tn){const mm=[];let idx=0,has=false;for(const ln of tn.lines||[]){if(!ln.staff)continue;const v=ln.staff[0]&&ln.staff[0].voices&&ln.staff[0].voices[0];if(!v)continue;for(const el of v){if(el.el_type==="note"){has=true;if(el.startChar!=null)mm.push({s:el.startChar,i:idx})}else if(el.el_type==="bar"&&has){idx++;has=false}}}
let pk=0;try{pk=+tn.getPickupLength()||0}catch(e){}if(pk>0&&idx>0)mm.forEach(x=>x.i=Math.max(0,x.i-1));mm.sort((a,b)=>a.s-b.s);return mm}
function abcNoCh(abc){const L=String(abc||"").replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));if(ki<0)return String(abc||"");return L.map((l,i)=>i<=ki||/^\s*[wW]:/.test(l)?l:l.replace(/"[A-G][^"]*"/g,"")).join("\n")}
/* accords au-dessus des portées : tous à la même hauteur sur une ligne, au-dessus des barres de croches */
function chAlign(E){if(!E||!E.querySelectorAll)return;const G={};E.querySelectorAll("text.abcjs-chord").forEach(t=>{const m=/abcjs-l(\d+)/.exec(t.getAttribute("class")||""),k=m?m[1]:"0";(G[k]=G[k]||[]).push(t)});Object.values(G).forEach(L=>{const ys=L.map(t=>parseFloat(t.getAttribute("y"))).filter(y=>!isNaN(y));if(!ys.length)return;const y=Math.min(...ys)-2;L.forEach(t=>t.setAttribute("y",y))})}
/* partition affichée d’un morceau : accords de l’ABC, ou à défaut ceux de la grille (sans modifier l’ABC) */
function scAbc(t){const A=Versions.getShownAbc(t);if(t.chHide)return abcNoCh(A);if(!abcHasCh(A)&&typeof gHas==="function"&&gHas(t)){try{const g=gAll(t)[0],w=g&&abcWithChords(A,g,null);if(w)return w}catch(e){}}return A}

function abcHasCh(abc){const L=String(abc||"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));return ki>=0&&L.slice(ki+1).some(l=>!/^\s*[wW]:/.test(l)&&/"[A-G][^"]*"/.test(l))}
function abcWithChords(abc,g,only){let d=null;try{if(typeof ABCJS==="undefined"||!g||!Array.isArray(g.m)||!document.body)return null;let clean="";const rem=[];{const L=String(abc||"").replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));if(ki<0)clean=String(abc||"");else L.forEach((l,i)=>{if(i)clean+="\n";if(i<=ki||/^\s*[wW]:/.test(l)){clean+=l;return}let last=0;l.replace(/"[A-G][^"]*"/g,(mt,off)=>{clean+=l.slice(last,off);rem.push({cp:clean.length,x:mt});last=off+mt.length;return mt});clean+=l.slice(last)})}d=document.createElement("div");d.style.cssText="position:absolute;left:-9999px;top:0;width:700px;visibility:hidden";document.body.appendChild(d);const tn=RAbc(d,clean,{add_classes:true})[0];if(!tn)return null;prep(tn);const T=tn.noteTimings,mm=measMap(tn);if(!T||!T.length||!mm.length)return null;const W=ordOf(T,mm).W;let E=gridFlat(g),use=E.length===W.length,wr=false;const fit=L=>{const B=8,nb=Math.ceil((g.m||[]).length/B),rp=g.rep||[],opt=[];for(let q=0;q<nb;q++){const n=rp[q]||1;opt.push(n>1?[n,1]:[1,2])}let best=null;if(nb&&nb<=10){for(let mk=0;mk<(1<<nb);mk++){let len=0,ch=0;const ns=[];for(let q=0;q<nb;q++){const n=opt[q][(mk>>q)&1];ns.push(n);if((mk>>q)&1)ch++;len+=n*(Math.min(g.m.length,q*B+B)-q*B)}if(len===L&&(!best||ch<best.ch))best={ns,ch}}}if(!best)return null;const R=[];best.ns.forEach((n,q)=>{for(let c=0;c<n;c++)for(let i=q*B;i<Math.min(g.m.length,q*B+B);i++)R.push(i)});return R};
if(!use){const nWr=W.length?Math.max(...W)+1:0;if(nWr&&nWr<W.length&&E.length===nWr){use=true;wr=true}else{const f=fit(W.length);if(f){E=f;use=true}else if(nWr&&nWr<W.length){const f2=fit(nWr);if(f2){E=f2;use=true;wr=true}}}}
const mf=tn.getMeterFraction?tn.getMeterFraction():{num:4,den:4},ml=mf.num/mf.den;let pk=0;try{pk=+tn.getPickupLength()||0}catch(e){}
const N=[];let raw=0,has=false,t=0;const DU=mkDur();for(const ln of tn.lines||[]){if(!ln.staff)continue;const v=ln.staff[0]&&ln.staff[0].voices&&ln.staff[0].voices[0];if(!v)continue;for(const el of v){if(el.el_type==="note"){has=true;if(el.startChar!=null)N.push({s:el.startChar,m:raw,t});t+=DU(el)}else if(el.el_type==="bar"&&has){raw++;has=false;t=0}}}
const sh=pk>0&&raw>0?1:0;const by={};N.forEach(n=>{n.m-=sh;if(n.m>=0)(by[n.m]=by[n.m]||[]).push(n)});
const first={};W.forEach((w,q)=>{if(!(w in first))first[w]=q});const ins=new Map();
const kx=!use&&W.length&&E.length%W.length===0?E.length/W.length:1,PB=W.length%8===0?8:4;const giOf=w=>{w=+w;if(wr)return w<E.length?E[w]:w;if(!(w in first))return w;const q=first[w];if(use)return E[q];if(kx>1){const z=Math.floor(q/PB)*PB*kx+q%PB;if(z<E.length)return E[z]}return w};for(const w of Object.keys(by)){const gi=giOf(w);if(only&&!only.has(gi))continue;const c=(g.m[gi]||[]).filter(x=>x),n=c.length;if(!n)continue;const SS=chStarts(c,ml);c.forEach((x,k)=>{if(x==="%")return;const neg=SS[k]<0&&by[+w-1],tg=neg?ml+SS[k]/8:Math.max(0,SS[k])/8,nt=(neg?by[+w-1]:by[w]).find(o=>o.t>=tg-1e-6);if(nt&&!ins.has(nt.s))ins.set(nt.s,chSh(x).c)})}
if(!ins.size)return null;const put=[...ins.entries()].map(([p,x])=>[p,'"'+x+'"']);if(only){const Ns=N.slice().sort((a,b)=>a.s-b.s);rem.forEach(r=>{const n=Ns.find(o=>o.s>=r.cp);if(!n||n.m<0||!only.has(giOf(n.m)))put.push([r.cp,r.x])})}let out=clean;put.sort((a,b)=>b[0]-a[0]).forEach(([p,x])=>{out=out.slice(0,p)+x+out.slice(p)});return out}catch(e){return null}finally{if(d)d.remove()}}
function chordGrid(abc){return chordGridFull(abc)||chordGridA(abc)||chordGridT(abc)}
function chordGridT(abc){try{const L=String(abc||"").replace(/\r/g,"").split("\n"),ki=L.findIndex(l=>/^K:/.test(l));if(ki<0)return null;let body=L.slice(ki+1).filter(l=>!/^\s*[A-Za-z]:(?![|:])/.test(l)&&!/^\s*%/.test(l)).join("\n");
const ms=[];let ch=[],note=false,any=false,i=0,prev="";const push=()=>{if(note)ms.push(ch.slice(0,4));ch=[];note=false};
while(i<body.length){const c=body[i];
if(c==='"'){const j=body.indexOf('"',i+1);if(j<0)break;const x=body.slice(i+1,j).trim();if(CHRE.test(x)){if(ch[ch.length-1]!==x)ch.push(x);any=true}i=j+1;prev="";continue}
if(c==="!"){const j=body.indexOf("!",i+1);i=j<0?i+1:j+1;continue}
if(c==="+"){const j=body.indexOf("+",i+1);i=j<0?i+1:j+1;continue}
if(c==="{"){const j=body.indexOf("}",i+1);i=j<0?i+1:j+1;continue}
if(c==="%"){const j=body.indexOf("\n",i);i=j<0?body.length:j;continue}
if(c==="["){if(/^\[[A-Za-z]:/.test(body.slice(i,i+3))){const j=body.indexOf("]",i);i=j<0?i+1:j+1;continue}if(body[i+1]==="|"){push();i+=2;prev="|";continue}if(/\d/.test(body[i+1]||"")){i+=2;continue}i++;continue}
if(c==="|"||c===":"){if(c===":"&&body[i+1]!=="|"&&body[i+1]!==":"&&prev!=="|"){i++;continue}push();while(i<body.length&&/[|:\]]/.test(body[i]))i++;if(/[12]/.test(body[i]||""))i++;prev="|";continue}
if(/[A-Ga-gzxZ]/.test(c))note=true;
prev=c;i++}
push();return any&&ms.length?{m:ms,k:4}:null}catch(e){return null}}
const NOTES_S=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],NOTES_F=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"],PCI={C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11};
/* ===== 5.1 β9 : accords « habituels » — appris de tes grilles, par tonalité et mode.
   Chaque accord est retenu par sa place dans la tonalité (ex. D/F# en Sol = V avec la tierce à la basse),
   donc ce que tu joues souvent en Sol t’est aussi proposé en Ré, La… dans le même mode. Idem pour les positions (diagrammes). ===== */
const HMDN=m=>{m=String(m||"").toLowerCase();if(m===""||/^(maj|ion)/.test(m))return"maj";if(m==="m"||m==="mi"||/^(min|aeo)/.test(m))return"min";return m.slice(0,3)};
const HMDC=m=>["min","dor","phr"].includes(m)?"m":"M";
function keyRM(key){const m=String(key||"").trim().match(/^([A-G][#b]?)\s*(\w*)/i);if(!m)return null;const r=PCI[m[1][0].toUpperCase()+m[1].slice(1)];if(r==null)return null;const md=HMDN(m[2]),add={mix:5,dor:10,min:3,lyd:7,phr:8}[md]||0,mt=(r+add)%12;return{r,md,N:[5,10,3,8,1].includes(mt)?NOTES_F:NOTES_S}}
let HABV=null;
function chHabits(key,curId){const K=keyRM(key);HABV={};if(!K)return{list:[],n:0};const sc={},tunes=new Set();
(S.tunes||[]).forEach(t=>{const k=keyRM(t.key);gAll(t).filter(g=>!g.from&&gFull(g)).forEach(g=>{const dv=g.dv&&g.dv[DGTUN];if(dv)Object.entries(dv).forEach(([n,f])=>{(HABV[n]=HABV[n]||{})[f]=(HABV[n][f]||0)+1});if(!k)return;const w=k.md===K.md?1:HMDC(k.md)===HMDC(K.md)?.3:0;if(!w)return;if(k.md===K.md)tunes.add(String(t.id));const seen=new Set();
 (g.m||[]).forEach(b=>(b||[]).forEach(x=>{if(!x||x==="%")return;const c=transChord(chSh(x).c,-(g.capo||0)*0),mm=/^([A-G][#b]?)([^\/]*)(?:\/([A-G][#b]?))?$/.exec(chSh(x).c);if(!mm)return;const pr=PCI[mm[1]],pb=mm[3]!=null?PCI[mm[3]]:null;if(pr==null)return;const tok=((pr-k.r+12)%12)+"|"+mm[2]+"|"+(pb==null?"":(pb-k.r+12)%12);const o=sc[tok]=sc[tok]||{t:0,o:0};o.o+=w;if(!seen.has(tok)){seen.add(tok);o.t+=w}}))})});
const L=Object.entries(sc).map(([tok,o])=>({tok,s:o.t*3+Math.log(1+o.o)})).sort((a,b)=>b.s-a.s).filter(x=>x.s>=3).slice(0,8).map(x=>{const[d,q,bs]=x.tok.split("|");return K.N[(K.r+ +d)%12]+q+(bs!==""?"/"+K.N[(K.r+ +bs)%12]:"")});return{list:L,n:tunes.size}}
function dgHabPick(name){const o=HABV&&HABV[name];if(!o)return null;let best=null,bn=0;for(const f in o)if(o[f]>bn){bn=o[f];best=f}return best?dgArr(best,DGL(DGTUN)):null}
function gPal(key){const m=String(key||"").trim().match(/^([A-G][#b]?)\s*(\w*)/i);if(!m)return["C","F","G","Am"];const r=PCI[m[1][0].toUpperCase()+m[1].slice(1)];if(r==null)return["C","F","G","Am"];const md=m[2]==="m"||m[2].toLowerCase()==="mi"?"min":m[2].toLowerCase().slice(0,3),add={mix:5,dor:10,min:3,aeo:3,lyd:7,phr:8}[md]||0,mt=(r+add)%12,N=[5,10,3,8,1].includes(mt)?NOTES_F:NOTES_S;
const ch=[[0,""],[2,"m"],[4,"m"],[5,""],[7,""],[9,"m"]].map(([d,q])=>N[(mt+d)%12]+q),ton=N[r]+(["min","aeo","dor","phr"].includes(md)?"m":""),b7=N[(r+10)%12];
let out=[ton,...ch.filter(x=>x!==ton)];if(!out.includes(b7))out.push(b7);{const v3=N[(mt+7)%12]+"/"+N[(mt+11)%12];if(!out.includes(v3))out.push(v3)}if(!["min","aeo","dor","phr"].includes(md)){const i3=N[r]+"/"+N[(r+4)%12];if(!out.includes(i3))out.push(i3)}
/* 5.1 β2 : rangés en montant depuis la tonique, d’après la note de basse (l’accord renversé se place à sa basse : D/F# après F#m) */const bass=x=>{const mm=/^([A-G][#b]?)[^\/]*(?:\/([A-G][#b]?))?$/.exec(x);const n=mm?(mm[2]||mm[1]):"C";return((PCI[n]-r)%12+12)%12};return out.map((x,k)=>({x,k,b:bass(x),s:/\//.test(x)?1:0})).sort((a,b)=>a.b-b.b||a.s-b.s||a.k-b.k).map(o=>o.x)}
/* CHPREF : ♭ ou ♯ imposés par la tonalité d’arrivée d’une chanson transposée (le temps d’un affichage) */let CHPREF=null;
function transChord(x,n){x=String(x);if(x==="%"||!n)return x;{const z0=chSh(x);if(z0.sh||z0.ant)return chMk(transChord(z0.c,n),z0.sh,z0.ant)}const f=(r,sh,fl)=>{const pc=PCI[r[0].toUpperCase()+r.slice(1)];if(pc==null)return r;const q=((pc+n)%12+12)%12;return CHPREF==="f"?NOTES_F[q]:CHPREF==="s"?NOTES_S[q]:sh?NOTES_S[q]:fl?NOTES_F[q]:["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"][q]};
const m=x.match(/^([A-G][#b]?)([^\/]*)(?:\/([A-G][#b]?))?$/);if(!m)return x;const sh=/#/.test(m[1])||/#/.test(m[3]||""),fl=/^.b/.test(m[1])||/^.b/.test(m[3]||"");return f(m[1],sh,fl)+m[2]+(m[3]?"/"+f(m[3],sh,fl):"")}
/* chSh, chTxt, chRaw, chMk (décalages d’un accord) : js/core/grid-model.js */
function chStarts(c,ml){const n=c.length,E8=Math.max(1,Math.round(ml*8)),bt=E8%3===0?3:2;return c.map((x,j)=>{if(x==="%")return Math.round(j/n*E8);const z=chSh(x),a=z.ant*bt;return Math.max(Math.min(-1,a-1),Math.min(E8-1,Math.round(j/n*E8)+z.sh+a))})}
/* notation des accords (Δ ø ° +) et accords de transition */
const CHSYM=()=>{try{return localStorage.getItem("tc_chn")!=="txt"}catch(e){return true}};
function chDisp(x){x=String(x);if(!CHSYM())return x;return x.replace(/^([A-G][#b]?)([^\/]*)/,(a,r,q)=>r+q.replace(/^maj7/,"Δ7").replace(/^maj9/,"Δ9").replace(/^maj/,"Δ").replace(/^m7b5/,"ø7").replace(/^dim7/,"°7").replace(/^dim/,"°").replace(/^aug/,"+"))}
const chUnSym=x=>String(x).replace(/^([A-G][#b]?)([^\/]*)/,(a,r,q)=>r+q.replace(/^Δ7?/,"maj7").replace(/^ø7?/,"m7b5").replace(/^°7/,"dim7").replace(/^°/,"dim").replace(/^\+/,"aug"));
function gTrans(key){const m=String(key||"").trim().match(/^([A-G][#b]?)\s*(\w*)/i);if(!m)return[];const r=PCI[m[1][0].toUpperCase()+m[1].slice(1)];if(r==null)return[];const md=m[2].toLowerCase().slice(0,3);
const SC={mix:[0,2,4,5,7,9,10],dor:[0,2,3,5,7,9,10],min:[0,2,3,5,7,8,10],aeo:[0,2,3,5,7,8,10],m:[0,2,3,5,7,8,10],lyd:[0,2,4,6,7,9,11],phr:[0,1,3,5,7,8,10],loc:[0,1,3,5,6,8,10]}[md]||[0,2,4,5,7,9,11];
const add={mix:5,dor:10,min:3,aeo:3,m:3,lyd:7,phr:8,loc:1}[md]||0,mt=(r+add)%12,N=[5,10,3,8,1].includes(mt)?NOTES_F:NOTES_S;
const q7=d=>{const iv=k=>(SC[(d+k)%7]-SC[d]+12)%12,t=iv(2),f=iv(4),s7=iv(6);return t===4&&f===7&&s7===11?"maj7":t===4&&f===7&&s7===10?"7":t===3&&f===7?"m7":t===3&&f===6?"m7b5":t===4?"maj7":"m7"};
const out=[];for(let k=0;k<12;k++){const pc=(r+k)%12,d=SC.indexOf(k);if(d>=0){out.push(N[pc]+q7(d));continue}
if(k===10&&!SC.includes(10)){out.push(N[pc]);continue}if(k===6&&SC.includes(5)&&SC.includes(7)){out.push(N[pc]+"m7b5");continue}
const nx=SC.indexOf((k+1)%12);const tq=nx>=0?q7(nx):"";out.push((tq==="m7b5"?N[pc]+"m7b5":NOTES_S[pc]+"dim"))}return out}
/* (grilles d’accords : déplacé dans js/features/grids/display.js) */
