/* Fusion à trois de la synchro entre appareils (b = base commune, l = cet appareil, r = serveur) : sans DOM ni stockage, testée par tests/unit/sync-merge.test.mjs */
const jEq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const isObj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const kOf=o=>isObj(o)?(o.id!=null?"i:"+o.id:o.uid!=null?"u:"+o.uid:o.name!=null?"n:"+o.name:null):null;
function keyedOk(...arrs){return arrs.every(a=>Array.isArray(a)&&a.every(o=>kOf(o)!=null))}
function kList(a){const n={};return a.map(o=>{const k=kOf(o);n[k]=(n[k]||0)+1;return n[k]>1?k+"#"+n[k]:k})}
function merge3(b,l,r){if(jEq(l,r))return l;if(b!==undefined&&jEq(l,b))return r;if(b!==undefined&&jEq(r,b))return l;
if(Array.isArray(l)&&Array.isArray(r)){const B=Array.isArray(b)?b:[];
 if(keyedOk(l,r,B)&&(l.length||r.length)){const kb=kList(B),kl=kList(l),kr=kList(r),mb=new Map(B.map((o,i)=>[kb[i],o])),ml=new Map(l.map((o,i)=>[kl[i],o])),mr=new Map(r.map((o,i)=>[kr[i],o])),out=[];
  const one=k=>{const x=mb.get(k),y=ml.get(k),z=mr.get(k);if(y&&z)return merge3(x,y,z);if(y&&!z)return x&&jEq(x,y)?undefined:y;if(z&&!y)return x&&jEq(x,z)?undefined:z;return undefined};
  l.forEach((o,i)=>{const v=one(kl[i]);if(v!==undefined)out.push(v)});r.forEach((o,i)=>{const k=kr[i];if(!ml.has(k)){const v=one(k);if(v!==undefined)out.push(v)}});return out}
 if([l,r,B].every(a=>a.every(x=>x==null||typeof x!=="object")&&new Set(a.map(String)).size===a.length)){const sb=new Set(B.map(String)),sl=new Set(l.map(String)),sr=new Set(r.map(String)),out=[];const add=x=>{const s=String(x);if(out.some(y=>String(y)===s))return;const inB=sb.has(s),inL=sl.has(s),inR=sr.has(s);if(inB&&(!inL||!inR))return;out.push(x)};l.forEach(add);r.forEach(add);return out}
 if(b===undefined){if(!l.length)return r;if(!r.length)return l}return l}
if(isObj(l)&&isObj(r)){const B=isObj(b)?b:{},out={};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{const hl=k in l,hr=k in r,hb=k in B;if(hl&&hr){out[k]=merge3(hb?B[k]:undefined,l[k],r[k])}else if(hl){if(!(hb&&jEq(B[k],l[k])))out[k]=l[k]}else{if(!(hb&&jEq(B[k],r[k]))&&!hb)out[k]=r[k];else if(hb&&!jEq(B[k],r[k]))out[k]=r[k]}});return out}
return l}
