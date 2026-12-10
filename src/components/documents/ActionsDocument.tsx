import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { dateFr, delaiEchu, messageDoc, type Doc } from './types';

type Props = { d: Doc; peutGerer: boolean; estDG: boolean; onChange: () => void };

type Mode = 'archiver' | 'restaurer' | 'destruction' | 'autoriser' | 'refuser' | null;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ActionsDocument({ d, peutGerer, estDG, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [motif, setMotif] = useState('');
  const [refPv, setRefPv] = useState('');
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
      setErreur(messageDoc(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    setMotif('');
    setRefPv('');
    onChange();
  };

  const peutArchiver = peutGerer && d.statut === 'actif';
  const peutRestaurer = peutGerer && d.statut === 'archive';
  const peutProposer = peutRestaurer && delaiEchu(d);
  const attenteDG = d.statut === 'destruction_proposee';
  const peutDecider = estDG && attenteDG;

  if (!peutArchiver && !peutRestaurer && !attenteDG && !message) return null;

  const retour = (
    <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
      Retour
    </button>
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {peutArchiver && mode === null && (
        <button type="button" onClick={() => setMode('archiver')} className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white">
          Archiver le document
        </button>
      )}
      {peutArchiver && mode === 'archiver' && (
        <div className="space-y-2">
          <p className="text-xs text-slate-600">
            Le document sera archivé et son délai de conservation calculé d'après la règle de sa catégorie. Il ne sera plus modifiable.
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('archiver_document', { p_id: d.id }, 'Document archivé.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer l'archivage
            </button>
            {retour}
          </div>
        </div>
      )}

      {peutRestaurer && mode === null && (
        <div className="space-y-2">
          {!peutProposer && d.echeance_conservation && (
            <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-600">
              Délai de conservation jusqu'au {dateFr(d.echeance_conservation)}.
            </p>
          )}
          {d.sort_final === 'conserver' && (
            <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-600">Conservation définitive : aucune destruction prévue.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {peutProposer && (
              <button type="button" onClick={() => setMode('destruction')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white">
                Proposer la destruction
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMode('restaurer');
                setMotif('');
              }}
              className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
            >
              Restaurer
            </button>
          </div>
        </div>
      )}

      {peutRestaurer && mode === 'restaurer' && (
        <div className="space-y-2">
          <input aria-label="Motif de la restauration" placeholder="Motif de la restauration (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('restaurer_document', { p_id: d.id, p_motif: motif }, 'Document restauré.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer la restauration
            </button>
            {retour}
          </div>
        </div>
      )}

      {peutRestaurer && mode === 'destruction' && (
        <div className="space-y-2">
          <input aria-label="Observation" placeholder="Observation pour la Direction générale (facultatif)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('proposer_destruction', { p_id: d.id, p_motif: motif }, 'Destruction proposée à la Direction générale.')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer la proposition
            </button>
            {retour}
          </div>
        </div>
      )}

      {attenteDG && !peutDecider && (
        <p className="text-sm text-slate-600">Destruction proposée : en attente de l'autorisation de la Direction générale.</p>
      )}

      {peutDecider && mode === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode('autoriser')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white">
            Autoriser la destruction
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('refuser');
              setMotif('');
            }}
            className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
          >
            Refuser (conserver)
          </button>
        </div>
      )}

      {peutDecider && mode === 'autoriser' && (
        <div className="space-y-2">
          <p className="text-xs text-slate-600">Les fichiers deviendront inaccessibles. La fiche du document restera comme trace.</p>
          <input aria-label="Référence du procès-verbal" placeholder="Référence du procès-verbal de destruction (obligatoire)" value={refPv} onChange={(ev) => setRefPv(ev.target.value)} className={champ} />
          <input aria-label="Observation" placeholder="Observation (facultatif)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('decider_destruction', { p_id: d.id, p_decision: 'detruit', p_ref: refPv, p_motif: motif }, 'Destruction autorisée.')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer la destruction
            </button>
            {retour}
          </div>
        </div>
      )}

      {peutDecider && mode === 'refuser' && (
        <div className="space-y-2">
          <input aria-label="Motif du refus" placeholder="Motif (obligatoire). Nouvel examen dans un an." value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('decider_destruction', { p_id: d.id, p_decision: 'refuse', p_ref: null, p_motif: motif }, 'Destruction refusée : nouvel examen dans un an.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer le refus
            </button>
            {retour}
          </div>
        </div>
      )}
    </div>
  );
}
