begin;

-- SMART-ISTM-T'PA — EC rattachés aux UE (migration additive)
-- À examiner puis exécuter manuellement dans Supabase après validation.
-- Ne supprime ni ne remplace aucune donnée existante.

alter table public.cours
  add column if not exists ue_id uuid references public.programme_ue(id) on delete restrict;

alter table public.cours
  add column if not exists actif boolean not null default true;

alter table public.cours
  add column if not exists heures_cm integer not null default 0,
  add column if not exists heures_td integer not null default 0,
  add column if not exists heures_tp integer not null default 0;

-- Le schéma historique limitait le semestre à S1/S2.
-- Les cursus LMD peuvent comporter jusqu'à 12 semestres (doctorat).
alter table public.cours
  drop constraint if exists cours_semestre_check;

alter table public.cours
  add constraint cours_semestre_check
  check (semestre ~ '^S([1-9]|1[0-2])
do $constraints$
begin
  if not exists (select 1 from pg_constraint where conname = 'cours_heures_cm_nonneg' and conrelid = 'public.cours'::regclass) then
    alter table public.cours add constraint cours_heures_cm_nonneg check (heures_cm >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cours_heures_td_nonneg' and conrelid = 'public.cours'::regclass) then
    alter table public.cours add constraint cours_heures_td_nonneg check (heures_td >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cours_heures_tp_nonneg' and conrelid = 'public.cours'::regclass) then
    alter table public.cours add constraint cours_heures_tp_nonneg check (heures_tp >= 0);
  end if;
end;
$constraints$;

create index if not exists cours_ue_id_idx
  on public.cours (ue_id)
  where ue_id is not null;

create index if not exists cours_actifs_section_idx
  on public.cours (section_id, annee_academique)
  where actif = true;

create or replace function public.proteger_ec_programme()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v record;
begin
  if tg_op = 'DELETE' then
    if old.ue_id is null then
      return old;
    end if;

    select pu.semestre, p.statut
      into v
      from public.programme_ue pu
      join public.programmes p on p.id = pu.programme_id
     where pu.id = old.ue_id;

    if not found then
      raise exception 'UE introuvable pour cet élément constitutif.';
    end if;
    if v.statut <> 'brouillon' then
      raise exception 'Le programme n''est pas en brouillon : rouvrez-le avant de retirer cet EC.';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.ue_id is not null
     and new.ue_id is distinct from old.ue_id then
    raise exception 'Un EC ne peut pas être détaché ou déplacé vers une autre UE.';
  end if;

  if new.ue_id is null then
    return new;
  end if;

  -- Les changements purement opérationnels du statut du cours restent possibles.
  if tg_op = 'UPDATE'
     and row(new.code, new.intitule, new.section_id, new.promotion, new.semestre,
             new.annee_academique, new.credits, new.volume_horaire, new.heures_cm, new.heures_td, new.heures_tp, new.ue_id, new.actif)
         is not distinct from
         row(old.code, old.intitule, old.section_id, old.promotion, old.semestre,
             old.annee_academique, old.credits, old.volume_horaire, old.heures_cm, old.heures_td, old.heures_tp, old.ue_id, old.actif) then
    return new;
  end if;

  select pu.semestre, p.statut, p.section_id
    into v
    from public.programme_ue pu
    join public.programmes p on p.id = pu.programme_id
   where pu.id = new.ue_id
     and pu.actif = true;

  if not found then
    raise exception 'UE introuvable ou inactive.';
  end if;
  if v.statut <> 'brouillon' then
    raise exception 'Le programme n''est pas en brouillon : rouvrez-le avant de modifier ses EC.';
  end if;
  if new.section_id <> v.section_id then
    raise exception 'La section de l''EC doit être celle du programme.';
  end if;
  if new.semestre <> ('S' || v.semestre::text) then
    raise exception 'Le semestre de l''EC doit correspondre à celui de son UE.';
  end if;
  if new.volume_horaire is distinct from (new.heures_cm + new.heures_td + new.heures_tp) then
    raise exception 'Le volume horaire de l''EC doit être égal à la somme CM + TD + TP.';
  end if;

  return new;
end;
$function$;

drop trigger if exists proteger_ec_programme on public.cours;
create trigger proteger_ec_programme
  before insert or update or delete on public.cours
  for each row execute function public.proteger_ec_programme();

create or replace function public.proteger_ue_avec_ec()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if (
    new.actif is distinct from old.actif
    or new.semestre is distinct from old.semestre
  ) and exists (
    select 1
      from public.cours c
     where c.ue_id = old.id
       and c.actif = true
  ) then
    raise exception 'Cette UE possède des EC actifs : retirez ou réaffectez d''abord ses EC avant de désactiver ou déplacer le semestre.';
  end if;
  return new;
end;
$function$;

drop trigger if exists proteger_ue_avec_ec on public.programme_ue;
create trigger proteger_ue_avec_ec
  before update on public.programme_ue
  for each row execute function public.proteger_ue_avec_ec();

-- Les cours historiques conservent ue_id = NULL et restent actifs.
-- Les EC utilisent la table cours existante : les affectations et leur validation SGAC sont réutilisées.

commit;
);

do $constraints$
begin
  if not exists (select 1 from pg_constraint where conname = 'cours_heures_cm_nonneg' and conrelid = 'public.cours'::regclass) then
    alter table public.cours add constraint cours_heures_cm_nonneg check (heures_cm >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cours_heures_td_nonneg' and conrelid = 'public.cours'::regclass) then
    alter table public.cours add constraint cours_heures_td_nonneg check (heures_td >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cours_heures_tp_nonneg' and conrelid = 'public.cours'::regclass) then
    alter table public.cours add constraint cours_heures_tp_nonneg check (heures_tp >= 0);
  end if;
end;
$constraints$;

create index if not exists cours_ue_id_idx
  on public.cours (ue_id)
  where ue_id is not null;

create index if not exists cours_actifs_section_idx
  on public.cours (section_id, annee_academique)
  where actif = true;

create or replace function public.proteger_ec_programme()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v record;
begin
  if tg_op = 'DELETE' then
    if old.ue_id is null then
      return old;
    end if;

    select pu.semestre, p.statut
      into v
      from public.programme_ue pu
      join public.programmes p on p.id = pu.programme_id
     where pu.id = old.ue_id;

    if not found then
      raise exception 'UE introuvable pour cet élément constitutif.';
    end if;
    if v.statut <> 'brouillon' then
      raise exception 'Le programme n''est pas en brouillon : rouvrez-le avant de retirer cet EC.';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.ue_id is not null
     and new.ue_id is distinct from old.ue_id then
    raise exception 'Un EC ne peut pas être détaché ou déplacé vers une autre UE.';
  end if;

  if new.ue_id is null then
    return new;
  end if;

  -- Les changements purement opérationnels du statut du cours restent possibles.
  if tg_op = 'UPDATE'
     and row(new.code, new.intitule, new.section_id, new.promotion, new.semestre,
             new.annee_academique, new.credits, new.volume_horaire, new.heures_cm, new.heures_td, new.heures_tp, new.ue_id, new.actif)
         is not distinct from
         row(old.code, old.intitule, old.section_id, old.promotion, old.semestre,
             old.annee_academique, old.credits, old.volume_horaire, old.heures_cm, old.heures_td, old.heures_tp, old.ue_id, old.actif) then
    return new;
  end if;

  select pu.semestre, p.statut, p.section_id
    into v
    from public.programme_ue pu
    join public.programmes p on p.id = pu.programme_id
   where pu.id = new.ue_id
     and pu.actif = true;

  if not found then
    raise exception 'UE introuvable ou inactive.';
  end if;
  if v.statut <> 'brouillon' then
    raise exception 'Le programme n''est pas en brouillon : rouvrez-le avant de modifier ses EC.';
  end if;
  if new.section_id <> v.section_id then
    raise exception 'La section de l''EC doit être celle du programme.';
  end if;
  if new.semestre <> ('S' || v.semestre::text) then
    raise exception 'Le semestre de l''EC doit correspondre à celui de son UE.';
  end if;
  if new.volume_horaire is distinct from (new.heures_cm + new.heures_td + new.heures_tp) then
    raise exception 'Le volume horaire de l''EC doit être égal à la somme CM + TD + TP.';
  end if;

  return new;
end;
$function$;

drop trigger if exists proteger_ec_programme on public.cours;
create trigger proteger_ec_programme
  before insert or update or delete on public.cours
  for each row execute function public.proteger_ec_programme();

create or replace function public.proteger_ue_avec_ec()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if (
    new.actif is distinct from old.actif
    or new.semestre is distinct from old.semestre
  ) and exists (
    select 1
      from public.cours c
     where c.ue_id = old.id
       and c.actif = true
  ) then
    raise exception 'Cette UE possède des EC actifs : retirez ou réaffectez d''abord ses EC avant de désactiver ou déplacer le semestre.';
  end if;
  return new;
end;
$function$;

drop trigger if exists proteger_ue_avec_ec on public.programme_ue;
create trigger proteger_ue_avec_ec
  before update on public.programme_ue
  for each row execute function public.proteger_ue_avec_ec();

-- Les cours historiques conservent ue_id = NULL et restent actifs.
-- Les EC utilisent la table cours existante : les affectations et leur validation SGAC sont réutilisées.

commit;
