import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { estOuverte, messageAgenda, type Assignable, type Tache } from './types';

type Props = { t: Tache; moi: string; onChange: () => void };

type Mode = 'terminer' | 'rouvrir' | 'annuler' | 'reassigner' | null;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ActionsTache({ t, moi, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [note, setNote] = useState('');
  const [assignables, setAssignables] = useState<Assignable[]>([]);
  const [nouveau, setNouveau] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const estDestinataire = t.assigne_a === moi;
  const estAuteur = t.cree_par === moi;
  const ouverte = estOuverte(t);

  const executer = async (nom: string, params: Record<string, unknown>, succes: string) => {
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.rpc(nom, params);
    setEnvoi(false);
    if (error) {
      setErreur(messageAgenda(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    setNote('');
    setNouveau('');
    onChange();
  };

  const statut = (s: string, succes: string) =>
    void executer('changer_statut_tache', { p_id: t.id, p_statut: s, p_note: note }, succes);

  const ouvrirReassignation = async () => {
    setErreur(null);
    setMode('reassigner');
    const { data, error } = await supabase.rpc('lister_assignables');
    if (error) {
      setErreur('Impossible de charger la liste des destinataires.');
      return;
    }
    setAssignables(((data as Assignable[] | null) ?? []).filter((a) => a.id !== t.assigne_a));
  };

  const retour = (
    <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
      Retour
    </button>
  );

  const peutTerminer = (estDestinataire || estAuteur) && ouverte;
  const peutRouvrir = estAuteur && t.statut === 'terminee';
  if (!peutTerminer && !peutRouvrir && !message) return null;

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {mode === null && (
        <div className="flex flex-wrap gap-2">
          {estDestinataire && t.statut === 'a_faire' && (
            <button type="button" disabled={envoi} onClick={() => statut('en_cours', 'Tâche démarrée.')} className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Démarrer
            </button>
          )}
          {peutTerminer && (
            <button type="button" onClick={() => setMode('terminer')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
              Marquer comme terminée
            </button>
          )}
          {peutRouvrir && (
            <button type="button" onClick={() => setMode('rouvrir')} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
              Rouvrir
            </button>
          )}
          {estAuteur && ouverte && (
            <button type="button" onClick={() => void ouvrirReassignation()} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
              Réassigner
            </button>
          )}
          {estAuteur && ouverte && (
            <button type="button" onClick={() => setMode('annuler')} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
              Annuler la tâche
            </button>
          )}
        </div>
      )}

      {mode === 'terminer' && (
        <div className="space-y-2">
          <textarea aria-label="Note de clôture" placeholder="Résultat ou remarque (facultatif)" rows={3} value={note} onChange={(ev) => setNote(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => statut('terminee', 'Tâche terminée.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'rouvrir' && (
        <div className="space-y-2">
          <input aria-label="Motif" placeholder="Motif de la réouverture (obligatoire)" value={note} onChange={(ev) => setNote(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => statut('en_cours', 'Tâche rouverte.')} className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'annuler' && (
        <div className="space-y-2">
          <input aria-label="Motif" placeholder="Motif de l'annulation (obligatoire)" value={note} onChange={(ev) => setNote(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => statut('annulee', 'Tâche annulée.')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer l'annulation
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'reassigner' && (
        <div className="space-y-2">
          <select aria-label="Nouveau destinataire" value={nouveau} onChange={(ev) => setNouveau(ev.target.value)} className={champ}>
            <option value="">Nouveau destinataire…</option>
            {assignables.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi || nouveau === ''}
              onClick={() => void executer('reassigner_tache', { p_id: t.id, p_assigne: nouveau }, 'Tâche réassignée.')}
              className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}
    </div>
  );
}
