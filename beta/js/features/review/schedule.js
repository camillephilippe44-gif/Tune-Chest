/* Révision espacée, calcul : réglages (rvCfg), jours (rvDay), morceaux dus (rvDue), séance du jour (rvSession), réponse (rvMark), série (rvStreak). Étape 7 : code déplacé tel quel depuis le début de js/legacy/07-catalogue.js, chargé juste après lui. */
/* ===== 🔁 révision espacée : « séance du jour » (morceaux en apprentissage souvent, morceaux connus quand ils n’ont pas été joués depuis un moment) ===== */
const RVI=[1,1,2,2,3,5,8,13],DAY=864e5;
const rvCfg=()=>Object.assign({n:6,age:21},S.rvc||{});
const rvDay=(ts)=>Math.floor((ts-new Date().getTimezoneOffset()*6e4)/DAY);
function rvDue(t,now){const r=t.rv||{},c=rvCfg(),lv=+t.lvl||0;if(t.learn||(r.n||0)<RVI.length&&r.n){if(!r.l)return now;return r.l+RVI[Math.min(r.n||0,RVI.length-1)]*DAY}const age=c.age*(lv>=3?1.4:lv===1?.6:1);if(!r.l){let hh=0;for(const ch of String(t.id))hh=(hh*31+ch.charCodeAt(0))>>>0;const t0=Math.max(t.added||0,S.rvt0||now),h=hh%Math.max(1,Math.round(age*2));return t0+h*DAY}return r.l+age*DAY}
function rvEligible(t){return !t.draft&&!t.priv0&&(t.learn||(+t.lvl||0)>=1)}
function rvSession(force){const now=Date.now(),today=rvDay(now),c=rvCfg();if(!S.rvt0){S.rvt0=now;save()}if(!force&&S.rvs&&S.rvs.d===today){const L=S.rvs.ids.map(find).filter(Boolean);if(L.length)return L}
const E=S.tunes.filter(rvEligible).map(t=>({t,due:rvDue(t,now)})).filter(x=>x.due<=now+DAY*.5||force).sort((a,b)=>a.due-b.due),nw=E.filter(x=>x.t.learn),old=E.filter(x=>!x.t.learn);let L=nw.slice(0,Math.ceil(c.n/2)).concat(old.slice(0,c.n)).slice(0,c.n);if(L.length<c.n)L=L.concat(E.filter(x=>!L.includes(x)).slice(0,c.n-L.length));S.rvs={d:today,ids:L.map(x=>String(x.t.id)),done:[]};save();return L.map(x=>x.t)}
function rvMark(t,ok){const r=t.rv=t.rv||{},now=Date.now();if(ok){r.n=(r.n||0)+1;r.l=now}else{r.n=Math.max(0,(r.n||0)-2);r.l=now-RVI[0]*DAY*.5}S.rvlog=S.rvlog||{};const d=rvDay(now);S.rvlog[d]=(S.rvlog[d]||0)+1;const ks=Object.keys(S.rvlog).map(Number).sort((a,b)=>b-a);ks.slice(60).forEach(k=>delete S.rvlog[k]);if(S.rvs&&!S.rvs.done.includes(String(t.id)))S.rvs.done.push(String(t.id));save()}
function rvWhy(t){const r=t.rv||{},now=Date.now();if(t.learn)return r.n?"📚 en apprentissage · "+(r.n+1)+"e révision":"📚 en apprentissage · première fois";if(!r.l)return"pas encore révisé ici";const d=Math.round((now-r.l)/DAY);return"pas joué depuis "+d+" jour"+(d>1?"s":"")}
function rvCount(){const now=Date.now();return S.tunes.filter(t=>rvEligible(t)&&rvDue(t,now)<=now).length}
function rvStreak(){const L=S.rvlog||{};let d=rvDay(Date.now()),n=0;if(!L[d])d--;while(L[d]){n++;d--}return n}
