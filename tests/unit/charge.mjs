/* Charge des fichiers de beta/js/core/ et beta/js/services/ (scripts classiques, sans DOM) dans un contexte isolé, comme le navigateur les charge : node --test tests/unit/*.test.mjs
   charge("a.js","b.js") ; ou charge({globaux, avant:"code JS"}, "a.js") pour fournir ce que l'appli définit ailleurs (KEY, localStorage, fetch…). */
import vm from "node:vm";import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";
export const BETA=path.join(path.dirname(fileURLToPath(import.meta.url)),"..","..",process.env.TC_DIR||"beta");
export function charge(...fichiers){const o=typeof fichiers[0]==="object"?fichiers.shift():{};const c=vm.createContext({...(o.globaux||{})});
if(o.avant)vm.runInContext(o.avant,c,{filename:"avant.js"});
for(const f of fichiers)vm.runInContext(fs.readFileSync(path.join(BETA,f),"utf8"),c,{filename:f});
/* lecture d'un nom global (const / let compris) ; g.json : copie JSON, pour comparer avec assert.deepEqual */
const g=n=>vm.runInContext(n,c);g.json=s=>JSON.parse(JSON.stringify(vm.runInContext(s,c)));return g}
/* faux localStorage (Map) */
export function faux_stockage(){const m=new Map();return{m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
/* faux fetch : rep(url, opt) rend {status, body} ; garde la liste des appels */
export function faux_fetch(rep){const appels=[];const f=async(url,opt={})=>{appels.push({url,opt});const r=await rep(url,opt)||{};const st=r.status||200,tx=r.body===undefined?"":typeof r.body==="string"?r.body:JSON.stringify(r.body);
return{ok:st>=200&&st<300,status:st,text:async()=>tx,json:async()=>JSON.parse(tx)}};f.appels=appels;return f}
