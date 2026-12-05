import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_PANNE, dateFr, type Equipement, type Panne } from './types';

type Props = {
  equipements: Equipement[];
  pannes: Panne[];
  peutGerer: boolean;
  onChange: () => void;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleurPanne: Record<string, string> = {
  signale: 'bg-red-50 text-red-700',
  en_cours: 'bg-gold-100 text-navy-900',
  resolu: 'bg-green-50 text-green-700',
};

const ORDRE: Record<string, number> = { signale: 0, en_cours: 1, resolu: 2 };

const messageRpc = (m: string): string => {
  if (m.includes('déjà résolue')) return 'Cette panne est déjà résolue.';
  if (m.includes('Indiquez comment')) return 'Indiquez comment la panne a été résolue.';
  return 'Opération refusée : réservée au secrétariat général administratif.';
};

export default function PannesLabo({ equipements, pannes, peutGerer, onChange }: Props) {
  const [resolId, setResolId] = useState<string | null>(null);
  const [resolution, setResolution] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const nomEq = (id: string): string => equipements.find((x) => x.id === id)?.designation ?? 'Équipement';
  const triees = [...pannes].sort((a, b) => ORDRE[a.statut] - ORDRE[b.statut]);

  const traiter = async (id: string, statut: 'en_cours' | 'resolu') => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.rpc('traiter_panne', {
      p_id: id,
      p_statut: statut,
      p_resolution: statut === 'resolu' ? resolution : null,
    });
    if (error) {
      setErreur(messageRpc(error.message));
      return;
    }
    setMessage(statut === 'resolu' ? 'Panne résolue.' : 'Panne prise en charge.');
    setResolId(null);
    setResolution('');
    onChange();
  };

  return (
    <div className="space-y-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {triees.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune panne enregistrée.</p>
      ) : (
        triees.map((p) => (
          <div key={p.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-navy-800">{nomEq(p.equipement_id)}</p>
                <p className="text-xs text-slate-500">Signalée le {dateFr(p.date_signalement)}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleurPanne[p.statut]}`}>
                {LIBELLE_PANNE[p.statut]}
              </span>
            </div>
            <p className="text-sm text-slate-700">{p.description}</p>
            {p.statut === 'resolu' && (
              <p className="text-xs text-slate-600">
                Résolue{p.date_resolution ? ` le ${dateFr(p.date_resolution)}` : ''} : {p.resolution}
              </p>
            )}
            {peutGerer && p.statut !== 'resolu' && resolId === p.id && (
              <div className="space-y-2">
                <input
                  aria-label="Résolution"
                  placeholder="Comment la panne a-t-elle été résolue ?"
                  value={resolution}
                  onChange={(ev) => setResolution(ev.target.value)}
                  className={champ}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void traiter(p.id, 'resolu')}
                    className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Confirmer la résolution
                  </button>
                  <button
                    type="button"
                    onClick={() => setResolId(null)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
            {peutGerer && p.statut !== 'resolu' && resolId !== p.id && (
              <div className="flex flex-wrap gap-2">
                {p.statut === 'signale' && (
                  <button
                    type="button"
                    onClick={() => void traiter(p.id, 'en_cours')}
                    className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
                  >
                    Prendre en charge
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setResolId(p.id);
                    setResolution('');
                  }}
                  className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white"
                >
                  Marquer comme résolue
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
                }
