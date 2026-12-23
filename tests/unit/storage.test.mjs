/* Registre des clés de stockage (js/core/storage.js) : chaque clé utilisée par le code y est déclarée, et chaque clé déclarée est utilisée */
import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import path from "node:path";import {charge,SRC} from "./charge.mjs";
const K=charge("js/core/storage.js").json("TC_KEYS"),noms=Object.keys(K);
/* tout le code de js/ (legacy, core, services, features…) */
const js=d=>fs.readdirSync(path.join(SRC,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?js(path.join(d,e.name)):e.name.endsWith(".js")?[fs.readFileSync(path.join(SRC,d,e.name),"utf8")]:[]);
const code=js("js").join("\n").replace(/^const TC_KEYS=\{[\s\S]*?\n\};/m,"");
/* clés écrites en dur ("tc_…"), hors tables et fonctions Supabase (/rest/v1/…), et clés construites avec KEY (KEY+"_…") */
const serveur=new Set([...code.matchAll(/\/rest\/v1\/(?:rpc\/)?(tc_\w+)/g)].map(m=>m[1]));/* noms de tables et de fonctions du serveur, pas des clés */
const vues=new Set();for(const m of code.matchAll(/(\/rest\/v1\/(?:rpc\/)?)?"(tc_\w+)"/g))if(!m[1]&&!serveur.has(m[2]))vues.add(m[2]);
for(const m of code.matchAll(/\$\{KEY\}(_\w+?)(_p_\$\{id\})?`/g))vues.add("sessioncat"+m[1]+(m[2]?"_p_*":""));/* shared/legacy-profiles.js */
for(const m of code.matchAll(/KEY\+"(_\w+)"(\+)?/g))vues.add("sessioncat"+m[1]+(m[2]?"*":""));
for(const m of code.matchAll(/\bKEY = "(sessioncat_\w+)"/g))vues.add(m[1]);/* écrans réécrits : shared/storage.js */
for(const m of code.matchAll(/STORAGE_NAME = "(_\w+)"/g))vues.add("sessioncat"+m[1]);/* écrans réécrits : readStored / writeStored */
for(const m of code.matchAll(/CK0\+"(_\w+)"\+/g))vues.add("sessioncat_cloud"+m[1]+"*");
const declare=k=>noms.includes(k);
test("chaque clé utilisée est déclarée",()=>{assert.deepEqual([...vues].filter(k=>!declare(k)).sort(),[])});
test("chaque clé déclarée est utilisée",()=>{const extra=new Set(["sessioncat","sessioncat_cloud","sessioncat_syncbase","sessioncat_pr"]);/* via KEY, CK0, SYK, PRK */
  assert.deepEqual(noms.filter(k=>!vues.has(k)&&!extra.has(k)).sort(),[])});
test("chaque clé a une description",()=>{for(const k of noms)assert.ok(String(K[k]).length>5,k)});
