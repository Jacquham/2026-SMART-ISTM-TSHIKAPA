begin;

-- SMART-ISTM-T'PA — Migration 0003 : fidélité de la maquette LMD et traçabilité des versions.
-- Migration additive : aucune ligne existante n'est supprimée.
-- À examiner puis exécuter manuellement dans Supabase après validation.

-- Les maquettes officielles peuvent contenir des crédits/heures décimaux (ex. 1,5 crédit).
alter table public.cours
  alter column credits type numeric(7,2) using credits::numeric,
  alter column volume_horaire type numeric(8,2) using volume_horaire::numeric,
  alter column heures_cm type numeric(8,2) using heures_cm::numeric,
  alter column heures_td type numeric(8,2) using heures_td::numeric,
  alter column heures_tp type numeric(8,2) using heures_tp::numeric;

alter table public.programme_ue
  alter column credits type numeric(7,2) using credits::numeric,
  alter column heures_cm type numeric(8,2) using heures_cm::numeric,
  alter column heures_td type numeric(8,2) using heures_td::numeric,
  alter column heures_tp type numeric(8,2) using heures_tp::numeric;

-- TPE : valeur NULL = non renseignée dans la source, 0 = explicitement zéro.
alter table public.cours
  add column if not exists heures_tpe numeric(8,2);

alter table public.programme_ue
  add column if not exists heures_tpe numeric(8,2);

-- Métadonnées de provenance et de période d'application de la maquette.
-- annee_debut reste l'année de démarrage du programme/cohorte ; elle n'est pas réutilisée ici.
alter table public.programmes
  add column if not exists intitule_officiel text,
  add column if not exists parcours_officiel text,
  add column if not exists reference_maquette text,
  add column if not exists version_maquette text,
  add column if not exists source_maquette_url text,
  add column if not exists annee_application_debut integer,
  add column if not exists annee_application_fin integer,
  add column if not exists import_maquette_le timestamptz,
  add column if not exists import_maquette_par uuid references public.profiles(id);

do $constraints$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'programmes_periode_maquette_coherente'
      and conrelid = 'public.programmes'::regclass
  ) then
    alter table public.programmes
      add constraint programmes_periode_maquette_coherente
      check (
        annee_application_fin is null
        or annee_application_debut is null
        or annee_application_fin >= annee_application_debut
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'cours_credits_nonneg'
      and conrelid = 'public.cours'::regclass
  ) then
    alter table public.cours add constraint cours_credits_nonneg check (credits is null or credits >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'programme_ue_credits_nonneg'
      and conrelid = 'public.programme_ue'::regclass
  ) then
    alter table public.programme_ue add constraint programme_ue_credits_nonneg check (credits >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'programme_ue_heures_nonneg'
      and conrelid = 'public.programme_ue'::regclass
  ) then
    alter table public.programme_ue add constraint programme_ue_heures_nonneg
      check (heures_cm >= 0 and heures_td >= 0 and heures_tp >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'cours_heures_tpe_nonneg'
      and conrelid = 'public.cours'::regclass
  ) then
    alter table public.cours
      add constraint cours_heures_tpe_nonneg
      check (heures_tpe is null or heures_tpe >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'programme_ue_heures_tpe_nonneg'
      and conrelid = 'public.programme_ue'::regclass
  ) then
    alter table public.programme_ue
      add constraint programme_ue_heures_tpe_nonneg
      check (heures_tpe is null or heures_tpe >= 0);
  end if;
end;
$constraints$;

-- Inclure le TPE dans le verrouillage structurel des EC.
create or replace function public.proteger_ec_programme()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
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
             new.annee_academique, new.credits, new.volume_horaire, new.heures_cm,
             new.heures_td, new.heures_tp, new.heures_tpe, new.ue_id, new.actif)
         is not distinct from
         row(old.code, old.intitule, old.section_id, old.promotion, old.semestre,
             old.annee_academique, old.credits, old.volume_horaire, old.heures_cm,
             old.heures_td, old.heures_tp, old.heures_tpe, old.ue_id, old.actif) then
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

create index if not exists programmes_periode_maquette_idx
  on public.programmes (section_id, grade, annee_application_debut, annee_application_fin);

-- Empêcher la validation d'une maquette incomplète ou incohérente.
-- Les EC restent facultatifs pour une UE qui n'en comporte pas dans la source.
create or replace function public.verifier_maquette_avant_validation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_semestre record;
begin
  if new.statut = 'valide' and old.statut is distinct from 'valide' then
    for v_semestre in
      select s.numero,
             coalesce(sum(pu.credits), 0) as credits
        from generate_series(1, new.duree_semestres) as s(numero)
        left join public.programme_ue pu
          on pu.programme_id = new.id
         and pu.semestre = s.numero
         and pu.actif = true
       group by s.numero
    loop
      if v_semestre.credits <> 30 then
        raise exception 'Validation impossible : le semestre % totalise % crédit(s), au lieu de 30.',
          v_semestre.numero, v_semestre.credits;
      end if;
    end loop;

    if exists (
      select 1
        from public.programme_ue pu
        join lateral (
          select count(*) as nombre,
                 coalesce(sum(c.credits), 0) as credits,
                 coalesce(sum(c.heures_cm), 0) as heures_cm,
                 coalesce(sum(c.heures_td), 0) as heures_td,
                 coalesce(sum(c.heures_tp), 0) as heures_tp,
                 count(c.heures_tpe) as tpe_renseignes,
                 coalesce(sum(c.heures_tpe), 0) as heures_tpe
            from public.cours c
           where c.ue_id = pu.id
             and c.actif = true
        ) ec on ec.nombre > 0
       where pu.programme_id = new.id
         and pu.actif = true
         and (
           ec.credits <> pu.credits
           or ec.heures_cm <> pu.heures_cm
           or ec.heures_td <> pu.heures_td
           or ec.heures_tp <> pu.heures_tp
           or (
             pu.heures_tpe is not null
             and (
               ec.tpe_renseignes <> ec.nombre
               or ec.heures_tpe <> pu.heures_tpe
             )
           )
         )
    ) then
      raise exception 'Validation impossible : au moins une UE présente des totaux EC différents (crédits, CMI, TD, TP ou TPE).';
    end if;
  end if;

  return new;
end;
$function$;

drop trigger if exists verifier_maquette_avant_validation on public.programmes;
create trigger verifier_maquette_avant_validation
  before update of statut on public.programmes
  for each row execute function public.verifier_maquette_avant_validation();

comment on column public.programmes.annee_debut is
  'Année de démarrage du programme/cohorte ; distincte de la période d’application de la maquette.';
comment on column public.programmes.annee_application_debut is
  'Année de début d’application de la version de maquette (ex. 2026 pour 2026-2027).';
comment on column public.programmes.annee_application_fin is
  'Dernière année académique de démarrage couverte ; NULL signifie période ouverte/non clôturée.';
comment on column public.programme_ue.heures_tpe is
  'Heures de travaux personnels de l’étudiant ; NULL si non indiquées dans la source officielle.';
comment on column public.cours.heures_tpe is
  'Heures de travaux personnels de l’étudiant pour cet EC ; NULL si non indiquées dans la source officielle.';

commit;
