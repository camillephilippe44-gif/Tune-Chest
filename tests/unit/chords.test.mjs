/* Accords : lecture des noms (dgParse), nom d'un diagramme (dgName), positions (dgVoicings) */
import test from "node:test";import assert from "node:assert/strict";import {charge} from "./charge.mjs";
const g=charge("data/dgdb.js","js/core/chords.js"),P=g("dgParse"),N=g("dgName"),V=g("dgVoicings"),S=g("dgStr");
const p=n=>{const x=P(n);return x&&[x.r,x.iv.join(","),x.b,x.q].join(":")};
test("instruments",()=>{assert.deepEqual(g.json("Object.keys(DGT)"),["std","dad","man","bzke","bzk","bzka"])});
test("lecture des noms d'accords",()=>{
  assert.equal(p("C"),"0:0,4,7:0:");assert.equal(p("Cm7"),"0:0,3,7,10:0:m7");assert.equal(p("Bbmaj7"),"10:0,4,7,11:10:maj7");
  assert.equal(p("F#m7b5"),"6:0,3,6,10:6:m7b5");assert.equal(p("G7sus4"),"7:0,5,7,10:7:7sus4");assert.equal(p("D/F#"),"2:0,4,7:6:");
  assert.equal(p("A7(b9)"),"9:0,1,4,7,10:9:7b9");assert.equal(p("Cadd9"),"0:0,2,4,7:0:add9");assert.equal(p("E5"),"4:0,7:4:5")});
test("autres écritures acceptées",()=>{
  assert.equal(p("Dmin"),"2:0,3,7:2:m");assert.equal(p("Dø"),"2:0,3,6,10:2:m7b5");assert.equal(p("C°7"),"0:0,3,6,9:0:dim7");
  assert.equal(p("Ebdim7"),"3:0,3,6,9:3:dim7");assert.equal(p("G69"),"7:0,2,4,7,9:7:6/9")});
test("noms refusés",()=>{assert.equal(P("Hm"),null);assert.equal(P(""),null);assert.equal(P(null),null)});
test("nom automatique d'un diagramme",()=>{
  const n=(a,t="std",acc)=>N(a,t,acc);
  assert.equal(n([-1,3,2,0,1,0]),"C");assert.equal(n([3,2,0,0,0,3]),"G");assert.equal(n([0,2,2,1,0,0]),"E");
  assert.equal(n([-1,0,2,2,1,0]),"Am");assert.equal(n([-1,0,2,0,2,0]),"A7");assert.equal(n([-1,0,2,0,1,0]),"Am7");
  assert.equal(n([0,0,0,0,0,0],"dad"),"Dsus4");assert.equal(n([2,0,0,2],"man"),"D");assert.equal(n([-1,-1,-1,-1,-1,-1]),"")});
test("positions : la première est la position courante",()=>{
  const v=(n,t="std")=>S(V(n,t)[0]);
  assert.equal(v("G"),"320003");assert.equal(v("C"),"x32010");assert.equal(v("D"),"xx0232");assert.equal(v("Em"),"022000");
  assert.equal(v("Am"),"x02210");assert.equal(v("F"),"133211");assert.equal(v("Bm"),"x24432");assert.equal(v("A7"),"x02020");
  assert.equal(v("G","man"),"0023");assert.equal(v("D","man"),"2002");assert.equal(v("D","dad"),"000204")});
test("positions : chacune porte bien le nom demandé",()=>{
  for(const n of ["D","Am7","F#m","Bb"])for(const a of V(n,"std").slice(0,5))assert.equal(N(a,"std"),n)});
test("accord inconnu : aucune position",()=>{assert.equal(V("Xyz","std").length,0)});
