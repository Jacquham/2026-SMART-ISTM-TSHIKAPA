import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { aujourdhui, dateFr, type Reunion } from './types';

type Props = { r: Reunion; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const messageRpc = (m: string): string => {
  if (m.includes('pas encore')) return "La réunion n'a pas encore eu lieu : la clôture est impossible avant sa date.";
  if (m.includes('Seul le compte')) return "Seul le compte rendu d'une réunion tenue peut être corrigé.";
  if (m.includes('Le compte rendu')) return 'Le compte rendu est obligatoire.';
  if (m.includes('motif')) return 'Un motif est obligatoire pour annuler.';
  if (m.includes('déjà')) return 'Cette réunion est déjà clôturée ou annulée.';
  return 'Opération refusée : réservée au secrétariat général administratif.';
};

export default function ClotureReunion({ r, peutGerer, onChange }: Props) {
  const [texte, setTexte] = useState(r.compte_rendu ?? '');
  const [motif, setMotif] = useState('');
  const [mode, setMode] = useState<'annulation' | 'edition' | null>(null);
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

  const futur = r.date_reunion > aujourdhui();

  return (
    <div className="space-y-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {r.statut === 'planifiee' && !peutGerer && (
        <p className="text-sm text-slate-600">Réunion planifiée : le compte rendu sera disponible après la réunion.</p>
      )}

      {r.statut === 'planifiee' && peutGerer && (
        <div className="space-y-3">
          {futur ? (
            <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-600">
              La réunion n'a pas encore eu lieu : la clôture sera possible à partir du {dateFr(r.date_reunion)}.
            </p>
          ) : (
            <div className="space-y-2 rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-navy-800">Clôturer la réunion</p>
              <textarea
                aria-label="Compte rendu"
                placeholder="Compte rendu de la réunion (obligatoire)"
                rows={6}
                value={texte}
                onChange={(ev) => setTexte(ev.target.value)}
                className={champ}
              />
              <button
                type="button"
                disabled={envoi}
                onClick={() => void executer('cloturer_reunion', { p_id: r.id, p_compte_rendu: texte }, 'Réunion clôturée.')}
                className="w-full rounded-lg bg-green-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50"
              >
                Clôturer la réunion
              </button>
            </div>
          )}

          {mode !== 'annulation' && (
            <button
              type="button"
              onClick={() => {
                setMode('annulation');
                setMotif('');
              }}
              className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
            >
              Annuler la réunion
            </button>
          )}
          {mode === 'annulation' && (
            <div className="space-y-2">
              <input
                aria-label="Motif de l'annulation"
                placeholder="Motif de l'annulation (obligatoire)"
                value={motif}
                onChange={(ev) => setMotif(ev.target.value)}
                className={champ}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={envoi}
                  onClick={() => void executer('annuler_reunion', { p_id: r.id, p_motif: motif }, 'Réunion annulée.')}
                  className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Confirmer l'annulation
                </button>
                <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                  Retour
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {r.statut === 'tenue' && (
        <div className="space-y-3">
          {mode !== 'edition' && (
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-navy-800">Compte rendu</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{r.compte_rendu}</p>
            </div>
          )}
          {peutGerer && mode !== 'edition' && (
            <button
              type="button"
              onClick={() => {
                setTexte(r.compte_rendu ?? '');
                setMode('edition');
              }}
              className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
            >
              Corriger le compte rendu
            </button>
          )}
          {peutGerer && mode === 'edition' && (
            <div className="space-y-2">
              <textarea
                aria-label="Compte rendu corrigé"
                rows={8}
                value={texte}
                onChange={(ev) => setTexte(ev.target.value)}
                className={champ}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={envoi}
                  onClick={() => void executer('modifier_compte_rendu', { p_id: r.id, p_texte: texte }, 'Compte rendu corrigé.')}
                  className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Enregistrer la correction
                </button>
                <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {r.statut === 'annulee' && (
        <div className="rounded-lg border border-slate-200 p-3">
          <p className="text-sm font-semibold text-navy-800">Réunion annulée</p>
          <p className="mt-1 text-sm text-slate-700">Motif : {r.motif_annulation}</p>
        </div>
      )}
    </div>
  );
      }
