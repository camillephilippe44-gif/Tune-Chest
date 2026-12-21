/* Fusion à trois de la synchro (merge3) : b = base commune, l = cet appareil, r = serveur */
import test from "node:test";import assert from "node:assert/strict";import {charge} from "./charge.mjs";
const g=charge("js/core/sync-merge.js"),J=x=>JSON.parse(JSON.stringify(x)),M=(...a)=>J(g("merge3")(...a)); /* copie JSON : les objets viennent d’un autre contexte */
test("identiques ou un seul côté modifié",()=>{
  assert.deepEqual(M({a:1},{a:2},{a:2}),{a:2});
  assert.deepEqual(M({a:1},{a:1},{a:3}),{a:3});
  assert.deepEqual(M({a:1},{a:2},{a:1}),{a:2})});
test("objets : chaque clé fusionnée séparément",()=>{
  assert.deepEqual(M({a:1,b:2},{a:1,b:3},{a:5,b:2}),{a:5,b:3})});
test("conflit sur une même valeur : cet appareil gagne",()=>{
  assert.deepEqual(M({a:1},{a:2},{a:3}),{a:2})});
test("clé supprimée d'un côté, inchangée de l'autre : supprimée ; modifiée de l'autre : gardée",()=>{
  assert.deepEqual(M({a:1,b:2},{a:1},{a:1,b:2}),{a:1});
  assert.deepEqual(M({a:1,b:2},{a:1},{a:1,b:3}),{a:1,b:3})});
test("listes à identifiants : ajouts des deux côtés réunis",()=>{
  assert.deepEqual(J(M([{id:1,t:"x"}],[{id:1,t:"x"},{id:2,t:"y"}],[{id:1,t:"x"},{id:3,t:"z"}])),[{id:1,t:"x"},{id:2,t:"y"},{id:3,t:"z"}])});
test("listes à identifiants : suppression respectée, sauf si l'autre côté a modifié l'élément",()=>{
  assert.deepEqual(J(M([{id:1,t:"x"},{id:2,t:"y"}],[{id:1,t:"x"}],[{id:1,t:"x"},{id:2,t:"y"}])),[{id:1,t:"x"}]);
  assert.deepEqual(J(M([{id:1,t:"x"},{id:2,t:"y"}],[{id:1,t:"x"}],[{id:1,t:"x"},{id:2,t:"Y"}])),[{id:1,t:"x"},{id:2,t:"Y"}])});
test("un morceau modifié sur deux appareils : champs différents fusionnés",()=>{
  assert.deepEqual(J(M({tunes:[{id:1,title:"A",n:1}]},{tunes:[{id:1,title:"B",n:1}]},{tunes:[{id:1,title:"A",n:2}]})),{tunes:[{id:1,title:"B",n:2}]})});
test("listes de textes : ajouts et retraits des deux côtés",()=>{
  assert.deepEqual(J(M(["a","b"],["a","b","c"],["b","d"])),["b","c","d"])});
test("sans base (premier envoi) : une liste vide ne fait rien perdre",()=>{
  assert.deepEqual(J(M(undefined,[],[{id:1}])),[{id:1}]);
  assert.deepEqual(J(M(undefined,[{id:1}],[])),[{id:1}])});
