-- AUDIT LMD — Notes / UE / EC
-- Lecture seule : cette requête ne modifie aucune table, donnée, politique ou fonction.
-- Exécuter dans Supabase > SQL Editor et copier le résultat complet.

with colonnes as (
  select
    'COLONNES'::text as section,
    c.table_name as objet,
    string_agg(
      c.column_name || ' (' || c.data_type ||
      case when c.is_nullable = 'NO' then ', NOT NULL' else '' end || ')',
      E'\n' order by c.ordinal_position
    ) as details
  from information_schema.columns c
  where c.table_schema = 'public'
    and (
      c.table_name ilike '%note%'
      or c.table_name ilike '%cours%'
      or c.table_name ilike '%etudiant%'
      or c.table_name ilike '%jury%'
      or c.table_name ilike '%resultat%'
      or c.table_name in ('programmes', 'programme_ue')
    )
  group by c.table_name
),
fonctions as (
  select
    'FONCTION RPC'::text as section,
    p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as objet,
    pg_get_functiondef(p.oid) as details
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and (
      p.proname ilike '%note%'
      or p.proname ilike '%releve%'
      or p.proname ilike '%bulletin%'
      or p.proname ilike '%jury%'
      or p.proname ilike '%resultat%'
    )
),
politiques as (
  select
    'POLITIQUE RLS'::text as section,
    schemaname || '.' || tablename || '.' || policyname as objet,
    'Commande: ' || cmd || E'\nUSING: ' || coalesce(qual, '') ||
    E'\nWITH CHECK: ' || coalesce(with_check, '') as details
  from pg_policies
  where schemaname = 'public'
    and (
      tablename ilike '%note%'
      or tablename ilike '%cours%'
      or tablename ilike '%etudiant%'
      or tablename ilike '%jury%'
      or tablename ilike '%resultat%'
    )
),
declencheurs as (
  select
    'DECLENCHEUR'::text as section,
    event_object_table || '.' || trigger_name as objet,
    action_timing || ' ' || event_manipulation || E'\n' || action_statement as details
  from information_schema.triggers
  where trigger_schema = 'public'
    and (
      event_object_table ilike '%note%'
      or event_object_table ilike '%cours%'
      or event_object_table ilike '%etudiant%'
      or event_object_table ilike '%jury%'
      or event_object_table ilike '%resultat%'
    )
),
contraintes as (
  select
    'CONTRAINTE'::text as section,
    cl.relname || '.' || con.conname as objet,
    pg_get_constraintdef(con.oid) as details
  from pg_constraint con
  join pg_class cl on cl.oid = con.conrelid
  join pg_namespace n on n.oid = cl.relnamespace
  where n.nspname = 'public'
    and (
      cl.relname ilike '%note%'
      or cl.relname ilike '%cours%'
      or cl.relname ilike '%etudiant%'
      or cl.relname ilike '%jury%'
      or cl.relname ilike '%resultat%'
      or cl.relname in ('programmes', 'programme_ue')
    )
)
select section, objet, details from colonnes
union all
select section, objet, details from fonctions
union all
select section, objet, details from politiques
union all
select section, objet, details from declencheurs
union all
select section, objet, details from contraintes
order by section, objet;
