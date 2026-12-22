/* Journal des erreurs : envoi (errFlush), table (errSQL), fenêtre pour l’admin (openErrLog, errAdmin). Étape 7 : code déplacé tel quel depuis js/legacy/11-beta-admin.js, chargé juste après lui. */
async function errFlush(){if(ERR.off||!navigator.onLine)return;let q;try{q=JSON.parse(localStorage.getItem("tc_errq")||"[]")}catch(e){q=[]}if(!q.length)return;const rows=q.map(x=>({...x,app_version:APPV,device:cDev(),ua:navigator.userAgent.slice(0,200)})),lg=(()=>{try{const c=cGet();return!!(c&&!c.dead)}catch(e){return false}})(),go=a=>sbF("/rest/v1/app_errors",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify(rows)},a);try{try{await go(lg)}catch(e){if(lg&&(e.auth||e.status===401))await go(false);else throw e}let r=[];try{r=JSON.parse(localStorage.getItem("tc_errq")||"[]")}catch(e){}r=r.slice(q.length);r.length?localStorage.setItem("tc_errq",JSON.stringify(r)):localStorage.removeItem("tc_errq")}catch(e){if(e.status===404||/PGRST205|app_errors|relation/i.test(e.message||""))ERR.off=true}}
setTimeout(()=>{errFlush().catch(()=>{})},10000);addEventListener("online",()=>errFlush().catch(()=>{}));
const errSQL=()=>`create table if not exists public.app_errors(
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  client_at timestamptz,
  user_id uuid default auth.uid(),
  msg text not null check (char_length(msg) between 1 and 500),
  src text check (char_length(src) <= 300),
  stack text check (char_length(stack) <= 2000),
  screen text check (char_length(screen) <= 40),
  app_version text check (char_length(app_version) <= 20),
  device text check (char_length(device) <= 20),
  ua text check (char_length(ua) <= 200)
);
create index if not exists app_errors_created on public.app_errors(created_at);
alter table public.app_errors enable row level security;
drop policy if exists ae_ins on public.app_errors;
create policy ae_ins on public.app_errors for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
drop policy if exists ae_adm on public.app_errors;
create policy ae_adm on public.app_errors for all to authenticated
  using (lower(auth.jwt()->>'email') = '${ADMIN_EMAIL}')
  with check (lower(auth.jwt()->>'email') = '${ADMIN_EMAIL}');
grant insert on public.app_errors to anon, authenticated;
grant select, delete on public.app_errors to authenticated;
create or replace function public.tc_err_prune() returns trigger language plpgsql security definer set search_path = public as $$
begin delete from public.app_errors where created_at < now() - interval '30 days'; return null; end $$;
drop trigger if exists tc_err_prune on public.app_errors;
create trigger tc_err_prune after insert on public.app_errors for each statement execute function public.tc_err_prune();
notify pgrst, 'reload schema';`;
async function openErrLog(){if(!isAdmin())return;const o=$("errmod");if(o)o.remove();const m=document.createElement("div");m.id="errmod";m.style.cssText="position:fixed;inset:0;z-index:250;background:var(--bg);overflow:auto;padding:calc(12px + var(--st)) 12px 30px";m.innerHTML=`<div class="row" style="align-items:center"><b style="font-size:18px;flex:1 1 auto">🐞 Journal d’erreurs</b><button id="errf">↻ Actualiser</button> <button id="errx" class="xb" aria-label="Fermer" title="Fermer (Échap)">✕</button></div><p class="mut" style="font-size:var(--fs-m,13.5px)">Plantages remontés automatiquement par les appareils, regroupés par message. Gardés 30 jours, puis effacés.</p><div id="errl"></div>`;document.body.appendChild(m);const a=m.querySelector("#errl"),key=e=>{if(e.key==="Escape"&&document.getElementById("errmod")===m)close()},close=()=>{document.removeEventListener("keydown",key);m.remove()};document.addEventListener("keydown",key);m.querySelector("#errx").onclick=close;m.querySelector("#errf").onclick=()=>errAdmin(a);errFlush().catch(()=>{}).finally(()=>errAdmin(a))}
async function errAdmin(a){a.innerHTML='<p class="mut">Chargement…</p>';let L=[];try{L=await sbF("/rest/v1/app_errors?select=*&order=created_at.desc&limit=1000",{},true)||[]}catch(e){if(e.status===404||/app_errors|PGRST205|relation/i.test(e.message||"")){a.innerHTML='<p>Le journal d’erreurs n’existe pas encore dans la base. À faire <b>une seule fois</b> : dans Supabase → <b>SQL Editor</b>, colle ce texte puis <b>Run</b>.</p><textarea readonly rows="12" style="width:100%;box-sizing:border-box;font:12px/1.35 ui-monospace,monospace">'+esc(errSQL())+'</textarea><button id="ersq" class="p">📋 Copier le SQL</button> <button id="errt">↻ Réessayer</button>';a.querySelector("#ersq").onclick=()=>{navigator.clipboard.writeText(errSQL()).then(()=>note("SQL copié"),()=>{})};a.querySelector("#errt").onclick=()=>errAdmin(a);return}a.innerHTML='<p class="mut">Erreur : '+esc(e.message||"")+'</p>';return}
if(!L.length){a.innerHTML='<p class="mut">Aucune erreur remontée ces 30 derniers jours. 🎉</p>';return}
const G=new Map();L.forEach(x=>{const k=x.msg+"|"+(x.src||"");if(!G.has(k))G.set(k,{msg:x.msg,src:x.src||"",l:[]});G.get(k).l.push(x)});const gs=[...G.values()],dt=d=>{try{return new Date(d).toLocaleString([],{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}catch(e){return""}},uq=f=>[...new Set(f)].filter(Boolean);
a.innerHTML=`<p class="mut" style="font-size:var(--fs-s,12.5px)">${L.length} erreur(s), ${gs.length} différente(s)</p>`+gs.map((g,i)=>{const x=g.l[0],us=uq(g.l.map(y=>y.user_id)).length,an=g.l.some(y=>!y.user_id);return`<div class="card" style="margin-bottom:8px"><b style="word-break:break-word">${esc(g.msg)}</b>${g.src?`<div class="mut" style="font:12px ui-monospace,monospace">${esc(g.src)}</div>`:""}<div class="mut" style="font-size:var(--fs-s,12.5px);margin:4px 0">×${g.l.length} · 👤 ${us}${an?"+?":""} · 📱 ${esc(uq(g.l.map(y=>y.device)).join(", "))} · 🏷 ${esc(uq(g.l.map(y=>y.app_version)).join(", "))} · 🕒 ${esc(dt(x.created_at))}</div><details><summary>Détails</summary>${x.stack?`<pre style="white-space:pre-wrap;font-size:11px;max-height:220px;overflow:auto">${esc(x.stack)}</pre>`:""}<div class="mut" style="font-size:var(--fs-s,12.5px)">${g.l.slice(0,8).map(y=>esc(dt(y.created_at)+" · "+(y.app_version||"")+" · "+(y.device||"")+(y.screen?" · "+y.screen:""))).join("<br>")}</div></details><button data-ed="${i}" style="margin-top:6px">🗑 Effacer</button></div>`}).join("");
a.querySelectorAll("[data-ed]").forEach(b=>b.onclick=async()=>{const g=gs[+b.dataset.ed];try{for(let k=0;k<g.l.length;k+=100)await sbF("/rest/v1/app_errors?id=in.("+g.l.slice(k,k+100).map(y=>y.id).join(",")+")",{method:"DELETE",headers:{Prefer:"return=minimal"}},true);errAdmin(a)}catch(e){note("Erreur : "+(e.message||""))}})}
