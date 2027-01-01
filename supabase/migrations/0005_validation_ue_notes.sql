begin;

-- SMART-ISTM-T'PA — Résultat académique au niveau UE.
-- Les notes restent saisies et validées au niveau EC.
-- Une UE est calculée seulement lorsque tous ses EC actifs ont une note validée.
-- Les crédits sont attribués une seule fois au niveau UE.

create or replace function public.releve_ue_etudiant(p_etudiant uuid)
returns table (
  etudiant_id uuid,
  ue_id uuid,
  code_ue text,
  intitule_ue text,
  semestre integer,
  promotion text,
  annee_academique text,
  moyenne_ue numeric,
  resultat_ue text,
  credits_ue numeric,
  nombre_ec integer,
  nombre_ec_valides integer
)
language sql
stable
security invoker
set search_path = public, pg_temp
as $function$
  select
    e.id,
    pu.id,
    pu.code,
    pu.intitule,
    pu.semestre,
    min(c.promotion),
    min(c.annee_academique),
    case
      when count(c.id) = (count(n.id) filter (where n.statut = 'validee'))
       and count(c.credits) = count(c.id)
       and coalesce(sum(c.credits), 0) > 0
      then round(
        (sum(n.note * c.credits) filter (where n.statut = 'validee')
          / nullif(sum(c.credits) filter (where n.statut = 'validee'), 0))::numeric,
        2
      )
      else null
    end,
    case
      when count(c.id) <> (count(n.id) filter (where n.statut = 'validee'))
        or count(c.credits) <> count(c.id)
        then 'en_attente'
      when coalesce(sum(c.credits), 0) <= 0 then 'en_attente'
      when (
        sum(n.note * c.credits) filter (where n.statut = 'validee')
        / nullif(sum(c.credits) filter (where n.statut = 'validee'), 0)
      ) >= 10 then 'valide'
      else 'non_valide'
    end,
    pu.credits,
    count(c.id)::integer,
    (count(n.id) filter (where n.statut = 'validee'))::integer
  from public.etudiants e
  join public.cours c
    on c.section_id = e.section_id
   and c.promotion = e.promotion
   and c.annee_academique = e.annee_academique
   and c.actif = true
  join public.programme_ue pu
    on pu.id = c.ue_id
   and pu.actif = true
  join public.programmes p
    on p.id = pu.programme_id
   and p.statut = 'valide'
  left join public.notes n
    on n.cours_id = c.id
   and n.etudiant_id = e.id
  where e.id = p_etudiant
  group by e.id, pu.id, pu.code, pu.intitule, pu.semestre, pu.credits
  order by pu.semestre, pu.code;
$function$;

revoke all on function public.releve_ue_etudiant(uuid) from public;
grant execute on function public.releve_ue_etudiant(uuid) to authenticated;

comment on function public.releve_ue_etudiant(uuid) is
  'Calcule la moyenne pondérée et le résultat de chaque UE à partir des notes EC validées. Tous les EC actifs doivent être validés ; seuil UE 10/20 ; crédits attribués au niveau UE uniquement.';

commit;
