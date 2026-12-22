/* Démarrage : appels qui ont besoin de fonctions définies dans tous les fichiers précédents (lignes déplacées telles quelles, étape 4 de la migration) */
admBox();
/* après une mise à jour ou un rechargement : revenir là où on était */
let RSM=null;try{const r=JSON.parse(sessionStorage.getItem("tc_resume")||"null");sessionStorage.removeItem("tc_resume");if(r&&Date.now()-r.t<600000&&r.p===PR.cur)RSM=r}catch(e){}
if(RSM){try{if(RSM.tab)tab=RSM.tab;if(RSM.open!=null)open=RSM.open;if(RSM.q)F.q=RSM.q;(RSM.lz||[]).forEach(x=>LZ.add(x));(RSM.vz||[]).forEach(x=>VZ.add(x))}catch(e){}}
gTsAll();try{menuMark()}catch(e){}try{show()}catch(e){tab="cat";open=null;show()}
if(RSM&&RSM.y){const y=RSM.y;[60,400,1200].forEach(d=>setTimeout(()=>{if(Math.abs(scrollY-y)>40&&!window.__rsmTouched)scrollTo(0,y)},d));addEventListener("touchstart",()=>{window.__rsmTouched=1},{once:true,passive:true});addEventListener("wheel",()=>{window.__rsmTouched=1},{once:true,passive:true})}
addEventListener("pagehide",()=>{try{sessionStorage.setItem("tc_resume",JSON.stringify({t:Date.now(),p:PR.cur,tab,open,y:Math.round(scrollY),q:F.q||"",lz:[...LZ],vz:[...VZ]}))}catch(e){}});
