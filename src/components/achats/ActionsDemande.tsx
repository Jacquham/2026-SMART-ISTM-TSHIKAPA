import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { aujourdhui, type Demande } from './types';

type Props = {
  d: Demande;
  peutGerer: boolean;
  peutDecider: boolean;
  onChange: () => void;
};

type FournisseurCourt = { id: string; nom: string };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const messageRpc = (m: string): string => {
  if (m.includes('déjà été traitée')) return 'Cette demande a déjà été traitée.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  if (m.includes('Fournisseur')) return 'Fournisseur introuvable ou inactif.';
  if (m.includes('futur')) return 'La date ne peut pas être dans le futur.';
  if (m.includes('précéder')) return 'La réception ne peut pas précéder la commande.';
  if (m.includes('retiré')) return 'Un article de cette demande est retiré du stock : remettez-le dans le stock avant la réception.';
  if (m.includes('Seule une demande')) return "Cette action n'est plus possible pour l'état actuel de la demande.";
  if (m.includes('ne peut plus')) return 'Cette demande ne peut plus être annulée.';
  return 'Opération refusée : vérifiez vos droits.';
};

export default function ActionsDemande({ d, peutGerer, peutDecider, onChange }: Props) {
  const [fournisseurs, setFournisseurs] = useState<FournisseurCourt[]>([]);
  const [fournisseurId, setFournisseurId] = useState('');
  const [dateCmd, setDateCmd] = useState(aujourdhui());
  const [dateRec, setDateRec] = useState(aujourdhui());
  const [mode, setMode] = useState<'refus' | 'annulation' | null>(null);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!peutGerer || d.statut !== 'validee') return;
    supabase
      .from('fournisseurs')
      .select('id, nom')
      .eq('statut', 'actif')
      .order('nom')
      .then(({ data }) => setFournisseurs((data ?? []) as FournisseurCourt[]));
  }, [peutGerer, d.statut]);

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

  const peutAnnuler = peutGerer && (d.statut === 'soumise' || d.statut === 'validee' || d.statut === 'commandee');
  const peutValider = peutDecider && d.statut === 'soumise';
  const peutCommander = peutGerer && d.statut === 'validee';
  const peutReceptionner = peutGerer && d.statut === 'commandee';

  if (!peutAnnuler && !peutValider && !peutCommander && !peutReceptionner && !message) return null;

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {peutValider && mode !== 'refus' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={envoi}
            onClick={() => void executer('decider_demande', { p_id: d.id, p_decision: 'validee', p_motif: null }, 'Demande validée.')}
            className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Valider la demande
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

      {peutValider && mode === 'refus' && (
        <div className="space-y-2">
          <input aria-label="Motif du refus" placeholder="Motif du refus (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('decider_demande', { p_id: d.id, p_decision: 'refusee', p_motif: motif }, 'Demande refusée.')}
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

      {peutCommander && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-navy-800">Passer la commande</p>
          <select aria-label="Fournisseur" value={fournisseurId} onChange={(ev) => setFournisseurId(ev.target.value)} className={champ}>
            <option value="">Choisir un fournisseur…</option>
            {fournisseurs.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nom}
              </option>
            ))}
          </select>
          <label className="block text-xs text-slate-600">
            Date de la commande
            <input type="date" max={aujourdhui()} value={dateCmd} onChange={(ev) => setDateCmd(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <button
            type="button"
            disabled={envoi}
            onClick={() => {
              if (fournisseurId === '') {
                setErreur('Choisissez un fournisseur.');
                return;
              }
              void executer('commander_demande', { p_id: d.id, p_fournisseur: fournisseurId, p_date: dateCmd }, 'Commande enregistrée.');
            }}
            className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50"
          >
            Enregistrer la commande
          </button>
        </div>
      )}

      {peutReceptionner && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-navy-800">Enregistrer la réception</p>
          <p className="text-xs text-slate-500">Les lignes liées à un article du stock entrent automatiquement en stock.</p>
          <label className="block text-xs text-slate-600">
            Date de réception
            <input type="date" max={aujourdhui()} value={dateRec} onChange={(ev) => setDateRec(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <button
            type="button"
            disabled={envoi}
            onClick={() => void executer('receptionner_demande', { p_id: d.id, p_date: dateRec }, 'Réception enregistrée : le stock a été alimenté.')}
            className="w-full rounded-lg bg-green-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50"
          >
            Confirmer la réception
          </button>
        </div>
      )}

      {peutAnnuler && mode !== 'annulation' && (
        <button
          type="button"
          onClick={() => {
            setMode('annulation');
            setMotif('');
          }}
          className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
        >
          Annuler la demande
        </button>
      )}

      {peutAnnuler && mode === 'annulation' && (
        <div className="space-y-2">
          <input aria-label="Motif de l'annulation" placeholder="Motif de l'annulation (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('annuler_demande', { p_id: d.id, p_motif: motif }, 'Demande annulée.')}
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
  );
    }
