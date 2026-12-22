/* Statistiques d’usage : compteurs d’écrans (useTick), signal quotidien (stPing), réglage (stOptUi), fenêtre pour l’admin (openStats, stAdmin). Étape 7 : code déplacé tel quel depuis js/legacy/11-beta-admin.js, chargé juste après lui. */
/* statistiques d'usage : un signal par jour et par appareil (rpc tc_ping) avec les compteurs d'écrans ouverts ; désactivable (tc_nostat) ; lu par l'admin via tc_stats */
const UST={off:false,sent:""},stOn=()=>{try{return localStorage.getItem("tc_nostat")!=="1"}catch(e){return true}},stDay=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
function useTick(k){try{if(!stOn())return;const d=stDay();let u=JSON.parse(localStorage.getItem("tc_use")||"null");if(!u||u.d!==d)u={d,c:{}};if(u.c[k]||Object.keys(u.c).length<80)u.c[k]=(u.c[k]||0)+1;localStorage.setItem("tc_use",JSON.stringify(u))}catch(e){}}
async function stPing(){if(UST.off||!stOn()||!navigator.onLine)return;let u=null;try{u=JSON.parse(localStorage.getItem("tc_use")||"null")}catch(e){}const d=stDay();if(!u||u.d!==d)u={d,c:{}};let inst=false;try{inst=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){}const sig=JSON.stringify({p_day:d,p_dev:DEVID,p_ver:APPV,p_device:cDev(),p_space:SPACE,p_lang:LANG,p_inst:!!inst,p_beta:/\/beta\//.test(location.pathname),p_uses:u.c});if(sig===UST.sent)return;const lg=(()=>{try{const c=cGet();return!!(c&&!c.dead)}catch(e){return false}})(),go=a=>sbF("/rest/v1/rpc/tc_ping",{method:"POST",body:sig},a);try{try{await go(lg)}catch(e){if(lg&&(e.auth||e.status===401))await go(false);else throw e}UST.sent=sig}catch(e){if(e.status===404||/PGRST202|tc_ping/i.test(e.message||""))UST.off=true}}
setTimeout(()=>stPing().catch(()=>{}),15000);setInterval(()=>{if(!document.hidden)stPing().catch(()=>{})},600000);document.addEventListener("visibilitychange",()=>{if(document.hidden)stPing().catch(()=>{})});
function stOptUi(){const l=$("stoptl");if(l)l.textContent=stOn()?"Activées : écrans utilisés, version, type d’appareil":"Désactivées : rien n’est envoyé"}
setTimeout(()=>{const b=$("stopt");if(b)b.onclick=()=>{try{stOn()?localStorage.setItem("tc_nostat","1"):localStorage.removeItem("tc_nostat")}catch(e){}stOptUi()};stOptUi()},0);
const statSQL=()=>`create table if not exists public.app_pings(
  day date not null,
  dev_id text not null check (char_length(dev_id) between 4 and 40),
  user_id uuid,
  app_version text, device text, space text, lang text, installed boolean, beta boolean,
  uses jsonb not null default '{}'::jsonb,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (day, dev_id)
);
create index if not exists app_pings_user on public.app_pings(user_id, last_at desc);
alter table public.app_pings enable row level security;
create or replace function public.tc_ping(p_day date, p_dev text, p_ver text, p_device text, p_space text, p_lang text, p_inst boolean, p_beta boolean, p_uses jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare u jsonb := '{}'::jsonb;
begin
  if p_day is null or p_day < current_date - 1 or p_day > current_date + 1 or p_dev is null or char_length(p_dev) not between 4 and 40 then return; end if;
  if jsonb_typeof(p_uses) = 'object' then
    select coalesce(jsonb_object_agg(left(key, 40), least(value::int, 100000)), '{}'::jsonb) into u
      from (select key, value from jsonb_each_text(p_uses) where value ~ '^[0-9]{1,6}$' limit 80) x;
  end if;
  insert into app_pings(day, dev_id, user_id, app_version, device, space, lang, installed, beta, uses)
  values (p_day, p_dev, auth.uid(), left(p_ver, 20), left(p_device, 20), left(p_space, 4), left(p_lang, 5), p_inst, p_beta, u)
  on conflict (day, dev_id) do update set user_id = coalesce(excluded.user_id, app_pings.user_id),
    app_version = excluded.app_version, device = excluded.device, space = excluded.space, lang = excluded.lang,
    installed = excluded.installed, beta = excluded.beta, uses = excluded.uses, last_at = now();
  if random() < 0.01 then delete from app_pings where day < current_date - 400; end if;
end $$;
revoke all on function public.tc_ping(date, text, text, text, text, text, boolean, boolean, jsonb) from public;
grant execute on function public.tc_ping(date, text, text, text, text, text, boolean, boolean, jsonb) to anon, authenticated;
create or replace function public.tc_stats() returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare r jsonb;
begin
  if lower(coalesce(auth.jwt()->>'email', '')) <> '${ADMIN_EMAIL}' then raise exception 'tc_stats: admin only'; end if;
  select jsonb_build_object(
    'act', (select jsonb_build_object(
        'd1', count(distinct dev_id) filter (where day >= current_date),
        'd7', count(distinct dev_id) filter (where day >= current_date - 6),
        'd30', count(distinct dev_id),
        'u1', count(distinct user_id) filter (where day >= current_date),
        'u7', count(distinct user_id) filter (where day >= current_date - 6),
        'u30', count(distinct user_id))
      from app_pings where day >= current_date - 29),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'n', n, 'u', u) order by d), '[]')
      from (select day d, count(*) n, count(distinct user_id) u from app_pings where day >= current_date - 29 group by day) x),
    'newdev', (select count(*) from (select dev_id from app_pings group by dev_id having min(day) >= current_date - 6) x),
    'acc', (select jsonb_build_object('n', count(*), 'n7', count(*) filter (where created_at >= now() - interval '7 days'),
        'n30', count(*) filter (where created_at >= now() - interval '30 days')) from auth.users),
    'ver', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select app_version k, count(distinct dev_id) n from app_pings where day >= current_date - 6 group by 1) x),
    'dev', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select device k, count(distinct dev_id) n from app_pings where day >= current_date - 29 group by 1) x),
    'space', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select space k, count(distinct dev_id) n from app_pings where day >= current_date - 6 group by 1) x),
    'lang', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]')
      from (select lang k, count(distinct dev_id) n from app_pings where day >= current_date - 29 group by 1) x),
    'inst', (select jsonb_build_object('y', count(distinct dev_id) filter (where installed), 'n', count(distinct dev_id) filter (where installed is not true))
      from app_pings where day >= current_date - 6),
    'uses', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n, 'p', p) order by n desc), '[]')
      from (select key k, sum(value::int) n, count(distinct dev_id) p from app_pings, jsonb_each_text(uses)
            where day >= current_date - 29 group by key order by 2 desc limit 30) x),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('p', p, 't', t, 'v', v, 'dv', dv) order by t desc), '[]')
      from (select * from (select distinct on (a.user_id)
              coalesce((select coalesce(nullif(m.pseudo, ''), nullif(trim(coalesce(m.prenom, '') || ' ' || coalesce(m.nom, '')), '')) from members m where m.user_id = a.user_id limit 1), '?') p,
              a.last_at t, a.app_version v, a.device dv
            from app_pings a where a.user_id is not null and a.day >= current_date - 29
            order by a.user_id, a.last_at desc) y order by t desc limit 40) x),
    'tot', jsonb_build_object(
      'pub', (select count(*) from public_catalogs),
      'msg30', (select count(*) from messages where created_at >= now() - interval '30 days'),
      'sh30', (select count(*) from shares where created_at >= now() - interval '30 days'),
      'ses', (select count(*) from sessions),
      'fb', (select count(*) from feedback where status = 'nouveau'),
      'err7', (select count(*) from app_errors where created_at >= now() - interval '7 days'))
  ) into r;
  return r;
end $$;
revoke all on function public.tc_stats() from public, anon;
grant execute on function public.tc_stats() to authenticated;
notify pgrst, 'reload schema';`;
const STLB={"a:grid":"🎸 Éditeur de grille","a:gridview":"🎸 Grille en plein écran","a:diag":"🎼 Éditeur de diagrammes"};
const stLab=k=>{if(STLB[k])return STLB[k];const id=k.replace(/^t:/,""),f=[...TABS,...COMM,...ACTS,...TOOLS,...ADDG,...BANDT,...TEACHT,...SCENE].find(x=>x[0]===id);return f?f[1]:k};
async function openStats(){if(!isAdmin())return;const o=$("stmod");if(o)o.remove();const m=document.createElement("div");m.id="stmod";m.style.cssText="position:fixed;inset:0;z-index:250;background:var(--bg);overflow:auto;padding:calc(12px + var(--st)) 12px 30px";m.innerHTML=`<style>#stmod .stt{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:8px 0 14px}#stmod .stt>div{border:1px solid var(--bd,#ddd);border-radius:12px;padding:8px 10px}#stmod .stt b{display:block;font-size:24px}#stmod .stt small{display:block;color:var(--mut,#777);font-size:12px}#stmod h4{margin:16px 0 6px}#stmod .sbr{display:grid;grid-template-columns:minmax(90px,38%) 1fr 44px;gap:8px;align-items:center;font-size:13.5px;margin:3px 0}#stmod .sbr i{display:block;height:10px;border-radius:5px;background:var(--ac,#b5541c);min-width:2px}#stmod .sbr b{text-align:right;font-variant-numeric:tabular-nums}#stmod .sch{display:flex;align-items:flex-end;gap:2px;height:90px;border-bottom:1px solid var(--bd,#ddd)}#stmod .sch i{flex:1;background:var(--ac,#b5541c);border-radius:3px 3px 0 0;min-height:1px}</style><div class="row" style="align-items:center"><b style="font-size:18px;flex:1 1 auto">📊 Tableau de bord</b><button id="stf">↻ Actualiser</button> <button id="stx" class="xb" aria-label="Fermer" title="Fermer (Échap)">✕</button></div><p class="mut" style="font-size:var(--fs-m,13.5px)">Un appareil compte une fois par jour. Les utilisateurs peuvent désactiver l’envoi dans les réglages.</p><div id="stl"></div>`;document.body.appendChild(m);const a=m.querySelector("#stl"),key=e=>{if(e.key==="Escape"&&document.getElementById("stmod")===m)close()},close=()=>{document.removeEventListener("keydown",key);m.remove()};document.addEventListener("keydown",key);m.querySelector("#stx").onclick=close;m.querySelector("#stf").onclick=()=>stAdmin(a);stPing().catch(()=>{}).finally(()=>stAdmin(a))}
async function stAdmin(a){a.innerHTML='<p class="mut">Chargement…</p>';let R;try{R=await sbF("/rest/v1/rpc/tc_stats",{method:"POST",body:"{}"},true)}catch(e){if(e.status===404||/tc_stats|PGRST202|app_pings|relation/i.test(e.message||"")){a.innerHTML='<p>Le tableau de bord n’existe pas encore dans la base. À faire <b>une seule fois</b> : dans Supabase → <b>SQL Editor</b>, colle ce texte puis <b>Run</b>.</p><textarea readonly rows="12" style="width:100%;box-sizing:border-box;font:12px/1.35 ui-monospace,monospace">'+esc(statSQL())+'</textarea><button id="stsq" class="p">📋 Copier le SQL</button> <button id="strt">↻ Réessayer</button>';a.querySelector("#stsq").onclick=()=>{navigator.clipboard.writeText(statSQL()).then(()=>note("SQL copié"),()=>{})};a.querySelector("#strt").onclick=()=>stAdmin(a);return}a.innerHTML='<p class="mut">Erreur : '+esc(e.message||"")+'</p>';return}
R=R||{};const A=R.act||{},T=R.tot||{},C=R.acc||{},I=R.inst||{},n=x=>+x||0,tile=(v,l,s)=>`<div><b>${n(v)}</b><small>${l}</small>${s||""}</div>`,bars=(L,lab)=>{L=L||[];if(!L.length)return'<p class="mut">—</p>';const mx=Math.max(1,...L.map(x=>n(x.n)));return L.map(x=>`<div class="sbr"><span>${esc(lab?lab(x.k):(x.k||"?"))}</span><i style="width:${Math.round(n(x.n)/mx*100)}%"></i><b>${n(x.n)}</b></div>`).join("")},dd=new Map((R.days||[]).map(x=>[x.d,x])),days=[];for(let i=29;i>=0;i--){const t=new Date(Date.now()-i*864e5),k=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");days.push({k,n:n((dd.get(k)||{}).n)})}const dmx=Math.max(1,...days.map(x=>x.n)),SPN={s:"🎻 Session",b:"👥 Groupe",e:"🎓 Enseignement"},dt=d=>{try{return new Date(d).toLocaleString(LANG==="en"?"en-GB":"fr-FR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}catch(e){return""}};
a.innerHTML=`<h4>Appareils actifs</h4><div class="stt">${tile(A.d1,"aujourd’hui")}${tile(A.d7,"sur 7 jours")}${tile(A.d30,"sur 30 jours")}${tile(R.newdev,"nouveaux appareils (7 j)")}</div>
<h4>Comptes</h4><div class="stt">${tile(C.n,"comptes au total")}${tile(C.n7,"créés sur 7 jours")}${tile(C.n30,"créés sur 30 jours")}${tile(A.u7,"connectés sur 7 jours")}</div>
<h4>Appareils actifs par jour (30 jours)</h4><div class="sch">${days.map(x=>`<i title="${x.k} : ${x.n}" style="height:${Math.round(x.n/dmx*100)}%"></i>`).join("")}</div><div class="mut" style="display:flex;justify-content:space-between;font-size:12px"><span>${esc(days[0].k.slice(5))}</span><span>${esc(days[29].k.slice(5))}</span></div>
<h4>Écrans les plus ouverts (30 jours)</h4>${bars(R.uses,stLab)}
<h4>Versions (7 jours)</h4>${bars(R.ver)}
<h4>Type d’appareil (30 jours)</h4>${bars(R.dev)}
<h4>Espaces (7 jours)</h4>${bars(R.space,k=>SPN[k]||k)}
<h4>Langue (30 jours)</h4>${bars(R.lang,k=>k==="en"?"🇬🇧 English":k==="fr"?"🇫🇷 Français":k)}
<h4>Installée sur l’écran d’accueil (7 jours)</h4>${bars([{k:"✅ Installée",n:I.y},{k:"🌐 Navigateur",n:I.n}])}
<h4>Communauté</h4><div class="stt">${tile(T.pub,"catalogues publics")}${tile(T.msg30,"messages (30 j)")}${tile(T.sh30,"partages (30 j)")}${tile(T.ses,"sessions")}</div>
<h4>À traiter</h4><div class="stt"><div><b>${n(T.fb)}</b><small>retours non lus</small></div><div id="sterr" style="cursor:pointer"><b>${n(T.err7)}</b><small>erreurs (7 j) ›</small></div></div>
<h4>Derniers comptes actifs (30 jours)</h4>${(R.recent||[]).length?(R.recent||[]).map(x=>`<div class="sbr" style="grid-template-columns:1fr auto"><span>${esc(x.p||"?")}</span><small class="mut">${esc(dt(x.t)+" · "+(x.v||"")+" · "+(x.dv||""))}</small></div>`).join(""):'<p class="mut">—</p>'}`;
const se=a.querySelector("#sterr");if(se)se.onclick=()=>openErrLog()}
