import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import type { Programme, UniteEnseignement } from './types';

type Props = {
  programme: Programme;
  ue: UniteEnseignement;
  modifiable: boolean;
};

type ElementConstitutif = {
  id: string;
  code: string;
  intitule: string;
  promotion: string;
  semestre: string;
  annee_academique: string;
  credits: number | null;
  volume_horaire: number | null;
  heures_cm: number;
  heures_td: number;
  heures_tp: number;
  heures_tpe: number | null;
};

type Edition = {
  id: string | null;
  code: string;
  intitule: string;
  credits: number;
  heures_cm: number;
  heures_td: number;
  heures_tp: number;
  heures_tpe: number | null;
};

const champ =
  'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none';

const vide = (): Edition => ({
  id: null,
  code: '',
  intitule: '',
  credits: 0,
  heures_cm: 0,
  heures_td: 0,
  heures_tp: 0,
  heures_tpe: null,
});

function promotionPour(programme: Programme, semestre: number): string {
  const prefixes: Record<string, string> = {
    graduat: 'G',
    licence: 'L',
    master: 'M',
    doctorat: 'D',
  };
  const prefixe = prefixes[programme.grade] ?? 'L';
  return `${prefixe}${Math.ceil(semestre / 2)}`;
}

function anneeAcademiquePour(programme: Programme, semestre: number): string {
  const debut = programme.annee_debut + Math.floor((semestre - 1) / 2);
  return `${debut}-${debut + 1}`;
}

