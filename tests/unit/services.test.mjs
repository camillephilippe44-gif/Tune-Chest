/* Couche de données (js/services/) : appel Supabase, session, synchro, pseudo ; réseau et stockage simulés, aucun appel réel */
import test from "node:test";import assert from "node:assert/strict";import {charge,faux_stockage,faux_fetch} from "./charge.mjs";
const FICH=["js/core/sync-merge.js","js/services/supabase.js","js/services/sync.js","js/services/backups.js","js/services/members.js"];
/* ce que l'appli définit dans js/legacy/01-base.js */
const AVANT=`const KEY="sessioncat",CK0=KEY+"_cloud";let CK=CK0,CTP=null,MEP=null,SYMEM=null,SYK=KEY+"_syncbase",SYT=null;let PR={cur:"main",list:[{id:"main",name:"Moi"}]};const ACCT=false;`;
function app(rep,{session,horsLigne}={}){const ls=faux_stockage(),fetch=faux_fetch(rep||(()=>({body:"[]"})));
  const g=charge({globaux:{localStorage:ls,fetch,navigator:{onLine:!horsLigne,userAgent:"Mozilla/5.0 (iPhone)",maxTouchPoints:5},setTimeout,clearTimeout,console},avant:AVANT},...FICH);
  if(session)ls.setItem("sessioncat_cloud",JSON.stringify(session));return{g,ls,fetch}}
const J=x=>JSON.parse(JSON.stringify(x)),futur=()=>Date.now()+3600e3;
test("sbF : adresse, clé publique, réponse JSON",async()=>{
  const {g,fetch}=app(()=>({body:[{id:1}]}));
  assert.deepEqual(J(await g("sbF")("/rest/v1/x?select=id")),[{id:1}]);
  const a=fetch.appels[0];assert.equal(a.url,g("SB").u+"/rest/v1/x?select=id");assert.equal(a.opt.headers.apikey,g("SB").k);
  assert.equal(a.opt.headers["Content-Type"],"application/json");assert.equal(a.opt.headers.Authorization,undefined)});
test("sbF : réponse vide = null",async()=>{const {g}=app(()=>({status:204,body:""}));assert.equal(await g("sbF")("/rest/v1/x",{method:"DELETE"}),null)});
test("sbF : erreur du serveur avec son message, son statut et son code",async()=>{
  const {g}=app(()=>({status:409,body:{message:"duplicate key",code:"23505"}}));
  await assert.rejects(g("sbF")("/rest/v1/x"),e=>e.message==="duplicate key"&&e.status===409&&e.code==="23505")});
test("sbF : erreur sans message",async()=>{const {g}=app(()=>({status:500,body:""}));await assert.rejects(g("sbF")("/rest/v1/x"),/Erreur 500/)});
test("sbF connecté : jeton valide envoyé",async()=>{
  const {g,fetch}=app(null,{session:{at:"JETON",rt:"R",exp:futur(),uid:"u1"}});await g("sbF")("/rest/v1/x",{},true);
  assert.equal(fetch.appels.length,1);assert.equal(fetch.appels[0].opt.headers.Authorization,"Bearer JETON")});
test("sbF connecté sans session : « Session expirée », aucun appel",async()=>{
  const {g,fetch}=app();await assert.rejects(g("sbF")("/rest/v1/x",{},true),e=>e.auth===1&&/Session expirée/.test(e.message));assert.equal(fetch.appels.length,0)});
test("jeton expiré : renouvelé une seule fois pour deux appels simultanés",async()=>{
  const {g,fetch,ls}=app(u=>/token\?grant_type=refresh_token/.test(u)?{body:{access_token:"NEUF",refresh_token:"R2",expires_in:3600,user:{id:"u1",email:"a@b.c"}}}:{body:"[]"},{session:{at:"VIEUX",rt:"R1",exp:Date.now()-1000,uid:"u1"}});
  await Promise.all([g("sbF")("/rest/v1/a",{},true),g("sbF")("/rest/v1/b",{},true)]);
  const ren=fetch.appels.filter(a=>/grant_type=refresh_token/.test(a.url));assert.equal(ren.length,1);assert.equal(JSON.parse(ren[0].opt.body).refresh_token,"R1");
  assert.deepEqual(fetch.appels.filter(a=>a.url.includes("/rest/")).map(a=>a.opt.headers.Authorization),["Bearer NEUF","Bearer NEUF"]);
  const c=JSON.parse(ls.getItem("sessioncat_cloud"));assert.equal(c.at,"NEUF");assert.equal(c.rt,"R2");assert.equal(ls.getItem("sessioncat_hadacc"),"1")});
