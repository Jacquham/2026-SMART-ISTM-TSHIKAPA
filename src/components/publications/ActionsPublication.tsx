import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LABEL_DATE, TRANSITIONS, aujourdhui, messagePub, type Publication, type StatutPub } from './types';

type Props = { p: Publication; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ActionsPublication({ p, onChange }: Props) {
  const [cible, setCible] = useState<StatutPub | null>(null);
  const [date, setDate] = useState(aujourdhui());
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const options = TRANSITIONS[p.statut];
  if (options.length === 0 && !message) return null;

  const lancer = async (statut: StatutPub, avecDate: boolean) => {
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('changer_statut_publication', {
      p_id: p.id,
      p_statut: statut,
      p_date: avecDate ? date : null,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messagePub(error.message));
      return;
    }
    setMessage('Statut mis à jour.');
    setCible(null);
    onChange();
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {cible === null ? (
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.statut}
              type="button"
              disabled={envoi}
              onClick={() => (o.date ? setCible(o.statut) : void lancer(o.statut, false))}
              className={`rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 ${
                o.statut === 'publiee' ? 'bg-green-700 text-white' : 'border border-navy-300 text-navy-700'
              }`}
            >
              {o.libelle}
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <label className="block text-xs text-slate-600">
            {LABEL_DATE[cible] ?? 'Date'}
            <input type="date" max={aujourdhui()} value={date} onChange={(ev) => setDate(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void lancer(cible, true)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer
            </button>
            <button type="button" onClick={() => setCible(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}
    </div>
  );
      }
