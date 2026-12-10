import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { aujourdhui, dateFr, messageMemoire, type Memoire } from './types';

type Props = { m: Memoire; peutGerer: boolean; onChange: () => void };

type Mode = 'refus' | 'depot' | 'resultat' | 'abandon' | null;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const OUVERTS = ['propose', 'valide', 'depose', 'soutenance_planifiee'];

export default function ActionsMemoire({ m, peutGerer, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [motif, setMotif] = useState('');
  const [dateDepot, setDateDepot] = useState(aujourdhui());
  const [note, setNote] = useState('');
  const [decision, setDecision] = useState('');
  const [obs, setObs] = useState('');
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
      setErreur(messageMemoire(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    setMotif('');
    onChange();
  };

  const resultat = () => {
    const n = Number(note.replace(',', '.'));
    if (note.trim() === '' || !Number.isFinite(n) || n < 0 || n > 20) {
      setErreur('La note doit être comprise entre 0 et 20.');
      return;
    }
    if (decision === '') {
      setErreur('Indiquez la décision du jury.');
      return;
    }
    void executer('enregistrer_soutenance', { p_id: m.id, p_note: n, p_decision: decision, p_obs: obs }, 'Résultat enregistré.');
  };

  const ouvert = OUVERTS.includes(m.statut);
  if (!peutGerer || (!ouvert && !message)) return null;

  const soutenanceFaite = m.statut === 'soutenance_planifiee' && m.date_soutenance !== null && m.date_soutenance <= aujourdhui();

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {m.statut === 'propose' && mode === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={envoi} onClick={() => void executer('decider_sujet', { p_id: m.id, p_decision: 'valide', p_motif: null }, 'Sujet validé.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
            Valider le sujet
          </button>
          <button type="button" onClick={() => setMode('refus')} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
            Refuser le sujet
          </button>
        </div>
      )}

      {m.statut === 'propose' && mode === 'refus' && (
        <div className="space-y-2">
          <input aria-label="Motif du refus" placeholder="Motif du refus (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('decider_sujet', { p_id: m.id, p_decision: 'refuse', p_motif: motif }, 'Sujet refusé.')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer le refus
            </button>
            <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}

      {m.statut === 'valide' && mode === null && (
        <button type="button" onClick={() => setMode('depot')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
          Enregistrer le dépôt du travail
        </button>
      )}

      {m.statut === 'valide' && mode === 'depot' && (
        <div className="space-y-2">
          <label className="block text-xs text-slate-600">
            Date du dépôt
            <input type="date" max={aujourdhui()} value={dateDepot} onChange={(ev) => setDateDepot(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('deposer_memoire', { p_id: m.id, p_date: dateDepot }, 'Dépôt enregistré.')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer le dépôt
            </button>
            <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}

      {m.statut === 'soutenance_planifiee' && mode === null && (
        <div className="space-y-2">
          {soutenanceFaite ? (
            <button type="button" onClick={() => setMode('resultat')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
              Enregistrer le résultat de la soutenance
            </button>
          ) : (
            m.date_soutenance && (
              <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-600">
                Le résultat pourra être enregistré à partir du {dateFr(m.date_soutenance)}.
              </p>
            )
          )}
        </div>
      )}

      {m.statut === 'soutenance_planifiee' && mode === 'resultat' && (
        <div className="space-y-2">
          <input aria-label="Note sur 20" inputMode="decimal" placeholder="Note sur 20" value={note} onChange={(ev) => setNote(ev.target.value)} className={champ} />
          <select aria-label="Décision du jury" value={decision} onChange={(ev) => setDecision(ev.target.value)} className={champ}>
            <option value="">Décision du jury…</option>
            <option value="admis">Admis</option>
            <option value="ajourne">Ajourné</option>
          </select>
          <textarea aria-label="Observations" placeholder="Observations du jury (facultatif)" rows={3} value={obs} onChange={(ev) => setObs(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={resultat} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer le résultat
            </button>
            <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}

      {ouvert && mode === null && (
        <button
          type="button"
          onClick={() => {
            setMode('abandon');
            setMotif('');
          }}
          className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
        >
          Déclarer l'abandon du travail
        </button>
      )}

      {ouvert && mode === 'abandon' && (
        <div className="space-y-2">
          <input aria-label="Motif de l'abandon" placeholder="Motif de l'abandon (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void executer('abandonner_memoire', { p_id: m.id, p_motif: motif }, 'Travail abandonné.')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer l'abandon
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