test("jeton refusé par le serveur : session marquée morte",async()=>{
  const {g,ls}=app(()=>({status:400,body:{error:"invalid_grant"}}),{session:{at:"V",rt:"R",exp:Date.now()-1000}});
  assert.equal(await g("cTok")(),null);assert.equal(JSON.parse(ls.getItem("sessioncat_cloud")).dead,1)});
test("cErr : messages lisibles",()=>{
  assert.equal(app(null,{horsLigne:true}).g("cErr")(new Error("x")),"Pas de connexion internet.");
  const e=app().g("cErr");assert.equal(e(new Error("Failed to fetch")),"Pas de connexion internet.");
  assert.match(e({message:"x",status:429}),/Trop de demandes/);assert.match(e(new Error("Token has expired or is invalid")),/Code incorrect ou expiré/);
  assert.equal(e(new Error("autre")),"autre")});
test("synchro : base gardée en mémoire et sur l’appareil",()=>{
  const {g,ls}=app();g("sySetBase")({rev:3,data:{a:1}});assert.deepEqual(JSON.parse(ls.getItem("sessioncat_syncbase")),{rev:3,data:{a:1}});
  assert.deepEqual(J(g("syBase")()),{rev:3,data:{a:1}});g("sySetBase")(null);assert.equal(ls.getItem("sessioncat_syncbase"),null);assert.equal(g("syBase")(),null)});
test("synchro : syOn suit le réglage du compte",()=>{
  assert.equal(app().g("syOn")(),false);assert.equal(app(null,{session:{sync:true}}).g("syOn")(),true);assert.equal(app(null,{session:{sync:true,dead:1}}).g("syOn")(),false)});
const doc=n=>({data:{main:{tunes:Array.from({length:n},(_,i)=>({id:i}))}}});
test("garde-fou : une perte importante et inexpliquée est signalée",()=>{
  const {g}=app();assert.deepEqual(J(g("syLost")(doc(10),doc(20))),{n:10,ref:20});
  assert.equal(g("sySusp")(doc(10),doc(20)),10);assert.equal(g("sySusp")(doc(17),doc(20)),0)});
test("garde-fou : les suppressions volontaires sont décomptées",()=>{
  const {g,ls}=app();g("delN")(8);g("delN")(2);assert.equal(ls.getItem("sessioncat_deln"),"10");assert.equal(g("sySusp")(doc(10),doc(20)),0);
  g("syMark")();assert.equal(g("delGet")(),0)});
test("pseudo : longueur vérifiée avant tout envoi",async()=>{
  const {g,fetch}=app(null,{session:{at:"J",exp:futur(),uid:"u1"}});await assert.rejects(g("setPseudo")(" a "),/entre 2 et 30/);assert.equal(fetch.appels.length,0)});
test("pseudo déjà pris : message clair",async()=>{
  const {g}=app(()=>({status:409,body:{message:"duplicate key value violates unique constraint",code:"23505"}}),{session:{at:"J",exp:futur(),uid:"u1"}});
  await assert.rejects(g("setPseudo")("Camille"),/déjà pris/)});
test("pseudo : enregistré, puis relu sans nouvel appel",async()=>{
  const {g,fetch}=app(()=>({status:201,body:""}),{session:{at:"J",exp:futur(),uid:"u1"}});
  assert.equal(await g("setPseudo")("  Jo   la  flûte "),"Jo la flûte");assert.deepEqual(JSON.parse(fetch.appels[0].opt.body),{user_id:"u1",pseudo:"Jo la flûte"});
  assert.equal(await g("myPseudo")(),"Jo la flûte");assert.equal(fetch.appels.length,1)});
test("messages non lus : liste vide sans compte ou en cas d’erreur",async()=>{
  assert.deepEqual(J(await app().g("msgUnread")()),[]);
  assert.deepEqual(J(await app(()=>({status:500}),{session:{at:"J",exp:futur(),uid:"u1"}}).g("msgUnread")()),[])});
test("appareil reconnu (cDev)",()=>{assert.equal(app().g("cDev")(),"iPhone")});
