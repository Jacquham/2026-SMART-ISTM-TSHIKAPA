import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { aujourdhui, dateFr, messageStage, type Affectation } from './types';

type Props = { a: Affectation; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ActionsAffectation({ a, peutGerer, onChange }: Props) {
  const [mode, setMode] = useState<'cloture' | 'annulation' | null>(null);
  const [note, setNote] = useState('');
  const [appreciation, setAppreciation] = useState('');
  const [rapport, setRapport] = useState(false);
  const [valide, setValide] = useState('');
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
      setErreur(messageStage(error.message));
      return;
    }
    setMessage(succes);
    setMode(null);
    onChange();
  };

  const cloturer = () => {
    const n = Number(note.replace(',', '.'));
    if (note.trim() === '' || !Number.isFinite(n) || n < 0 || n > 20) {
      setErreur('La note doit être comprise entre 0 et 20.');
      return;
    }
    if (valide === '') {
      setErreur('Indiquez si le stage est validé.');
      return;
    }
    void executer(
      'cloturer_stage',
      { p_id: a.id, p_note: n, p_appreciation: appreciation, p_rapport: rapport, p_valide: valide === 'oui' },
      'Stage clôturé.',
    );
  };

  const actionnable = peutGerer && (a.statut === 'planifie' || a.statut === 'en_cours');
  if (!actionnable && !message) return null;

  const futur = a.date_debut > aujourdhui();

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {actionnable && a.statut === 'planifie' && mode === null && (
        <div className="space-y-2">
          {futur ? (
            <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-600">
              Le stage pourra démarrer à partir du {dateFr(a.date_debut)}.
            </p>
          ) : (
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('demarrer_stage', { p_id: a.id }, 'Stage démarré.')}
              className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Démarrer le stage
            </button>
          )}
        </div>
      )}

      {actionnable && a.statut === 'en_cours' && mode === null && (
        <button type="button" onClick={() => setMode('cloture')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
          Clôturer et évaluer
        </button>
      )}

      {actionnable && mode === 'cloture' && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-navy-800">Évaluation du stage</p>
          <input aria-label="Note sur 20" inputMode="decimal" placeholder="Note sur 20" value={note} onChange={(ev) => setNote(ev.target.value)} className={champ} />
          <textarea aria-label="Appréciation" placeholder="Appréciation de l'encadreur (facultatif)" rows={3} value={appreciation} onChange={(ev) => setAppreciation(ev.target.value)} className={champ} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={rapport} onChange={(ev) => setRapport(ev.target.checked)} />
            Rapport de stage remis
          </label>
          <select aria-label="Stage validé" value={valide} onChange={(ev) => setValide(ev.target.value)} className={champ}>
            <option value="">Stage validé ?</option>
            <option value="oui">Oui, validé</option>
            <option value="non">Non, non validé</option>
          </select>
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={cloturer} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer la clôture
            </button>
            <button type="button" onClick={() => setMode(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}

      {actionnable && mode === null && (
        <button
          type="button"
          onClick={() => {
            setMode('annulation');
            setMotif('');
          }}
          className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
        >
          Annuler le stage
        </button>
      )}

      {actionnable && mode === 'annulation' && (
        <div className="space-y-2">
          <input aria-label="Motif de l'annulation" placeholder="Motif de l'annulation (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={envoi}
              onClick={() => void executer('annuler_stage', { p_id: a.id, p_motif: motif }, 'Stage annulé.')}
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
