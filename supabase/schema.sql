-- Appli adhérent Keepcool — base Supabase. Peut être relancé sans rien perdre.
-- Principe : aucune table n'est lisible directement. Tout passe par les fonctions ci-dessous,
-- et chacune vérifie qui l'appelle.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.app_coachs(
  user_id uuid primary key references auth.users(id) on delete cascade,
  nom text not null, club text not null,
  role text not null default 'coach' check (role in ('coach','admin')),
  actif boolean not null default true);

create table if not exists public.app_exercices(
  id uuid primary key default gen_random_uuid(),
  club text not null, nom text not null, cle text not null,
  zone text not null default '', consignes text[] not null default '{}',
  video text, image text, dessin text,
  montrer text not null default 'auto' check (montrer in ('auto','video','image','dessin')),
  maj_le timestamptz not null default now(), maj_par text,
  unique (club, cle));

create table if not exists public.app_adherents(
  id uuid primary key default gen_random_uuid(),
  uid_kleo text not null unique, club text not null, prenom text not null,
  jeton text not null unique, ouvrir_avant timestamptz not null,
  code_hash text, essais int not null default 0, essais_total int not null default 0,
  bloque_jusqu timestamptz, actif boolean not null default true,
  accord_le timestamptz not null, programme jsonb, balance jsonb not null default '[]',
  mot text not null default '', publie_le timestamptz, publie_par text);

create table if not exists public.app_sessions(
  empreinte bytea primary key,
  adherent_id uuid not null references public.app_adherents(id) on delete cascade,
  expire timestamptz not null);
create index if not exists app_sessions_adh on public.app_sessions(adherent_id);

create table if not exists public.app_seances(
  id uuid primary key,
  adherent_id uuid not null references public.app_adherents(id) on delete cascade,
  faite_le timestamptz not null default now(), nom text not null,
  minutes int not null default 0, series int not null default 0, kg numeric not null default 0,
  avis text not null default '', note text not null default '',
  charges jsonb not null default '{}', lu boolean not null default false);
create index if not exists app_seances_adh on public.app_seances(adherent_id, faite_le desc);

do $$ declare t text; begin
  foreach t in array array['app_coachs','app_exercices','app_adherents','app_sessions','app_seances'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop; end $$;

-- ---------- Outils internes ----------
create or replace function public.app_cle(t text) returns text language sql immutable set search_path = '' as $$
  select trim(regexp_replace(translate(replace(lower(t),'œ','oe'),
    'àâäáãéèêëîïíôöóõùûüúçñ','aaaaaeeeeiiioooouuuucn'),'[^a-z0-9]+',' ','g')) $$;

create or replace function public.app_int_coach() returns public.app_coachs
language plpgsql stable security definer set search_path = '' as $$
declare c public.app_coachs; begin
  select * into c from public.app_coachs where user_id = auth.uid() and actif;
  if c.user_id is null then raise exception 'non_autorise' using errcode = '42501'; end if;
  return c; end $$;

create or replace function public.app_int_adherent(p_uid text) returns public.app_adherents
language plpgsql security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); a public.app_adherents; begin
  select * into a from public.app_adherents where uid_kleo = p_uid for update;
  if a.id is null then raise exception 'adherent_inconnu'; end if;
  if c.role <> 'admin' and a.club <> c.club then raise exception 'autre_club' using errcode = '42501'; end if;
  return a; end $$;

create or replace function public.app_int_session(p_session text) returns public.app_adherents
language sql stable security definer set search_path = '' as $$
  select a.* from public.app_sessions s join public.app_adherents a on a.id = s.adherent_id
  where s.empreinte = extensions.digest(p_session,'sha256') and s.expire > now() and a.actif $$;