export default function GestionEc({ programme, ue, modifiable }: Props) {
  const [elements, setElements] = useState<ElementConstitutif[]>([]);
  const [chargement, setChargement] = useState(true);
  const [edition, setEdition] = useState<Edition | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('cours')
      .select('id, code, intitule, promotion, semestre, annee_academique, credits, volume_horaire, heures_cm, heures_td, heures_tp, heures_tpe')
      .eq('ue_id', ue.id)
      .eq('actif', true)
      .order('code');
    if (error) {
      setErreur(error.message);
    } else {
      setElements((data ?? []) as ElementConstitutif[]);
      setErreur(null);
    }
    setChargement(false);
  }, [ue.id]);

  useEffect(() => {
    setChargement(true);
    setEdition(null);
    void charger();
  }, [charger]);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    if (!edition) return;
    setErreur(null);

    if (!edition.code.trim() || !edition.intitule.trim()) {
      setErreur('Renseignez le code et l’intitulé de l’EC.');
      return;
    }
    if (!Number.isFinite(edition.credits) || edition.credits < 0 || edition.credits > 30) {
      setErreur('Les crédits doivent être compris entre 0 et 30, décimales autorisées.');
      return;
    }
    if ([edition.heures_cm, edition.heures_td, edition.heures_tp, edition.heures_tpe].some((h) => h !== null && (!Number.isFinite(h) || h < 0))) {
      setErreur('Les heures doivent être des nombres positifs ou nuls.');
      return;
    }

    setEnCours(true);
    const champs = {
      code: edition.code.trim().toUpperCase(),
      intitule: edition.intitule.trim(),
      credits: edition.credits,
      heures_cm: edition.heures_cm,
      heures_td: edition.heures_td,
      heures_tp: edition.heures_tp,
      heures_tpe: edition.heures_tpe,
      volume_horaire: edition.heures_cm + edition.heures_td + edition.heures_tp,
    };

    let error: { code: string; message: string } | null = null;
    if (edition.id) {
      ({ error } = await supabase.from('cours').update(champs).eq('id', edition.id));
    } else {
      ({ error } = await supabase.from('cours').insert({
        ...champs,
        section_id: programme.section_id,
        promotion: promotionPour(programme, ue.semestre),
        semestre: `S${ue.semestre}`,
        annee_academique: anneeAcademiquePour(programme, ue.semestre),
        ue_id: ue.id,
        statut: 'a_venir',
        actif: true,
      }));
    }
    setEnCours(false);

    if (error) {
      setErreur(
        error.code === '23505'
          ? 'Ce code EC existe déjà pour cette section et cette année académique.'
          : error.message,
      );
      return;
    }

    setEdition(null);
    await charger();
  };

  const retirer = async (ec: ElementConstitutif) => {
    if (!window.confirm(`Retirer l’EC « ${ec.code} – ${ec.intitule} » ? Il sera désactivé et conservé dans les données.`)) return;
    setErreur(null);
    const { count, error: erreurAffectation } = await supabase
      .from('affectations')
      .select('id', { count: 'exact', head: true })
      .eq('cours_id', ec.id);
    if (erreurAffectation) {
      setErreur(erreurAffectation.message);
      return;
    }
    if ((count ?? 0) > 0) {
      setErreur('Cet EC possède déjà une ou plusieurs affectations. Il ne peut pas être retiré afin de préserver les charges horaires et leur historique.');
      return;
    }
    const { error } = await supabase
      .from('cours')
      .update({ actif: false })
      .eq('id', ec.id)
      .eq('ue_id', ue.id);
    if (error) {
      setErreur(error.message);
      return;
    }
    await charger();
  };

  if (chargement) return <p className="mt-2 text-xs text-slate-500">Chargement des EC…</p>;

  const totalCreditsEc = elements.reduce((total, ec) => total + (ec.credits ?? 0), 0);
  const totalCm = elements.reduce((total, ec) => total + ec.heures_cm, 0);
  const totalTd = elements.reduce((total, ec) => total + ec.heures_td, 0);
  const totalTp = elements.reduce((total, ec) => total + ec.heures_tp, 0);
  const tpeConnu = ue.heures_tpe !== null;
  const totalTpeEc = elements.reduce((total, ec) => total + (ec.heures_tpe ?? 0), 0);
  const tpeEcComplet = elements.every((ec) => ec.heures_tpe !== null);
  const egal = (a: number, b: number) => Math.abs(a - b) < 0.005;
  const ecConformes =
    egal(totalCreditsEc, ue.credits) &&
    egal(totalCm, ue.heures_cm) &&
    egal(totalTd, ue.heures_td) &&
    egal(totalTp, ue.heures_tp) &&
    (!tpeConnu || (tpeEcComplet && egal(totalTpeEc, ue.heures_tpe ?? 0)));

  return (
    <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Éléments constitutifs (EC)
        </p>
        <span className="text-xs text-slate-500">{elements.length} EC</span>
      </div>

      {elements.length > 0 && (
        <p className={`mt-2 text-xs ${ecConformes ? 'text-green-700' : 'text-amber-700'}`}>
          Total EC : {totalCreditsEc} crédit(s) · CMI {totalCm}, TD {totalTd}, TP {totalTp}{tpeConnu ? `, TPE ${totalTpeEc}` : ''}
          {' '}— UE : {ue.credits} crédit(s) · CMI {ue.heures_cm}, TD {ue.heures_td}, TP {ue.heures_tp}{tpeConnu ? `, TPE ${ue.heures_tpe}` : ''}
          {' '}· {ecConformes ? 'Totaux concordants' : 'Totaux à harmoniser'}
        </p>
      )}
      {elements.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">Aucun EC enregistré pour cette UE.</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-200">
          {elements.map((ec) => (
            <li key={ec.id} className="py-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">{ec.code}</p>
                  <p className="text-sm font-medium text-slate-800">{ec.intitule}</p>
                  <p className="text-xs text-slate-500">
                    {ec.credits ?? 0} crédit(s) · {ec.volume_horaire ?? 0} h présentiel (CMI {ec.heures_cm}, TD {ec.heures_td}, TP {ec.heures_tp}) · {ec.heures_tpe === null ? 'TPE non précisé' : `TPE ${ec.heures_tpe} h`} · {ec.promotion} · {ec.annee_academique}
                  </p>
                </div>
                {modifiable && (
                  <div className="flex shrink-0 gap-2 text-xs">
                    <button
                      type="button"
                      className="font-medium text-navy-700"
                      onClick={() => {
                        setErreur(null);
                        setEdition({
                          id: ec.id,
                          code: ec.code,
                          intitule: ec.intitule,
                          credits: ec.credits ?? 0,
                          heures_cm: ec.heures_cm ?? 0,
                          heures_td: ec.heures_td ?? 0,
                          heures_tp: ec.heures_tp ?? 0,
                          heures_tpe: ec.heures_tpe ?? null,
                        });
                      }}
                    >
                      Modifier
                    </button>
                    <button type="button" className="font-medium text-red-600" onClick={() => retirer(ec)}>
                      Retirer
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {modifiable && !edition && (
        <button
          type="button"
          className="mt-2 text-sm font-medium text-navy-700"
          onClick={() => {
            setErreur(null);
            setEdition(vide());
          }}
        >
          + Ajouter un EC
        </button>
      )}

      {modifiable && edition && (
        <form onSubmit={enregistrer} className="mt-3 space-y-3 rounded-md bg-white p-3">
          <p className="text-sm font-semibold text-navy-700">
            {edition.id ? 'Modifier l’EC' : 'Nouvel élément constitutif'}
          </p>
          <label className="block text-sm font-medium text-slate-700">
            Code / identifiant interne
            <input
              className={champ}
              maxLength={30}
              placeholder="Code officiel ou identifiant interne"
              value={edition.code}
              onChange={(e) => setEdition({ ...edition, code: e.target.value })}
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">Si la maquette ne code pas l’EC, utilisez un identifiant interne clairement distinct du code ministériel.</span>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Intitulé
            <input
              className={champ}
              value={edition.intitule}
              onChange={(e) => setEdition({ ...edition, intitule: e.target.value })}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Crédits
            <input
              type="number"
              min={0}
              step="0.5"
              max={30}
              className={champ}
              value={edition.credits}
              onChange={(e) => setEdition({ ...edition, credits: Number(e.target.value) || 0 })}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-slate-700">
              CMI (h)
              <input type="number" min={0} step="0.25" className={champ} value={edition.heures_cm}
                onChange={(e) => setEdition({ ...edition, heures_cm: Number(e.target.value) || 0 })} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              TD (h)
              <input type="number" min={0} step="0.25" className={champ} value={edition.heures_td}
                onChange={(e) => setEdition({ ...edition, heures_td: Number(e.target.value) || 0 })} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              TP (h)
              <input type="number" min={0} step="0.25" className={champ} value={edition.heures_tp}
                onChange={(e) => setEdition({ ...edition, heures_tp: Number(e.target.value) || 0 })} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              TPE (h, facultatif)
              <input type="number" min={0} step="0.25" className={champ} value={edition.heures_tpe ?? ''}
                onChange={(e) => setEdition({ ...edition, heures_tpe: e.target.value === '' ? null : Number(e.target.value) })} />
            </label>
          </div>
          <p className="text-xs text-slate-500">Volume total calculé automatiquement : {edition.heures_cm + edition.heures_td + edition.heures_tp} h.</p>
          <p className="text-xs text-slate-500">
            {promotionPour(programme, ue.semestre)} · S{ue.semestre} · {anneeAcademiquePour(programme, ue.semestre)}
          </p>
          {erreur && <p role="alert" className="text-sm text-red-600">{erreur}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={enCours}
              className="flex-1 rounded-md bg-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {enCours ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEdition(null);
                setErreur(null);
              }}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Annuler
            </button>
          </div>
        </form>
      )}
      {erreur && !edition && <p role="alert" className="mt-2 text-sm text-red-600">{erreur}</p>}
    </div>
  );
}
