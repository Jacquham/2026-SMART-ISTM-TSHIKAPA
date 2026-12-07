import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Communication } from './types';

type Props = {
  c: Communication;
  peutGerer: boolean;
  estDG: boolean;
  onModifier: () => void;
  onChange: () => void;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const messageRpc = (m: string): string => {
  if (m.includes('Seul un brouillon')) return 'Seul un brouillon ou une communication refusée peut être soumis.';
  if (m.includes('Le titre et le contenu')) return 'Le titre et le contenu sont obligatoires.';
  if (m.includes('déjà été traitée')) return 'Cette communication a déjà été traitée.';
  if (m.includes('Seule une communication publiée')) return 'Seule une communication publiée peut être retirée ou épinglée.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  return 'Opération refusée : vérifiez vos droits.';
};

export default function ActionsCommunication({ c, peutGerer, estDG, onModifier, onChange }: Props) {
  const [mode, setMode] = useState<'refus' | 'retrait' | null>(null);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const executer = async (nom: string, params: Record<string, unknown>, succes: string) => {
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.rpc(nom, params);
    setEnvoi(false);
    if (error) {
      setErreur(messageRpc(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    setMotif('');
    onChange();
  };

  const peutSoumettre = peutGerer && (c.statut === 'brouillon' || c.statut === 'refuse');
  const peutDecider = estDG && c.statut === 'soumis';
  const peutPublie = (peutGerer || estDG) && c.statut === 'publie';
  const attente = peutGerer && !estDG && c.statut === 'soumis';

  if (!peutSoumettre && !peutDecider && !peutPublie && !attente && !message) return null;

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {attente && <p className="text-sm text-slate-600">En attente de la validation de la Direction générale.</p>}

      {peutSoumettre && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onModifier}
            className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
          >
            Modifier
          </button>
          <button
            type="button"
            disabled={envoi}
            onClick={() => void executer('soumettre_communication', { p_id: c.id }, 'Communication soumise à la Direction générale.')}
            className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Soumettre à la validation
          </button>
        </div>
      )}

      {peutDecider && mode !== 'refus' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={envoi}
            onClick={() =>
              void executer('decider_communication', { p_id: c.id, p_decision: 'publie', p_motif: null }, 'Communication publiée.')
            }
            className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Publier
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('refus');
              setMotif('');
            }}
            className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
          >
            Refuser
          </button>
        </div>
      )}

      {peutDecider && mode === 'refus' && (
        <div className="space-y-2">
          <input
            aria-label="Motif du refus"
            placeholder="Motif du refus (obligatoire)"
            value={motif}
            onChange={(ev) => setMotif(ev.target.value)}
            className={champ}
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() =>
                void executer('decider_communication', { p_id: c.id, p_decision: 'refuse', p_motif: motif }, 'Communication refusée.')
              }
              className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer le refus
            </button>
            <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Annuler
            </button>
          </div>
        </div>
      )}

      {peutPublie && mode !== 'retrait' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={envoi}
            onClick={() =>
              void executer(
                'epingler_communication',
                { p_id: c.id, p_valeur: !c.epingle },
                c.epingle ? 'Communication désépinglée.' : 'Communication épinglée en tête de liste.',
              )
            }
            className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700 disabled:opacity-50"
          >
            {c.epingle ? 'Désépingler' : 'Épingler en tête'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('retrait');
              setMotif('');
            }}
            className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
          >
            Retirer de la publication
          </button>
        </div>
      )}

      {peutPublie && mode === 'retrait' && (
        <div className="space-y-2">
          <input
            aria-label="Motif du retrait"
            placeholder="Motif du retrait (obligatoire)"
            value={motif}
            onChange={(ev) => setMotif(ev.target.value)}
            className={champ}
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('retirer_communication', { p_id: c.id, p_motif: motif }, 'Communication retirée.')}
              className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer le retrait
            </button>
            <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}
    </div>
  );
      }