create or replace function public.app_int_ouvrir(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare j text := encode(extensions.gen_random_bytes(24),'hex'); begin
  delete from public.app_sessions where expire < now();
  insert into public.app_sessions values (extensions.digest(j,'sha256'), p_id, now() + interval '30 days');
  return j; end $$;

-- ---------- Adhérent ----------
create or replace function public.app_etat(p_jeton text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare a public.app_adherents; begin
  select * into a from public.app_adherents where jeton = p_jeton and actif;
  if a.id is null then return '{"etat":"inconnu"}'; end if;
  if a.code_hash is null then
    return jsonb_build_object('etat', case when a.ouvrir_avant < now() then 'expire' else 'nouveau' end); end if;
  if a.essais_total >= 15 then return '{"etat":"coach"}'; end if;
  if a.bloque_jusqu > now() then
    return jsonb_build_object('etat','bloque','minutes',ceil(extract(epoch from a.bloque_jusqu-now())/60)); end if;
  return '{"etat":"code"}'; end $$;

create or replace function public.app_definir_code(p_jeton text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.app_adherents; begin
  select * into a from public.app_adherents where jeton = p_jeton and actif for update;
  if a.id is null then return '{"erreur":"inconnu"}'; end if;
  if a.code_hash is not null then return '{"erreur":"deja"}'; end if;
  if a.ouvrir_avant < now() then return '{"erreur":"expire"}'; end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then return '{"erreur":"format"}'; end if;
  if p_code ~ '^(.)\1{5}$' or p_code in ('123456','654321','012345') then return '{"erreur":"facile"}'; end if;
  update public.app_adherents set code_hash = extensions.crypt(p_code, extensions.gen_salt('bf',8)),
    essais = 0, essais_total = 0, bloque_jusqu = null where id = a.id;
  return jsonb_build_object('session', public.app_int_ouvrir(a.id)); end $$;

create or replace function public.app_ouvrir(p_jeton text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.app_adherents; e jsonb; begin
  select * into a from public.app_adherents where jeton = p_jeton for update; -- un essai à la fois
  e := public.app_etat(p_jeton);
  if e->>'etat' <> 'code' then return e || jsonb_build_object('erreur', e->>'etat'); end if;
  if extensions.crypt(coalesce(p_code,''), a.code_hash) = a.code_hash then
    update public.app_adherents set essais = 0, essais_total = 0, bloque_jusqu = null where id = a.id;
    return jsonb_build_object('session', public.app_int_ouvrir(a.id)); end if;
  -- on répond au lieu de lever une erreur : une erreur annulerait le comptage
  update public.app_adherents set essais_total = essais_total + 1,
    essais = case when essais >= 4 then 0 else essais + 1 end,
    bloque_jusqu = case when essais >= 4 then now() + interval '15 minutes' end where id = a.id;
  if a.essais >= 4 then return public.app_etat(p_jeton) || '{"erreur":"bloque"}'; end if;
  return jsonb_build_object('erreur','faux','reste', 4 - a.essais); end $$;

create or replace function public.app_lire(p_session text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare a public.app_adherents := public.app_int_session(p_session); begin
  if a.id is null then return '{"erreur":"session"}'; end if;
  return jsonb_build_object('prenom',a.prenom,'club',a.club,'programme',a.programme,'balance',a.balance,
    'mot',a.mot,'publie_le',a.publie_le,
    'exercices',(select coalesce(jsonb_object_agg(cle, jsonb_build_object('nom',nom,'zone',zone,'consignes',consignes,
        'video',video,'image',image,'dessin',dessin,'montrer',montrer)),'{}') from public.app_exercices where club = a.club),
    'seances',(select coalesce(jsonb_agg(jsonb_build_object('nom',nom,'faite_le',faite_le) order by faite_le desc),'[]')
        from public.app_seances where adherent_id = a.id and faite_le > now() - interval '8 days'),
    -- dernières charges utilisées, seulement depuis la dernière publication du coach
    'charges',(select coalesce(jsonb_object_agg(k,v),'{}') from (
        select distinct on (c.key) c.key k, c.value v from public.app_seances s, jsonb_each(s.charges) c
        where s.adherent_id = a.id and s.faite_le > a.publie_le order by c.key, s.faite_le desc) z)); end $$;

create or replace function public.app_seance_enregistrer(p_session text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.app_adherents := public.app_int_session(p_session); ch jsonb; begin
  if a.id is null then return '{"erreur":"session"}'; end if;
  if length(p::text) > 20000 then return '{"erreur":"taille"}'; end if;
  if (select count(*) from public.app_seances where adherent_id = a.id and faite_le > now() - interval '1 day') >= 20
    then return '{"erreur":"trop"}'; end if;
  select coalesce(jsonb_object_agg(left(key,120), value),'{}') into ch
    from jsonb_each(case when jsonb_typeof(p->'charges')='object' then p->'charges' else '{}' end)
    where case when jsonb_typeof(value)='number' then value::numeric between 0 and 1000 else false end;
  insert into public.app_seances(id,adherent_id,faite_le,nom,minutes,series,kg,avis,note,charges) values
    ((p->>'id')::uuid, a.id, least(now(), greatest(now()-interval '7 days', coalesce((p->>'faite_le')::timestamptz, now()))),
     left(coalesce(p->>'nom',''),120),
     least(600,greatest(0,coalesce((p->>'minutes')::int,0))), least(300,greatest(0,coalesce((p->>'series')::int,0))),
     least(200000,greatest(0,coalesce((p->>'kg')::numeric,0))),
     case when p->>'avis' in ('Facile','Bien','Dur') then p->>'avis' else '' end, left(coalesce(p->>'note',''),1000), ch)
  on conflict (id) do nothing; -- un renvoi après coupure ne compte pas deux fois
  return '{"ok":true}'; end $$;

create or replace function public.app_fermer(p_session text) returns void
language sql security definer set search_path = '' as $$
  delete from public.app_sessions where empreinte = extensions.digest(p_session,'sha256') $$;

-- ---------- Coach ----------
create or replace function public.app_moi() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nom',nom,'club',club,'role',role) from public.app_coachs where user_id = auth.uid() and actif $$;

create or replace function public.app_publier(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); a public.app_adherents; v_uid text := trim(p->>'uid');
  bal jsonb; prog jsonb; begin
  if coalesce(v_uid,'') !~ '^[A-Za-z0-9_-]{1,40}$' then raise exception 'uid_invalide'; end if;
  if jsonb_typeof(p->'programme'->'seances') is distinct from 'array' then raise exception 'programme_invalide'; end if;
  if length(p::text) > 300000 then raise exception 'trop_gros'; end if;
  prog := jsonb_build_object('titre',left(coalesce(p->'programme'->>'titre',''),160),'du',p->'programme'->>'du',
    'au',p->'programme'->>'au','seances',p->'programme'->'seances');
  -- Seuls les chiffres de la balance passent. Tout autre champ du bilan est jeté ici.
  select coalesce(jsonb_agg(l order by l->>'date'),'[]') into bal from (
    select (select jsonb_object_agg(key,value) from jsonb_each(b) where
        (key = 'date' and value #>> '{}' ~ '^\d{4}-\d\d-\d\d$') or
        (key in ('poids','grasse','musculaire','hydrique','viscerale','metabolisme','age_metabolique','osseuse')
         and jsonb_typeof(value) = 'number')) l
    from jsonb_array_elements(case when jsonb_typeof(p->'balance')='array' then p->'balance' else '[]' end) b
    where jsonb_typeof(b)='object') x where l ? 'date';
  select * into a from public.app_adherents where uid_kleo = v_uid for update;
  if a.id is null then
    if (p->>'accord') is distinct from 'true' then raise exception 'accord_manquant'; end if;
    insert into public.app_adherents(uid_kleo,club,prenom,jeton,ouvrir_avant,accord_le)
      values (v_uid,c.club,left(coalesce(nullif(trim(p->>'prenom'),''),'Adhérent'),60),
        encode(extensions.gen_random_bytes(24),'hex'),now()+interval '14 days',now());
  elsif c.role <> 'admin' and a.club <> c.club then raise exception 'autre_club' using errcode = '42501'; end if;
  update public.app_adherents set programme = prog, balance = bal, mot = left(coalesce(p->>'mot',''),600),
    prenom = left(coalesce(nullif(trim(p->>'prenom'),''),prenom),60), publie_le = now(), publie_par = c.nom
    where uid_kleo = v_uid returning * into a;
  return jsonb_build_object('jeton',a.jeton,'code_choisi',a.code_hash is not null,'publie_le',a.publie_le); end $$;

create or replace function public.app_lien(p_uid text, p_nouveau boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.app_adherents := public.app_int_adherent(p_uid); begin
  if p_nouveau then
    delete from public.app_sessions where adherent_id = a.id;
    update public.app_adherents set jeton = encode(extensions.gen_random_bytes(24),'hex'), code_hash = null,
      essais = 0, essais_total = 0, bloque_jusqu = null where id = a.id; end if;
  update public.app_adherents set ouvrir_avant = now() + interval '14 days' where id = a.id returning * into a;
  return jsonb_build_object('jeton',a.jeton,'code_choisi',a.code_hash is not null); end $$;

create or replace function public.app_code_reinitialiser(p_uid text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.app_adherents := public.app_int_adherent(p_uid); begin
  delete from public.app_sessions where adherent_id = a.id;
  update public.app_adherents set code_hash = null, essais = 0, essais_total = 0, bloque_jusqu = null,
    ouvrir_avant = now() + interval '14 days' where id = a.id; end $$;

create or replace function public.app_acces(p_uid text, p_actif boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.app_adherents := public.app_int_adherent(p_uid); begin
  update public.app_adherents set actif = p_actif where id = a.id;
  if not p_actif then delete from public.app_sessions where adherent_id = a.id; end if; end $$;

create or replace function public.app_adherent_supprimer(p_uid text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.app_adherents := public.app_int_adherent(p_uid); begin
  delete from public.app_adherents where id = a.id; end $$;

create or replace function public.app_adherents_liste() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); begin
  return (select coalesce(jsonb_agg(jsonb_build_object('uid',uid_kleo,'prenom',prenom,'club',club,'actif',actif,
    'code_choisi',code_hash is not null,'bloque',essais_total >= 15 or coalesce(bloque_jusqu > now(),false),
    'expire',code_hash is null and ouvrir_avant < now(),'publie_le',publie_le,'publie_par',publie_par,
    'derniere',(select max(faite_le) from public.app_seances s where s.adherent_id = a.id)) order by publie_le desc),'[]')
    from public.app_adherents a where c.role = 'admin' or club = c.club); end $$;

create or replace function public.app_seances_liste() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); begin
  return (select coalesce(jsonb_agg(x),'[]') from (select s.id,a.prenom,a.uid_kleo uid,s.nom,s.faite_le,s.minutes,s.series,s.kg,s.avis,s.note,s.lu
    from public.app_seances s join public.app_adherents a on a.id = s.adherent_id
    where c.role = 'admin' or a.club = c.club order by s.faite_le desc limit 150) x); end $$;

create or replace function public.app_seance_lue(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); begin
  update public.app_seances s set lu = true from public.app_adherents a
  where s.id = p_id and a.id = s.adherent_id and (c.role = 'admin' or a.club = c.club); end $$;

create or replace function public.app_exercices_liste() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); begin
  return jsonb_build_object(
    'exercices',(select coalesce(jsonb_agg(to_jsonb(e) order by e.cle),'[]') from public.app_exercices e where e.club = c.club),
    -- exercices présents dans un programme envoyé mais pas encore préparés
    'manquants',(select coalesce(jsonb_agg(n order by n),'[]') from (
      select min(v #>> '{}') n from public.app_adherents a,
        jsonb_path_query(a.programme,'$.seances[*].blocs[*].exercices[*].nom') v
      where a.club = c.club and public.app_cle(v #>> '{}') <> '' group by public.app_cle(v #>> '{}')
      having not exists (select 1 from public.app_exercices e where e.club = c.club and e.cle = public.app_cle(min(v #>> '{}')))) m)); end $$;

create or replace function public.app_exercice_enregistrer(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); e public.app_exercices; k text := public.app_cle(p->>'nom');
  dos text := replace(public.app_cle(c.club),' ','-') || '/%'; begin
  if coalesce(k,'') = '' then raise exception 'nom_vide'; end if;
  if (p->>'video') not like dos or (p->>'image') not like dos then raise exception 'fichier_invalide'; end if;
  if exists (select 1 from public.app_exercices where club = c.club and cle = k and id is distinct from (p->>'id')::uuid)
    then raise exception 'nom_pris'; end if;
  if p->>'id' is null then insert into public.app_exercices(club,nom,cle) values (c.club,trim(p->>'nom'),k) returning * into e;
  else select * into e from public.app_exercices where id = (p->>'id')::uuid and club = c.club for update; end if;
  if e.id is null then raise exception 'exercice_inconnu'; end if;
  update public.app_exercices set nom = left(trim(p->>'nom'),120), cle = k, zone = left(coalesce(p->>'zone',''),120),
    consignes = array(select left(trim(x),200) from jsonb_array_elements_text(coalesce(p->'consignes','[]')) x where trim(x) <> '' limit 6),
    video = nullif(p->>'video',''), image = nullif(p->>'image',''), dessin = nullif(p->>'dessin',''),
    montrer = coalesce(p->>'montrer','auto'), maj_le = now(), maj_par = c.nom where id = e.id returning * into e;
  return to_jsonb(e); end $$;

create or replace function public.app_exercice_supprimer(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); begin
  delete from public.app_exercices where id = p_id and club = c.club; end $$;

-- ---------- Admin ----------
create or replace function public.app_int_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
declare c public.app_coachs := public.app_int_coach(); begin
  if c.role <> 'admin' then raise exception 'non_autorise' using errcode = '42501'; end if; end $$;

create or replace function public.app_coachs_liste() returns jsonb
language plpgsql stable security definer set search_path = '' as $$ begin
  perform public.app_int_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id',c.user_id,'nom',c.nom,'club',c.club,'role',c.role,'actif',c.actif,
    'email',u.email,'moi',c.user_id = auth.uid()) order by c.club,c.nom),'[]') from public.app_coachs c join auth.users u on u.id = c.user_id); end $$;

create or replace function public.app_coach_enregistrer(p_email text, p_nom text, p_club text, p_role text, p_actif boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid; begin
  perform public.app_int_admin();
  select id into u from auth.users where lower(email) = lower(trim(p_email));
  if u is null then raise exception 'compte_inconnu'; end if;
  if u = auth.uid() and (p_role <> 'admin' or not p_actif) then raise exception 'pas_soi_meme'; end if;
  if coalesce(trim(p_nom),'') = '' or coalesce(trim(p_club),'') = '' then raise exception 'nom_vide'; end if;
  insert into public.app_coachs values (u,trim(p_nom),trim(p_club),p_role,p_actif)
  on conflict (user_id) do update set nom=excluded.nom, club=excluded.club, role=excluded.role, actif=excluded.actif; end $$;

-- ---------- Droits ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure s, p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'app\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.n in ('app_etat','app_definir_code','app_ouvrir','app_lire','app_seance_enregistrer','app_fermer') then
      execute format('grant execute on function %s to anon, authenticated', f.s);
    elsif f.n not like 'app\_int\_%' and f.n <> 'app_cle' then
      execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop; end $$;

-- ---------- Vidéos et images des exercices ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
  ('exercices','exercices',true,41943040,array['video/mp4','video/webm','video/quicktime','image/jpeg'])
  on conflict (id) do update set public=excluded.public, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.app_dossier() returns text language sql stable security definer set search_path = '' as $$
  select replace(public.app_cle(club),' ','-') from public.app_coachs where user_id = auth.uid() and actif $$;
revoke all on function public.app_dossier() from public, anon;
grant execute on function public.app_dossier() to authenticated;

drop policy if exists app_exo_lire on storage.objects;
drop policy if exists app_exo_ajouter on storage.objects;
drop policy if exists app_exo_effacer on storage.objects;
create policy app_exo_lire on storage.objects for select to authenticated using (bucket_id='exercices' and split_part(name,'/',1) = public.app_dossier());
create policy app_exo_ajouter on storage.objects for insert to authenticated with check (bucket_id='exercices' and split_part(name,'/',1) = public.app_dossier());
create policy app_exo_effacer on storage.objects for delete to authenticated using (bucket_id='exercices' and split_part(name,'/',1) = public.app_dossier());
notify pgrst, 'reload schema';
