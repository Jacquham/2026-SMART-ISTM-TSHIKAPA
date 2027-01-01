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

create index if not exists programmes_periode_maquette_idx
  on public.programmes (section_id, grade, annee_application_debut, annee_application_fin);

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
