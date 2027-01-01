begin;

-- SMART-ISTM-T'PA — Import atomique d'une maquette officielle au format JSON.
-- Réservé au SGAC ; programme obligatoirement en brouillon.
-- Toute erreur annule l'import complet (UE et EC), sans import partiel.

create or replace function public.importer_maquette_lmd(
  p_programme_id uuid,
  p_maquette jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_programme public.programmes%rowtype;
  v_ue jsonb;
  v_ec jsonb;
  v_ecs jsonb;
  v_ue_id uuid;
  v_semestre integer;
  v_code text;
  v_code_ue text;
  v_ec_index integer;
  v_intitule text;
  v_credits numeric(7,2);
  v_cm numeric(8,2);
  v_td numeric(8,2);
  v_tp numeric(8,2);
  v_tpe numeric(8,2);
  v_ec_cm numeric(8,2);
  v_ec_td numeric(8,2);
  v_ec_tp numeric(8,2);
  v_ec_tpe numeric(8,2);
  v_ec_credits numeric(7,2);
  v_ec_tpe_count integer;
  v_promotion_prefix text;
  v_annee integer;
  v_obligatoire boolean;
  v_nombre_ues integer := 0;
  v_nombre_ec integer := 0;
begin
  if not public.peut_gerer_programmes() then
    raise exception 'Seul le SGAC est autorisé à importer une maquette.';
  end if;

  select * into v_programme
    from public.programmes
   where id = p_programme_id
   for update;

  if not found then
    raise exception 'Programme introuvable.';
  end if;
  if v_programme.statut <> 'brouillon' then
    raise exception 'Le programme doit être en brouillon pour importer une maquette.';
  end if;
  if p_maquette is null or jsonb_typeof(p_maquette) <> 'object'
     or jsonb_typeof(p_maquette->'ues') <> 'array' then
    raise exception 'Format JSON invalide : un tableau "ues" est obligatoire.';
  end if;
  if jsonb_array_length(p_maquette->'ues') = 0 then
    raise exception 'Le tableau "ues" ne peut pas être vide.';
  end if;

  v_promotion_prefix := case lower(v_programme.grade)
    when 'graduat' then 'G'
    when 'licence' then 'L'
    when 'master' then 'M'
    when 'doctorat' then 'D'
    else null
  end;
  if v_promotion_prefix is null then
    raise exception 'Grade de programme non reconnu : %.', v_programme.grade;
  end if;

  for v_ue in select value from jsonb_array_elements(p_maquette->'ues')
  loop
    v_semestre := nullif(v_ue->>'semestre', '')::integer;
    v_code := upper(trim(coalesce(v_ue->>'code', '')));
    v_intitule := trim(coalesce(v_ue->>'intitule', ''));
    v_code_ue := v_code;
    v_credits := nullif(v_ue->>'credits', '')::numeric;
    v_ecs := coalesce(v_ue->'ecs', '[]'::jsonb);

    if v_semestre is null or v_semestre < 1 or v_semestre > v_programme.duree_semestres then
      raise exception 'Semestre invalide pour l''UE %.', coalesce(v_code, '(sans code)');
    end if;
    if v_code = '' or v_intitule = '' or v_credits is null or v_credits < 0 then
      raise exception 'Code, intitulé et crédits valides obligatoires pour chaque UE.';
    end if;
    if jsonb_typeof(v_ecs) <> 'array' then
      raise exception 'La liste "ecs" de l''UE % doit être un tableau.', v_code;
    end if;

    -- Si les heures de l'UE ne sont pas données, elles sont calculées à partir des EC.
    select
      coalesce(sum(nullif(value->>'heures_cm', '')::numeric), 0),
      coalesce(sum(nullif(value->>'heures_td', '')::numeric), 0),
      coalesce(sum(nullif(value->>'heures_tp', '')::numeric), 0),
      coalesce(sum(nullif(value->>'credits', '')::numeric), 0),
      count(*) filter (where value ? 'heures_tpe' and value->>'heures_tpe' is not null),
      coalesce(sum(nullif(value->>'heures_tpe', '')::numeric), 0)
      into v_ec_cm, v_ec_td, v_ec_tp, v_ec_credits, v_ec_tpe_count, v_ec_tpe
      from jsonb_array_elements(v_ecs);

    if jsonb_array_length(v_ecs) > 0 and v_ec_credits <> v_credits then
      raise exception 'Les crédits des EC de l''UE % totalisent %, au lieu de %.',
        v_code, v_ec_credits, v_credits;
    end if;

    v_cm := coalesce(nullif(v_ue->>'heures_cm', '')::numeric, v_ec_cm, 0);
    v_td := coalesce(nullif(v_ue->>'heures_td', '')::numeric, v_ec_td, 0);
    v_tp := coalesce(nullif(v_ue->>'heures_tp', '')::numeric, v_ec_tp, 0);
    v_tpe := case
      when v_ue ? 'heures_tpe' and v_ue->>'heures_tpe' is not null
        then (v_ue->>'heures_tpe')::numeric
      when jsonb_array_length(v_ecs) > 0 and v_ec_tpe_count = jsonb_array_length(v_ecs)
        then v_ec_tpe
      else null
    end;

    if jsonb_array_length(v_ecs) > 0 and (
      v_cm <> v_ec_cm or v_td <> v_ec_td or v_tp <> v_ec_tp
      or (v_tpe is not null and (v_ec_tpe_count <> jsonb_array_length(v_ecs) or v_tpe <> v_ec_tpe))
    ) then
      raise exception 'Les heures CMI/TD/TP/TPE des EC ne correspondent pas aux totaux de l''UE %.', v_code;
    end if;

    v_obligatoire := coalesce(nullif(v_ue->>'obligatoire', '')::boolean, true);

    insert into public.programme_ue (
      programme_id, code, intitule, semestre, credits,
      heures_cm, heures_td, heures_tp, heures_tpe,
      obligatoire, description, cree_par, actif
    ) values (
      p_programme_id, v_code, v_intitule, v_semestre, v_credits,
      v_cm, v_td, v_tp, v_tpe,
      v_obligatoire, nullif(trim(coalesce(v_ue->>'description', '')), ''),
      auth.uid(), true
    )
    returning id into v_ue_id;

    v_annee := v_programme.annee_debut + ((v_semestre - 1) / 2);
    v_ec_index := 0;
    for v_ec in select value from jsonb_array_elements(v_ecs)
    loop
      v_ec_index := v_ec_index + 1;
      v_code := upper(coalesce(nullif(trim(coalesce(v_ec->>'code', '')), ''), v_code_ue || '-EC' || v_ec_index::text));
      v_intitule := trim(coalesce(v_ec->>'intitule', ''));
      v_ec_credits := nullif(v_ec->>'credits', '')::numeric;
      v_ec_cm := coalesce(nullif(v_ec->>'heures_cm', '')::numeric, 0);
      v_ec_td := coalesce(nullif(v_ec->>'heures_td', '')::numeric, 0);
      v_ec_tp := coalesce(nullif(v_ec->>'heures_tp', '')::numeric, 0);
      v_ec_tpe := nullif(v_ec->>'heures_tpe', '')::numeric;

      if v_intitule = '' or v_ec_credits is null or v_ec_credits < 0 then
        raise exception 'Intitulé et crédits valides obligatoires pour chaque EC de l''UE %.', v_ue_id;
      end if;
      if v_ec_cm < 0 or v_ec_td < 0 or v_ec_tp < 0 or (v_ec_tpe is not null and v_ec_tpe < 0) then
        raise exception 'Les heures d''un EC ne peuvent pas être négatives.';
      end if;

      insert into public.cours (
        code, intitule, section_id, promotion, semestre, annee_academique,
        credits, volume_horaire, heures_cm, heures_td, heures_tp, heures_tpe,
        statut, ue_id, actif
      ) values (
        v_code, v_intitule, v_programme.section_id,
        v_promotion_prefix || ceil(v_semestre::numeric / 2)::integer,
        'S' || v_semestre::text,
        v_annee::text || '-' || (v_annee + 1)::text,
        v_ec_credits, v_ec_cm + v_ec_td + v_ec_tp,
        v_ec_cm, v_ec_td, v_ec_tp, v_ec_tpe,
        'a_venir', v_ue_id, true
      );
      v_nombre_ec := v_nombre_ec + 1;
    end loop;

    v_nombre_ues := v_nombre_ues + 1;
  end loop;

  update public.programmes
     set intitule_officiel = coalesce(nullif(p_maquette->>'intitule_officiel', ''), intitule_officiel),
         parcours_officiel = coalesce(nullif(p_maquette->>'parcours_officiel', ''), parcours_officiel),
         reference_maquette = coalesce(nullif(p_maquette->>'reference_maquette', ''), reference_maquette),
         version_maquette = coalesce(nullif(p_maquette->>'version_maquette', ''), version_maquette),
         source_maquette_url = coalesce(nullif(p_maquette->>'source_maquette_url', ''), source_maquette_url),
         annee_application_debut = coalesce(nullif(p_maquette->>'annee_application_debut', '')::integer, annee_application_debut),
         annee_application_fin = coalesce(nullif(p_maquette->>'annee_application_fin', '')::integer, annee_application_fin),
         import_maquette_le = now(),
         import_maquette_par = auth.uid()
   where id = p_programme_id;

  return jsonb_build_object('ues_importees', v_nombre_ues, 'ecs_importes', v_nombre_ec);
end;
$function$;

revoke all on function public.importer_maquette_lmd(uuid, jsonb) from public;
grant execute on function public.importer_maquette_lmd(uuid, jsonb) to authenticated;

commit;
