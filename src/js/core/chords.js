/* Accords : instruments (DGT), types (DGQ), lecture d’un nom (dgParse), nom d’un diagramme (dgName), positions (dgVoicings, avec DGDB de data/dgdb.js) ; sans DOM ni stockage, testé par tests/unit/chords.test.mjs */
const DGT={std:{n:"Guitare",l:"Guitare standard",s:[40,45,50,55,59,64],sp:3,min:3},dad:{n:"DADGAD",l:"Guitare DADGAD",s:[38,45,50,55,57,62],sp:3,min:4},man:{n:"Mandoline",l:"Mandoline (G D A E)",s:[55,62,69,76],sp:4,min:3},bzke:{n:"Bouzouki",l:"Bouzouki (G D A E)",s:[43,50,57,64],sp:3,min:3},bzk:{n:"Bouzouki",l:"Bouzouki (G D A D)",s:[43,50,57,62],sp:3,min:3},bzka:{n:"Bouzouki",l:"Bouzouki (A D A D)",s:[45,50,57,62],sp:3,min:3}};
/* ===== 5.2 β1 : théorie des accords — types (intervalles), noms automatiques, lecture des noms ===== */
/* [nom, intervalles, intervalles qu’on peut omettre, libellé, groupe] */
const DGQ=[["",[0,4,7],[7],"M (majeur)",0],["m",[0,3,7],[7],"m (mineur)",0],["5",[0,7],[],"5 (quinte)",0],["dim",[0,3,6],[],"dim (diminué)",0],["aug",[0,4,8],[],"aug (augmenté)",0],["sus4",[0,5,7],[],"sus4",0],["sus2",[0,2,7],[],"sus2",0],["sus2sus4",[0,2,5,7],[7],"sus2sus4",0],
["7",[0,4,7,10],[7],"7",1],["maj7",[0,4,7,11],[7],"maj7",1],["m7",[0,3,7,10],[7],"m7",1],["m(maj7)",[0,3,7,11],[7],"m(maj7)",1],["m7b5",[0,3,6,10],[],"m7♭5 (demi-dim.)",1],["dim7",[0,3,6,9],[],"dim7",1],["7sus4",[0,5,7,10],[7],"7sus4",1],["7sus2",[0,2,7,10],[7],"7sus2",1],["maj7sus2",[0,2,7,11],[7],"maj7sus2",1],
["6",[0,4,7,9],[7],"6",2],["m6",[0,3,7,9],[7],"m6",2],["add9",[0,2,4,7],[7],"add9",2],["madd9",[0,2,3,7],[7],"m(add9)",2],["add11",[0,4,5,7],[7],"add11",2],["madd11",[0,3,5,7],[7],"m(add11)",2],["6/9",[0,2,4,7,9],[7],"6/9",2],["m6/9",[0,2,3,7,9],[7],"m6/9",2],
["9",[0,2,4,7,10],[7],"9",3],["maj9",[0,2,4,7,11],[7],"maj9",3],["m9",[0,2,3,7,10],[7],"m9",3],["9sus4",[0,2,5,7,10],[7],"9sus4",3],["11",[0,2,4,5,7,10],[2,4,7],"11",3],["m11",[0,2,3,5,7,10],[2,7],"m11",3],["13",[0,2,4,7,9,10],[2,7],"13",3],["maj13",[0,2,4,7,9,11],[2,7],"maj13",3],["m13",[0,2,3,7,9,10],[2,7],"m13",3],
["7b5",[0,4,6,10],[],"7♭5",4],["7#5",[0,4,8,10],[],"7♯5",4],["7b9",[0,1,4,7,10],[7],"7♭9",4],["7#9",[0,3,4,7,10],[7],"7♯9",4],["9#11",[0,2,4,6,7,10],[7],"9♯11",4],["maj7b5",[0,4,6,11],[],"maj7♭5",4],["maj7#5",[0,4,8,11],[],"maj7♯5",4],["maj7#11",[0,4,6,7,11],[],"maj7♯11",4]];
const DGQG=["Accords de base","Septièmes","Sixtes et ajouts","Neuvièmes, onzièmes, treizièmes","Altérés"];
const DGQX={};DGQ.forEach((x,i)=>DGQX[x[0]]=i);
/* simplicité d’un type pour choisir le nom le plus naturel (plus petit = plus simple) */
const DGQS={"":0,m:0.2,"5":1.5,"7":1,m7:1.1,maj7:1.4,sus4:1.6,sus2:1.8,dim:2.2,aug:2.6,"6":2,m6:2.2,add9:2.1,madd9:2.3,"7sus4":2.4,m7b5:2.6,dim7:2.7,"9":3,m9:3.1,maj9:3.2,"6/9":3.4,add11:3.3,madd11:3.4,"7sus2":3.4,maj7sus2:3.9,sus2sus4:3.5,"m(maj7)":3.6,"9sus4":3.6,"m6/9":3.8,"11":4.5,m11:4.2,"13":4,maj13:4.4,m13:4.4,"7b9":4.2,"7#9":4.2,"7b5":4.4,"7#5":4.4,maj7b5:4.8,"maj7#5":4.8,"maj7#11":4.6,"9#11":5};
const DGN=["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"],DGP={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const DGSH=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],DGFL=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"];
/* nom d’une note : « # », « b » ou orthographe courante (Eb, F#, Bb…) */
const dgNN=(pc,acc)=>(acc==="#"?DGSH:acc==="b"?DGFL:DGN)[((pc%12)+12)%12];
/* ajouts écrits entre parenthèses : C(♯11), G7(no3)… */
const DGXL={1:"b9",2:"9",3:"#9",5:"11",6:"#11",8:"b13",9:"13",10:"7",11:"maj7"},DGXV={b9:1,"9":2,add9:2,add2:2,"2":2,"#9":3,"11":5,add11:5,add4:5,"4":5,"#11":6,b5:6,"#5":8,b13:8,"13":9,add13:9,"6":9,add6:9,"7":10,b7:10,maj7:11};
/* type d’accord écrit → forme canonique */
function dgQN(q){q=String(q||"").trim().replace(/♭/g,"b").replace(/♯/g,"#").replace(/Δ/g,"maj").replace(/[−–]/g,"m");
q=q.replace(/^min(?!or)/,"m").replace(/^minor/,"m").replace(/^mi(?!n)/,"m").replace(/^major$/,"").replace(/^maj$/,"").replace(/^M$/,"");
q=q.replace(/^M(?=\d)/,"maj").replace(/^(m|mi)M(?=\d)/,"m(maj").replace(/^m\/?maj7$/,"m(maj7)").replace(/^mmaj7$/,"m(maj7)").replace(/^m\(maj(\d+)$/,"m(maj$1)");
q=q.replace(/^ø7?$/,"m7b5").replace(/^°7$|^o7$/,"dim7").replace(/^°$|^o$/,"dim").replace(/^\+7$/,"7#5").replace(/^\+$/,"aug").replace(/^7\+$|^aug7$/,"7#5");
q=q.replace(/^sus$/,"sus4").replace(/^69$/,"6/9").replace(/^m69$/,"m6/9").replace(/^add2$/,"add9").replace(/^madd2$|^m\(add9\)$|^m\(add2\)$/,"madd9").replace(/^add4$/,"add11").replace(/^m\(add11\)$|^madd4$/,"madd11").replace(/^\(add9\)$/,"add9").replace(/^2$/,"add9");
q=q.replace(/^(7|9|13|maj7)\((b5|#5|b9|#9|#11)\)$/,"$1$2").replace(/^m7\(b5\)$/,"m7b5");return q}
/* lecture d’un nom d’accord → {r, iv (intervalles), om (omissibles), b (basse), q} */
function dgParse(name){const m=/^([A-G])([#b♯♭]?)([^\/]*)(?:\/([A-G])([#b♯♭]?))?$/.exec(String(name||"").trim());if(!m)return null;const pc=(l,a)=>(DGP[l]+(/[#♯]/.test(a)?1:/[b♭]/.test(a)?-1:0)+12)%12,r=pc(m[1],m[2]),b=m[4]?pc(m[4],m[5]):r;const q=dgQN(m[3]);
if(DGQX[q]!=null){const Q=DGQ[DGQX[q]];return{r,iv:Q[1].slice(),om:Q[2].slice(),b,q}}
/* forme libre : type connu + ajouts / omissions entre parenthèses, ou suite de jetons */
const pm=/^([^()]*)\((.*)\)$/.exec(q);let base=pm?dgQN(pm[1]):q,extra=pm?pm[2].split(/[,\s]+/).filter(Boolean):[];
let Q=DGQX[base]!=null?DGQ[DGQX[base]]:null;
if(!Q){/* devine à partir du début : m…, 7…, sus… */const mm=/^(m(?!aj))?(maj7|maj9|maj13|maj|7|9|11|13|6)?(sus2|sus4|sus)?(.*)$/.exec(base)||[];const mi=!!mm[1],ext=mm[2]||"",sus=mm[3]||"";
const iv=new Set([0,7]);if(sus)iv.add(sus==="sus2"?2:5);else iv.add(mi?3:4);if(ext==="6")iv.add(9);else if(/^maj/.test(ext))iv.add(11);else if(ext)iv.add(10);if(/9|11|13/.test(ext))iv.add(2);if(/11/.test(ext))iv.add(5);if(/13/.test(ext))iv.add(9);
String(mm[4]||"").replace(/(add|no)?([b#]?)(\d+)/g,(z,ad,ac,n)=>{const k=(ac||"")+n;if(ad==="no"){[n==="3"?(mi?3:4):n==="5"?7:-1].forEach(v=>iv.delete(v));return z}const v=DGXV[k]!=null?DGXV[k]:DGXV[n];if(v!=null){if(k==="b5")iv.delete(7);if(k==="#5")iv.delete(7);iv.add(v)}return z});
Q=[base,[...iv].sort((x,y)=>x-y),[7]]}
const iv=new Set(Q[1]),om=new Set(Q[2]);extra.forEach(t=>{t=t.replace(/^add/,"");const no=/^no(\d+)$/.exec(t);if(no){const v=no[1]==="3"?(iv.has(3)?3:4):no[1]==="5"?7:null;if(v!=null){iv.delete(v);om.delete(v)}return}const v=DGXV[t];if(v!=null){if(t==="b5"||t==="#5")iv.delete(7);iv.add(v)}});
return{r,iv:[...iv].sort((x,y)=>x-y),om:[...om].filter(v=>iv.has(v)),b,q}}
/* nom automatique d’un diagramme : {r, q, b} (b = basse, r = fondamentale) */
function dgNameP(a,tun){const T=DGT[tun].s,snd=a.map((f,i)=>f<0?null:T[i]+f).filter(x=>x!=null);if(!snd.length)return null;const pcs=[...new Set(snd.map(x=>x%12))],bass=Math.min(...snd)%12,four=T.length===4;
if(pcs.length===1)return{r:bass,q:"",b:bass,one:1};let best=null;
const cands=[bass,...pcs.filter(p=>p!==bass)];
for(const r of cands){const iv=new Set(pcs.map(p=>(p-r+12)%12)),slash=r!==bass&&!four?1:0;
DGQ.forEach(([q,F,O])=>{if(![...iv].every(v=>F.includes(v)))return;const miss=F.filter(v=>!iv.has(v));if(!miss.every(v=>O.includes(v)))return;
/* une note du type seule ne suffit pas à nommer un accord étendu : il faut la tierce (ou la sus) et la note qui le caractérise */
if(miss.length&&F.length-miss.length<2)return;let sc=DGQS[q]+miss.length*1.6+slash*(r===bass?0:3.2)+(four&&r!==bass?0.4:0);
/* préférer la fondamentale à la basse ; sinon une basse qui est une note de l’accord */if(slash&&!F.includes((bass-r+12)%12))sc+=2;
if(!best||sc<best.sc)best={sc,r,q,b:four?r:bass}})}
if(best)return best;
/* aucun type exact : type le plus proche + ajouts / omissions, fondamentale = basse (ou note la plus probable) */
for(const r of cands){const iv=new Set(pcs.map(p=>(p-r+12)%12));DGQ.forEach(([q,F,O])=>{if(DGQS[q]>3.5||q==="5")return;const miss=F.filter(v=>!iv.has(v)&&!O.includes(v)),add=[...iv].filter(v=>!F.includes(v));if(miss.length>1||add.length>2)return;
const third=F.includes(3)||F.includes(4);if(miss.some(v=>v!==3&&v!==4))return;const sc=DGQS[q]+add.length*1.5+miss.length*2+(r===bass?0:4);if(best&&sc>=best.sc)return;
const xs=add.sort((x,y)=>x-y).map(v=>DGXL[v]).concat(miss.length&&third?["no3"]:[]);best={sc,r,q:q+"("+xs.join(",")+")",b:four?r:bass}})}
return best||{r:bass,q:"?",b:bass}}
function dgName(a,tun,acc){const P=dgNameP(a,tun);if(!P)return"";return dgNN(P.r,acc)+P.q+(P.b!==P.r?"/"+dgNN(P.b,acc):"")}
const DGFIX={std:{C:"x32010",D:"xx0232",E:"022100",G:"320003",A:"x02220",F:"133211",B:"x24442",Bb:"x13331",Am:"x02210",Dm:"xx0231",Em:"022000",Bm:"x24432","F#m":"244222",Cm:"x35543",Gm:"355333",Fm:"133111",A7:"x02020",B7:"x21202",C7:"x32310",D7:"xx0212",E7:"020100",G7:"320001",F7:"131211",Am7:"x02010",Dm7:"xx0211",Em7:"022030",Bm7:"x20202","F#m7":"242222",Cmaj7:"x32000",Dmaj7:"xx0222",Fmaj7:"xx3210",Gmaj7:"320002",Amaj7:"x02120",Emaj7:"021100",Dsus4:"xx0233",Dsus2:"xx0230",Asus4:"x02230",Asus2:"x02200",Esus4:"022200","D/F#":"200232","G/B":"x20003","C/G":"332010",Cadd9:"x32030","C#m":"x46654","G#m":"466444",Abm:"466444",Ebm:"x68876","D#m":"x68876",Bbm:"x13321",Db:"x46664","C#":"x46664","F#":"244322",Gb:"244322",Gm7:"353333",Cm7:"x35343",Fm7:"131111","C#m7":"x46454","G#m7":"464444",Bb7:"x13131",Bbmaj7:"x13231",Gsus4:"330013",Dadd9:"xx0230",A5:"x022xx",D5:"xx023x",E5:"022xxx",G5:"355xxx"}};
const DGL=t=>DGT[t].s.length;
const dgStr=a=>a.map(f=>f<0?"x":f>9?"("+f+")":String(f)).join(""),dgArr=(s,n)=>{const o=[];String(s).replace(/\((\d+)\)|x|\d/g,m=>{o.push(m==="x"?-1:+m.replace(/[()]/g,""))});return o.length===(n||6)?o:null};
/* DGDB (positions d’accords, d’après chords-db, MIT) : data/dgdb.js */
/* positions d’un accord : dictionnaire (guitare standard) + recherche sur tout le manche (tous les instruments) */
const DGC={};
function dgDbList(P,tun){if(tun!=="std"||typeof DGDB==="undefined")return[];const k=P.q+(P.b!==P.r?"/"+((P.b-P.r+12)%12):""),L=DGDB[k];if(!L||!L[P.r])return[];return L[P.r].split("/").map(s=>{const[f,g]=s.split(":");const a=dgArr(f,6);if(a&&g)DGFGDB[dgStr(a)]=g;return a}).filter(Boolean)}
const DGFGDB={};
/* vérifie qu’une position correspond bien au nom (évite les positions « bizarres ») */
function dgFits(a,P,tun){const T=DGT[tun].s,N=T.length,snd=a.map((f,i)=>f<0?null:T[i]+f),idx=snd.map((x,i)=>x==null?-1:i).filter(i=>i>=0);if(idx.length<2)return false;const pcs=new Set(idx.map(i=>snd[i]%12)),need=new Set(P.iv.map(v=>(P.r+v)%12)),om=new Set((P.om||[]).map(v=>(P.r+v)%12));
for(const p of pcs)if(!need.has(p))return false;for(const p of need)if(!pcs.has(p)&&!om.has(p))return false;const bass=Math.min(...idx.map(i=>snd[i]))%12;if(P.b!==P.r)return bass===P.b;return N===4||bass===P.r||(bass===(P.r+7)%12&&idx.length<=4)}
/* note d’une position (plus petit = plus jouable / plus courant) ; null si elle ne convient pas */
function dgScore(a,base,P,tun,need,om,thirdIv,four,D,T,N){const snd=a.map((f,i)=>f<0?null:T[i]+f);const idx=snd.map((x,i)=>x==null?-1:i).filter(i=>i>=0);if(idx.length<(four?D.min:need.size<=2?2:Math.max(D.min,4)))return null;const lo=idx[0],hi=idx[idx.length-1];
/* cordes étouffées : au grave, à l’aigu, et au plus une au milieu (guitare) */let inner=0;for(let i=lo;i<=hi;i++)if(a[i]<0)inner++;if(!four&&inner>1)return null;if(four&&inner>1)return null;
const pcs=new Set(idx.map(i=>snd[i]%12));for(const p of need)if(!pcs.has(p)&&!om.has(p))return null;if(thirdIv!=null&&!pcs.has((P.r+thirdIv)%12))return null;
const bass=Math.min(...idx.map(i=>snd[i]))%12;const b5=!four&&P.b===P.r&&bass!==P.r;if(P.b!==P.r){if(bass!==P.b)return}else if(b5&&!(bass===(P.r+7)%12&&idx.length<=4&&need.size>=3))return null;
const fr=a.filter(f=>f>0);const mn=fr.length?Math.min(...fr):0,mx=fr.length?Math.max(...fr):0;if(mx-mn>D.sp)return null;if(base!=null&&fr.length&&base>0&&mn!==base)return null;
let fingers=fr.length;const atMin=a.filter(f=>f===mn&&f>0).length;let barre=false;if(atMin>1){const first=a.indexOf(mn);if(a.slice(first).every(f=>f<0||f>=mn)){fingers=fingers-atMin+1;barre=true}}if(fingers>4)return null;
const okExtra=(pc,open)=>{if(!["dad","bzk","bzka"].includes(tun)||!open)return false;const i=(pc-P.r+12)%12;return i===2||(i===5&&thirdIv==null)||i===7};let extra=0;pcs.forEach(p=>{if(!need.has(p))extra++});const miss=[...need].filter(p=>!pcs.has(p)).length;let sc=0;
sc+=fr.length?mn*0.55:0;sc-=a.filter(f=>f===0).length*(tun==="dad"?1.4:mx<=4?1.1:0.2);sc-=idx.length*(four?1.5:0.8);
if(four)sc+=bass===P.r?(/^bzk/.test(tun)?-1.6:-0.4):0;if(four)sc+=a.filter(f=>f<0).length*2;
const op=a.filter(f=>f===0).length;if(op&&mx>4)sc+=op*(mx-3)*0.7;if(b5)sc+=2.5;if(!four)for(let i=N-1;i>=0&&a[i]<0;i--)sc+=1.7;sc+=miss*1.5+extra*1.3+inner*3.2+(mx-mn)*0.5+mx*(four?0.3:0.12);if(barre)sc+=1.2;
/* doublures : au moins deux notes différentes en plus de la basse */if(pcs.size<Math.min(3,need.size))sc+=3;return sc}

function dgVoicings(name,tun){const k=tun+"|"+name;if(DGC[k])return DGC[k];const P=dgParse(name),D=DGT[tun],T=D.s,N=T.length;if(!P)return DGC[k]=[];
const need=new Set(P.iv.map(v=>(P.r+v)%12)),om=new Set((P.om||[]).map(v=>(P.r+v)%12)),thirdIv=P.iv.find(v=>v===3||v===4),four=N===4;
const okExtra=(pc,open)=>{if(!["dad","bzk","bzka"].includes(tun)||!open)return false;const i=(pc-P.r+12)%12;return i===2||(i===5&&thirdIv==null)||i===7};
const out=[],MAXB=four?10:12;for(let base=0;base<=MAXB;base++){const opts=T.map(o=>{const L=[-1];for(let f=0;f<=base+D.sp;f++){if(f>0&&f<base)continue;if(f>0&&base===0&&f>D.sp+1)continue;const pc=(o+f)%12;if(need.has(pc)||okExtra(pc,f===0))L.push(f)}return L});
const cur=[];const rec=s=>{if(s===N){ev(cur.slice(),base);return}for(const f of opts[s]){cur[s]=f;rec(s+1)}};rec(0)}
function ev(a,base){const sc=dgScore(a,base,P,tun,need,om,thirdIv,four,D,T,N);if(sc!=null)out.push({a,sc})}
out.sort((x,y)=>x.sc-y.sc);const seen=new Set(),L=[];const add=x=>{const s=dgStr(x);if(seen.has(s))return;seen.add(s);L.push(x)};
const fixed=DGFIX[tun]&&DGFIX[tun][name];if(fixed){const fa=dgArr(fixed,N);if(fa)add(fa)}
const all=out.slice();dgDbList(P,tun).filter(x=>dgFits(x,P,tun)).forEach(x=>{const v=dgScore(x,null,P,tun,need,om,thirdIv,four,D,T,N);all.push({a:x,sc:(v==null?2:v)-4})});all.sort((x,y)=>x.sc-y.sc);const lim=all.length?all[0].sc+11:0;for(const o of all){if(L.length>=14&&o.sc>lim)break;add(o.a);if(L.length>=36)break}return DGC[k]=L}
