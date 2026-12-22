/* Synchro entre appareils : état local de la synchro (syOn, syBase, sySetBase, syMark), garde-fous contre les pertes (delN / delGet / delClr, tIds, syLost, sySusp), compte multi-profils (syNorm) ; la fusion elle-même est dans js/core/sync-merge.js, syncNow reste dans js/legacy/12 (dialogues). Sans DOM ; code déplacé tel quel depuis js/legacy/ (étape 6) ; testé par tests/unit/services.test.mjs */
function syOn(){const c=cGet();return!!(c&&!c.dead&&c.sync)}
function syncKick(){if(!syOn())return;clearTimeout(SYT);SYT=setTimeout(()=>syncNow(),5000)}
function syBase(){if(SYMEM)return SYMEM;try{return JSON.parse(localStorage.getItem(SYK)||"null")}catch(e){return null}}
function sySetBase(b){const j=b?JSON.stringify(b):null;SYMEM=j?JSON.parse(j):null;try{j?localStorage.setItem(SYK,j):localStorage.removeItem(SYK)}catch(e){}}
const delN=n=>{try{localStorage.setItem(KEY+"_deln",String((+localStorage.getItem(KEY+"_deln")||0)+n))}catch(e){}},delGet=()=>{try{return +localStorage.getItem(KEY+"_deln")||0}catch(e){return 0}},delClr=()=>{try{localStorage.removeItem(KEY+"_deln")}catch(e){}};
const tIds=d=>{const o=new Set();try{Object.values((d&&d.data)||{}).forEach(x=>((x&&x.tunes)||[]).forEach(t=>o.add(String(t.id))))}catch(e){}return o};
const syLost=(out,ref)=>{const a=tIds(out),b=tIds(ref);let n=0;b.forEach(k=>{if(!a.has(k))n++});return{n,ref:b.size}};
const sySusp=(out,ref)=>{const x=syLost(out,ref);return x.n>delGet()+3&&x.n>x.ref*0.2?x.n:0};
function syNorm(b){if(!ACCT||!b||!isObj(b.data)||!isObj(b.data.data)||PR.cur==="main")return b;const d=b.data,x=d.data[PR.cur];if(!x)return b;const nd=JSON.parse(JSON.stringify(d));nd.data.main=nd.data.main?merge3(undefined,nd.data.main,x):x;delete nd.data[PR.cur];nd.profiles=(nd.profiles||[]).filter(p=>p.id!==PR.cur);if(!nd.profiles.some(p=>p.id==="main"))nd.profiles.unshift({id:"main",name:(PR.list.find(p=>p.id===PR.cur)||{}).name||"Moi",photo:""});return{...b,data:nd}}
function syMark(){delClr();const c=cGet();if(c){c.slast=Date.now();delete c.serr;cSet(c)}}
