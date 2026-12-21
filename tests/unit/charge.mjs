/* Charge des fichiers de beta/js/core/ (scripts classiques, sans DOM) dans un contexte isolé, comme le navigateur les charge : node --test tests/unit/ */
import vm from "node:vm";import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";
const BETA=path.join(path.dirname(fileURLToPath(import.meta.url)),"..","..",process.env.TC_DIR||"beta");
export function charge(...fichiers){const c=vm.createContext({});for(const f of fichiers)vm.runInContext(fs.readFileSync(path.join(BETA,f),"utf8"),c,{filename:f});
/* lecture d'un nom global (const / let compris), copié en JSON pour comparer avec assert.deepEqual */
const g=n=>vm.runInContext(n,c);g.json=s=>JSON.parse(JSON.stringify(vm.runInContext(s,c)));return g}
