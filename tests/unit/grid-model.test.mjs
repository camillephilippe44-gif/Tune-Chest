/* Grilles : décalages d'un accord (chSh / chMk), mesures à plat (gridFlat), parties A / A′ (gridParts) */
import test from "node:test";import assert from "node:assert/strict";import {charge} from "./charge.mjs";
const g=charge("js/core/grid-model.js"),sh=g("chSh"),mk=g("chMk"),J=x=>JSON.parse(JSON.stringify(x));
test("lecture des décalages : < > croche, ^ _ temps",()=>{
  assert.deepEqual(J(sh("G")),{c:"G",sh:0,ant:0});assert.deepEqual(J(sh("G>")),{c:"G",sh:1,ant:0});assert.deepEqual(J(sh("G<<")),{c:"G",sh:-2,ant:0});
  assert.deepEqual(J(sh("Am^")),{c:"Am",sh:0,ant:-1});assert.deepEqual(J(sh("D_")),{c:"D",sh:0,ant:1});assert.deepEqual(J(sh("NC>")),{c:"NC",sh:1,ant:0})});
test("écriture des décalages, et aller-retour",()=>{
  assert.equal(mk("G",0,0),"G");assert.equal(mk("G",1,0),"G>");assert.equal(mk("G",-2,0),"G<<");assert.equal(mk("G",0,-1),"G^");
  assert.equal(mk("G",0,true),"G^");assert.equal(mk("G",1,2),"G>__");
  for(const x of ["G>^","Am<_","D7/F#>>","NC"]){const z=sh(x);assert.equal(mk(z.c,z.sh,z.ant),x)}});
test("affichage des décalages dans les champs texte",()=>{assert.equal(g("chTxt")("G>^"),"G▶←");assert.equal(g("chRaw")("G▶←"),"G>^")});
test("reprises : mesures à plat",()=>{assert.deepEqual(J(g("gridFlat")({m:[["G"],["C"],["D"],["G"]],rep:[2]})),[0,1,2,3,0,1,2,3])});
const L=p=>p&&p.map(w=>w.l).join(" ");
test("parties : 16 mesures en A A′ B B′",()=>{
  const m=[..."GCDGGCDG"].map(x=>[x]).concat([["Em"],["C"],["D"],["G"],["Em"],["C"],["D"],["G"]]);
  assert.equal(L(g("gridParts")({m,k:4})),"A A' B B'")});
test("parties : bloc de 8 mesures repris deux fois = A",()=>{assert.equal(L(g("gridParts")({m:[..."GCDGGCDG"].map(x=>[x]),rep:[2],k:4})),"A A")});
test("parties : grille trop courte ou parties coupées",()=>{
  assert.equal(g("gridParts")({m:[["G"],["C"]]}),null);
  assert.equal(g("gridParts")({m:Array.from({length:16},()=>["G"]),k:4,pp:"off"}),null)});
