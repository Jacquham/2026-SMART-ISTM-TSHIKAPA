import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import FormulaireParcours from './FormulaireParcours';
import {
  COLONNES_EVENEMENT,
  COULEUR_SITUATION,
  LIBELLE_SITUATION,
  LIBELLE_TYPE,
  dateFr,
  messageParcours,
  situationDe,
  type Cible,
  type EvenementParcours,
} from './types';

type Props = {
  etudiant: Cible;
  peutGerer: boolean;
  estSGAC: boolean;
  onChange: () => void;
  onFermer: () => void;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function DossierParcours({ etudiant, peutGerer, estSGAC, onChange, onFermer }: Props) {
  const [evenements, setEvenements] = useState<EvenementParcours[]>([]);
  const [chargement, setChargement] = useState(true);
  const [nouveau, setNouveau] = useState(false);
  const [annulation, setAnnulation] = useState(false);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('parcours_evenements')
      .select(COLONNES_EVENEMENT)
      .eq('etudiant_id', etudiant.id)
      .order('date_effet', { ascending: false })
      .order('cree_le', { ascending: false });
    setChargement(false);
    setEvenements((data ?? []) as EvenementParcours[]);
  }, [etudiant.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const recharger = () => {
    void charger();
    onChange();
  };

  const derniere = evenements.find((x) => !x.annule) ?? null;
  const situation = derniere ? situationDe(derniere.type_evt) : null;

  const annuler = async () => {
    if (!derniere) return;
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('annuler_evenement_parcours', { p_id: derniere.id, p_motif: motif });
    setEnvoi(false);
    if (error) {
      setErreur(messageParcours(error.message));
      return;
    }
    setAnnulation(false);
    setMotif('');
    recharger();
  };

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{etudiant.nom}</p>
          {etudiant.matricule && <p className="text-xs text-slate-500">{etudiant.matricule}</p>}
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      {situation && (
        <p className="text-sm text-slate-700">
          Situation actuelle :{' '}
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_SITUATION[situation]}`}>{LIBELLE_SITUATION[situation]}</span>
          {derniere?.promotion ? ` · promotion ${derniere.promotion}` : ''}
        </p>
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Enregistrer un événement'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireParcours etudiantFixe={etudiant} onChange={recharger} onTermine={() => setNouveau(false)} />
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">Historique du parcours</p>
        {chargement ? (
          <p className="text-xs text-slate-500">Chargement…</p>
        ) : evenements.length === 0 ? (
          <p className="text-xs text-slate-500">Aucun événement enregistré.</p>
        ) : (
          evenements.map((x) => (
            <div key={x.id} className={`space-y-1 rounded-lg border border-slate-200 p-3 ${x.annule ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <p className={`text-sm font-semibold text-navy-800 ${x.annule ? 'line-through' : ''}`}>{LIBELLE_TYPE[x.type_evt]}</p>
                <p className="shrink-0 text-xs text-slate-500">{dateFr(x.date_effet)}</p>
              </div>
              <p className="text-xs text-slate-600">
                {[x.reference, x.annee_academique, x.promotion ? `Promotion ${x.promotion}` : null].filter(Boolean).join(' · ')}
              </p>
              {x.motif && <p className="text-xs text-slate-600">Motif : {x.motif}</p>}
              {x.reference_decision && <p className="text-xs text-slate-600">Décision : {x.reference_decision}</p>}
              {x.annule && <p className="text-xs font-semibold text-red-700">Annulé : {x.motif_annulation}</p>}
            </div>
          ))
        )}
      </div>

      {estSGAC && derniere && (
        <div className="space-y-2 rounded-lg border border-slate-200 p-3">
          {erreur && <p className="text-sm text-red-700">{erreur}</p>}
          {!annulation ? (
            <button type="button" onClick={() => setAnnulation(true)} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
              Annuler le dernier événement
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-slate-600">
                Cela annule « {LIBELLE_TYPE[derniere.type_evt]} » du {dateFr(derniere.date_effet)}. L'événement reste visible, barré.
              </p>
              <input aria-label="Motif de l'annulation" placeholder="Motif de l'annulation (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
              <div className="flex gap-2">
                <button type="button" disabled={envoi} onClick={() => void annuler()} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  Confirmer l'annulation
                </button>
                <button type="button" onClick={() => setAnnulation(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                  Retour
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
      }
