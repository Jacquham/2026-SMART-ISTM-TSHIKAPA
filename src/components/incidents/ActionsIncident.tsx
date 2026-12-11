import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { estActif, messageIncident, type Gestionnaire, type Incident } from './types';

type Props = { i: Incident; moi: string; gestionnaire: boolean; onChange: () => void };

type Mode = 'resoudre' | 'reassigner' | 'rouvrir' | 'annuler' | null;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ActionsIncident({ i, moi, gestionnaire, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [texte, setTexte] = useState('');
  const [gestionnaires, setGestionnaires] = useState<Gestionnaire[]>([]);
  const [cible, setCible] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const estAuteur = i.signale_par === moi;
  const actif = estActif(i);
  const peutTraiter = gestionnaire && actif;
  const peutConfirmer = estAuteur && i.statut === 'resolu';
  const peutAnnuler = estAuteur && i.statut === 'ouvert';

  const executer = async (nom: string, params: Record<string, unknown>, succes: string) => {
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.rpc(nom, params);
    setEnvoi(false);
    if (error) {
      setErreur(messageIncident(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    setTexte('');
    setCible('');
    onChange();
  };

  const ouvrirReassignation = async () => {
    setErreur(null);
    setMode('reassigner');
    const { data, error } = await supabase.rpc('lister_gestionnaires_incidents');
    if (error) {
      setErreur('Impossible de charger la liste des gestionnaires.');
      return;
    }
    setGestionnaires(((data as Gestionnaire[] | null) ?? []).filter((g) => g.id !== i.assigne_a));
  };

  if (!peutTraiter && !peutConfirmer && !peutAnnuler && !message) return null;

  const retour = (
    <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
      Retour
    </button>
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {mode === null && (
        <div className="flex flex-wrap gap-2">
          {peutTraiter && i.assigne_a !== moi && (
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('assigner_incident', { p_id: i.id, p_assigne: null }, 'Incident pris en charge.')}
              className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Prendre en charge
            </button>
          )}
          {peutTraiter && (
            <button type="button" onClick={() => setMode('resoudre')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
              Marquer comme résolu
            </button>
          )}
          {peutTraiter && (
            <button type="button" onClick={() => void ouvrirReassignation()} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
              Réassigner
            </button>
          )}
          {peutConfirmer && (
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('confirmer_incident', { p_id: i.id }, 'Résolution confirmée : incident clos.')}
              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer la résolution
            </button>
          )}
          {peutConfirmer && (
            <button
              type="button"
              onClick={() => {
                setMode('rouvrir');
                setTexte('');
              }}
              className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
            >
              Le problème persiste : rouvrir
            </button>
          )}
          {peutAnnuler && (
            <button
              type="button"
              onClick={() => {
                setMode('annuler');
                setTexte('');
              }}
              className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
            >
              Annuler mon signalement
            </button>
          )}
        </div>
      )}

      {mode === 'resoudre' && (
        <div className="space-y-2">
          <textarea aria-label="Résolution" placeholder="Comment l'incident a-t-il été résolu ? (obligatoire)" rows={4} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('resoudre_incident', { p_id: i.id, p_resolution: texte }, "Incident résolu : en attente de la confirmation de l'auteur.")}
              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'reassigner' && (
        <div className="space-y-2">
          <select aria-label="Nouveau gestionnaire" value={cible} onChange={(ev) => setCible(ev.target.value)} className={champ}>
            <option value="">Nouveau gestionnaire…</option>
            {gestionnaires.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nom}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi || cible === ''}
              onClick={() => void executer('assigner_incident', { p_id: i.id, p_assigne: cible }, 'Incident réassigné.')}
              className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'rouvrir' && (
        <div className="space-y-2">
          <input aria-label="Motif" placeholder="Pourquoi le problème persiste-t-il ? (obligatoire)" value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('rouvrir_incident', { p_id: i.id, p_motif: texte }, 'Incident rouvert.')}
              className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer
            </button>
            {retour}
          </div>
        </div>
      )}

      {mode === 'annuler' && (
        <div className="space-y-2">
          <input aria-label="Motif" placeholder="Motif de l'annulation (obligatoire)" value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('annuler_incident', { p_id: i.id, p_motif: texte }, 'Signalement annulé.')}
              className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer l'annulation
            </button>
            {retour}
          </div>
        </div>
      )}
    </div>
  );
}
