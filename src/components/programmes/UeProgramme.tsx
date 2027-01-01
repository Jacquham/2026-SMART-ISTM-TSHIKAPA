import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { COLONNES_UE, CREDITS_PAR_SEMESTRE, totalHeures } from './types';
import type { Programme, UniteEnseignement } from './types';
import GestionEc from './GestionEc';

type Props = {
  programme: Programme;
  // Vrai seulement pour le SGAC, sur un programme en brouillon.
  modifiable: boolean;
  onChange: () => void;
};

type Edition = {
  id: string | null;
  semestre: number;
  code: string;
  intitule: string;
  credits: number;
  heures_cm: number;
  heures_td: number;
  heures_tp: number;
  heures_tpe: number | null;
  obligatoire: boolean;
  description: string;
};

const champ =
  'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none';

const nombre = (v: string): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const vide = (semestre: number): Edition => ({
  id: null,
  semestre,
  code: '',
  intitule: '',
  credits: 3,
  heures_cm: 0,
  heures_td: 0,
  heures_tp: 0,
  heures_tpe: null,
  obligatoire: true,
  description: '',
});

export default function UeProgramme({ programme, modifiable, onChange }: Props) {
  const [ues, setUes] = useState<UniteEnseignement[]>([]);
  const [chargement, setChargement] = useState(true);
  const [edition, setEdition] = useState<Edition | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('programme_ue')
      .select(COLONNES_UE)
      .eq('programme_id', programme.id)
      .eq('actif', true)
      .order('semestre')
      .order('code');
    if (!error) setUes((data ?? []) as UniteEnseignement[]);
    setChargement(false);
  }, [programme.id]);

  useEffect(() => {
    setChargement(true);
    setEdition(null);
    setErreur(null);
    charger();
  }, [charger]);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edition) return;
    setErreur(null);

    if (!edition.code.trim() || !edition.intitule.trim()) {
      setErreur('Renseignez le code et l\'intitulé.');
      return;
    }
    if (!Number.isFinite(edition.credits) || edition.credits < 0 || edition.credits > CREDITS_PAR_SEMESTRE) {
      setErreur(`Les crédits doivent être compris entre 0 et ${CREDITS_PAR_SEMESTRE}, décimales autorisées.`);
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
      semestre: edition.semestre,
      credits: edition.credits,
      heures_cm: edition.heures_cm,
      heures_td: edition.heures_td,
      heures_tp: edition.heures_tp,
      heures_tpe: edition.heures_tpe,
      obligatoire: edition.obligatoire,
      description: edition.description.trim() || null,
    };

    let message: string | null = null;
    let codeErreur: string | undefined;

    if (edition.id) {
      const { error } = await supabase.from('programme_ue').update(champs).eq('id', edition.id);
      message = error?.message ?? null;
      codeErreur = error?.code;
    } else {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        setEnCours(false);
        setErreur('Session expirée : reconnectez-vous.');
        return;
      }
      const { error } = await supabase
        .from('programme_ue')
        .insert({ ...champs, programme_id: programme.id, cree_par: auth.user.id });
      message = error?.message ?? null;
      codeErreur = error?.code;
    }

    setEnCours(false);
    if (message) {
      setErreur(codeErreur === '23505' ? 'Ce code d\'UE existe déjà dans ce programme.' : message);
      return;
    }
    setEdition(null);
    await charger();
    onChange();
  };

  const retirer = async (u: UniteEnseignement) => {
    if (!window.confirm(`Retirer l'UE ${u.code} ? Elle restera dans le journal d'audit.`)) return;
    setErreur(null);
    const { error } = await supabase.from('programme_ue').update({ actif: false }).eq('id', u.id);
    if (error) {
      setErreur(error.message);
      return;
    }
    await charger();
    onChange();
  };

  if (chargement) return <p className="text-sm text-slate-500">Chargement des unités d'enseignement…</p>;

  const semestres = Array.from({ length: programme.duree_semestres }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      {erreur && !edition && <p className="text-sm text-red-600">{erreur}</p>}

      {semestres.map((s) => {
        const liste = ues.filter((u) => u.semestre === s);
        const credits = liste.reduce((somme, u) => somme + u.credits, 0);
        const horsNorme = liste.length > 0 && credits !== CREDITS_PAR_SEMESTRE;

        return (
          <section key={s} className="card p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-navy-700">Semestre {s}</h3>
              <span className={`text-xs font-medium ${horsNorme ? 'text-red-600' : 'text-slate-500'}`}>
                {credits} / {CREDITS_PAR_SEMESTRE} crédits
              </span>
            </div>

            {horsNorme && (
              <p className="mt-1 text-xs text-red-600">
                Ce semestre n'atteint pas {CREDITS_PAR_SEMESTRE} crédits (signalé, sans blocage).
              </p>
            )}

            {liste.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">Aucune unité d'enseignement.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {liste.map((u) => (
                  <li key={u.id} className="py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">
                          {u.code} · {u.obligatoire ? 'Obligatoire' : 'Optionnelle'}
                        </p>
                        <p className="text-sm font-medium text-slate-800">{u.intitule}</p>
                        <p className="text-xs text-slate-500">
                          {u.credits} crédits · {totalHeures(u)} h présentiel (CMI {u.heures_cm}, TD {u.heures_td}, TP {u.heures_tp}) · {u.heures_tpe === null ? 'TPE non précisé' : `TPE ${u.heures_tpe} h`}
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
                                id: u.id,
                                semestre: u.semestre,
                                code: u.code,
                                intitule: u.intitule,
                                credits: u.credits,
                                heures_cm: u.heures_cm,
                                heures_td: u.heures_td,
                                heures_tp: u.heures_tp,
                                heures_tpe: u.heures_tpe,
                                obligatoire: u.obligatoire,
                                description: u.description ?? '',
                              });
                            }}
                          >
                            Modifier
                          </button>
                          <button type="button" className="font-medium text-red-600" onClick={() => retirer(u)}>
                            Retirer
                          </button>
                        </div>
                      )}
                    </div>
                    <GestionEc programme={programme} ue={u} modifiable={modifiable} />
                  </li>
                ))}
              </ul>
            )}

            {modifiable && edition?.semestre === s && (
              <form onSubmit={enregistrer} className="mt-3 space-y-3 rounded-md bg-slate-50 p-3">
                <p className="text-sm font-semibold text-navy-700">
                  {edition.id ? 'Modifier l\'UE' : `Nouvelle UE, semestre ${s}`}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-medium text-slate-700">
                    Code
                    <input
                      className={champ}
                      value={edition.code}
                      onChange={(e) => setEdition({ ...edition, code: e.target.value })}
                      maxLength={20}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Crédits
                    <input
                      type="number"
                      className={champ}
                      min={0}
                      step="0.5"
                      max={CREDITS_PAR_SEMESTRE}
                      value={edition.credits}
                      onChange={(e) => setEdition({ ...edition, credits: nombre(e.target.value) })}
                    />
                  </label>
                </div>

                <label className="block text-sm font-medium text-slate-700">
                  Intitulé
                  <input
                    className={champ}
                    value={edition.intitule}
                    onChange={(e) => setEdition({ ...edition, intitule: e.target.value })}
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-medium text-slate-700">
                    CMI (h)
                    <input
                      type="number"
                      className={champ}
                      min={0}
                      step="0.25"
                      value={edition.heures_cm}
                      onChange={(e) => setEdition({ ...edition, heures_cm: nombre(e.target.value) })}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    TD (h)
                    <input
                      type="number"
                      className={champ}
                      min={0}
                      step="0.25"
                      value={edition.heures_td}
                      onChange={(e) => setEdition({ ...edition, heures_td: nombre(e.target.value) })}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    TP (h)
                    <input
                      type="number"
                      className={champ}
                      min={0}
                      step="0.25"
                      value={edition.heures_tp}
                      onChange={(e) => setEdition({ ...edition, heures_tp: nombre(e.target.value) })}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    TPE (h, facultatif)
                    <input type="number" min={0} step="0.25" className={champ} value={edition.heures_tpe ?? ''}
                      onChange={(e) => setEdition({ ...edition, heures_tpe: e.target.value === '' ? null : Number(e.target.value) })} />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={edition.obligatoire}
                    onChange={(e) => setEdition({ ...edition, obligatoire: e.target.checked })}
                  />
                  UE obligatoire
                </label>

                <label className="block text-sm font-medium text-slate-700">
                  Description (facultatif)
                  <textarea
                    className={champ}
                    rows={2}
                    value={edition.description}
                    onChange={(e) => setEdition({ ...edition, description: e.target.value })}
                  />
                </label>

                {erreur && <p className="text-sm text-red-600">{erreur}</p>}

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

            {modifiable && edition?.semestre !== s && (
              <button
                type="button"
                className="mt-2 text-sm font-medium text-navy-700"
                onClick={() => {
                  setErreur(null);
                  setEdition(vide(s));
                }}
              >
                + Ajouter une UE
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
