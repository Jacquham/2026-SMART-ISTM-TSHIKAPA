import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { messageVisa, type Visa } from './types';

type Props = { v: Visa; moi: string; estDG: boolean; onChange: () => void };

type Mode = 'soumettre' | 'retirer' | 'reserves' | 'completer' | 'refuser' | null;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ActionsVisa({ v, moi, estDG, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const proprietaire = v.demandeur_id === moi;
  const peutSoumettre = proprietaire && (v.statut === 'brouillon' || v.statut === 'a_completer');
  const peutRetirer = proprietaire && (v.statut === 'brouillon' || v.statut === 'soumis' || v.statut === 'a_completer');
  const peutDecider = estDG && v.statut === 'soumis';

  const executer = async (nom: string, params: Record<string, unknown>, succes: string) => {
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.rpc(nom, params);
    setEnvoi(false);
    if (error) {
      setErreur(messageVisa(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    setTexte('');
    onChange();
  };

  const decider = (decision: string, succes: string) =>
    void executer('decider_visa', { p_id: v.id, p_decision: decision, p_texte: texte }, succes);

  if (!peutSoumettre && !peutRetirer && !peutDecider && !message) return null;

  const retour = (
    <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
      Retour
    </button>
  );

  const ouvrir = (m: Mode) => {
    setErreur(null);
    setTexte('');
    setMode(m);
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {mode === null && (
        <div className="flex flex-wrap gap-2">
          {peutDecider && (
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('decider_visa', { p_id: v.id, p_decision: 'vise', p_texte: null }, 'Visa accordé.')}
              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Accorder le visa
            </button>
          )}
          {peutDecider && (
            <button type="button" onClick={() => ouvrir('reserves')} className="rounded-lg border border-green-300 px-3 py-2 text-sm font-semibold text-green-700">
              Visa avec réserves
            </button>
          )}
          {peutDecider && (
            <button type="button" onClick={() => ouvrir('completer')} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
              Demander un complément
            </button>
          )}
          {peutDecider && (
            <button type="button" onClick={() => ouvrir('refuser')} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
              Refuser
            </button>
          )}
          {peutSoumettre && v.statut === 'brouillon' && (
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('soumettre_visa', { p_id: v.id, p_note: null }, 'Demande soumise à la Direction générale.')}
              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Soumettre la demande
            </button>
          )}
          {peutSoumettre && v.statut === 'a_completer' && (
            <button type="button" onClick={() => ouvrir('soumettre')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
              Renvoyer avec le complément
            </button>
          )}
          {peutRetirer && (
            <button type="button" onClick={() => ouvrir('retirer')} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
              Retirer la demande
            </button>
          )}
        </div>
      )}

      {mode === 'soumettre' && (
        <div className="space-y-2">
          <textarea aria-label="Note" placeholder="Qu'avez-vous complété ? (obligatoire)" rows={3} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('soumettre_visa', { p_id: v.id, p_note: texte }, 'Demande renvoyée à la Direction générale.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'retirer' && (
        <div className="space-y-2">
          <input aria-label="Motif du retrait" placeholder="Motif du retrait (obligatoire)" value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('retirer_visa', { p_id: v.id, p_motif: texte }, 'Demande retirée.')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer le retrait
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'reserves' && (
        <div className="space-y-2">
          <textarea aria-label="Réserves" placeholder="Réserves à respecter (obligatoire)" rows={3} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => decider('vise_reserves', 'Visa accordé avec réserves.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'completer' && (
        <div className="space-y-2">
          <textarea aria-label="Complément demandé" placeholder="Que faut-il compléter ? (obligatoire)" rows={3} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => decider('a_completer', 'Complément demandé au demandeur.')} className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'refuser' && (
        <div className="space-y-2">
          <textarea aria-label="Motif du refus" placeholder="Motif du refus (obligatoire)" rows={3} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => decider('refuse', 'Visa refusé.')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer le refus
            </button>
            {retour}
          </div>
        </div>
      )}
    </div>
  );
    }
