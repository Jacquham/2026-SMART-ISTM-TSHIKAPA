import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { aujourdhui, dateFr, messageConv, type Convention } from './types';

type Props = { c: Convention; estDG: boolean; onChange: () => void };

type Mode = 'signature' | 'refus' | 'prolongation' | 'resiliation' | null;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ActionsConvention({ c, estDG, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [dateAction, setDateAction] = useState(aujourdhui());
  const [nouvelleFin, setNouvelleFin] = useState('');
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
      setErreur(messageConv(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    setMotif('');
    setNouvelleFin('');
    onChange();
  };

  const actionnable = estDG && (c.statut === 'propose' || c.statut === 'signee');
  if (!actionnable && !message) return null;

  const retour = (
    <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
      Retour
    </button>
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {actionnable && c.statut === 'propose' && mode === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode('signature')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
            Enregistrer la signature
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

      {actionnable && mode === 'signature' && (
        <div className="space-y-2">
          <label className="block text-xs text-slate-600">
            Date de signature
            <input type="date" max={aujourdhui()} value={dateAction} onChange={(ev) => setDateAction(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('decider_convention', { p_id: c.id, p_decision: 'signee', p_date: dateAction, p_motif: null }, 'Signature enregistrée : la convention est active.')}
              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer la signature
            </button>
            {retour}
          </div>
        </div>
      )}

      {actionnable && mode === 'refus' && (
        <div className="space-y-2">
          <input aria-label="Motif du refus" placeholder="Motif du refus (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('decider_convention', { p_id: c.id, p_decision: 'refusee', p_date: null, p_motif: motif }, 'Convention refusée.')}
              className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer le refus
            </button>
            {retour}
          </div>
        </div>
      )}

      {actionnable && c.statut === 'signee' && mode === null && (
        <div className="flex flex-wrap gap-2">
          {c.date_fin && (
            <button type="button" onClick={() => setMode('prolongation')} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
              Prolonger
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMode('resiliation');
              setMotif('');
            }}
            className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
          >
            Résilier
          </button>
        </div>
      )}

      {actionnable && mode === 'prolongation' && c.date_fin && (
        <div className="space-y-2">
          <p className="text-xs text-slate-600">Fin actuelle : {dateFr(c.date_fin)}</p>
          <label className="block text-xs text-slate-600">
            Nouvelle date de fin
            <input type="date" min={c.date_fin} value={nouvelleFin} onChange={(ev) => setNouvelleFin(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('prolonger_convention', { p_id: c.id, p_fin: nouvelleFin || null }, 'Convention prolongée.')}
              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer la prolongation
            </button>
            {retour}
          </div>
        </div>
      )}

      {actionnable && mode === 'resiliation' && (
        <div className="space-y-2">
          <input aria-label="Motif de la résiliation" placeholder="Motif de la résiliation (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <label className="block text-xs text-slate-600">
            Date de résiliation
            <input type="date" max={aujourdhui()} value={dateAction} onChange={(ev) => setDateAction(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('resilier_convention', { p_id: c.id, p_motif: motif, p_date: dateAction }, 'Convention résiliée.')}
              className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Confirmer la résiliation
            </button>
            {retour}
          </div>
        </div>
      )}
    </div>
  );
      }
