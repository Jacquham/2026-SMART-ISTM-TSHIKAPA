import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import FormulaireEvenement from './FormulaireEvenement';
import {
  COULEUR_TYPE_EVT,
  LIBELLE_PORTEE,
  LIBELLE_TYPE_EVT,
  heureCourte,
  messageAgenda,
  periodeEvenement,
  type Evenement,
} from './types';

type Props = { e: Evenement; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function CarteEvenement({ e, peutGerer, onChange }: Props) {
  const [edition, setEdition] = useState(false);
  const [annulation, setAnnulation] = useState(false);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const annuler = async () => {
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('annuler_evenement', { p_id: e.id, p_motif: motif });
    setEnvoi(false);
    if (error) {
      setErreur(messageAgenda(error.message));
      return;
    }
    setAnnulation(false);
    setMotif('');
    onChange();
  };

  if (edition) {
    return <FormulaireEvenement existant={e} onChange={onChange} onTermine={() => setEdition(false)} />;
  }

  const annule = e.statut === 'annule';

  return (
    <div className={`card space-y-2 p-4 ${annule ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={`font-semibold text-navy-800 ${annule ? 'line-through' : ''}`}>{e.titre}</p>
          <p className="text-xs text-slate-600">
            {periodeEvenement(e)}
            {e.heure_debut ? ` à ${heureCourte(e.heure_debut)}` : ''}
            {e.lieu ? ` · ${e.lieu}` : ''}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_TYPE_EVT[e.type_evt] ?? 'bg-slate-100 text-slate-600'}`}>
          {LIBELLE_TYPE_EVT[e.type_evt] ?? e.type_evt}
        </span>
      </div>
      {e.portee === 'direction' && <p className="text-xs font-semibold text-gold-600">{LIBELLE_PORTEE[e.portee]}</p>}
      {e.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{e.description}</p>}
      {annule && <p className="text-xs font-semibold text-red-700">Annulé : {e.motif_annulation}</p>}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}

      {peutGerer && !annule && !annulation && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEdition(true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
            Modifier
          </button>
          <button type="button" onClick={() => setAnnulation(true)} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
            Annuler l'événement
          </button>
        </div>
      )}

      {peutGerer && !annule && annulation && (
        <div className="space-y-2">
          <input aria-label="Motif de l'annulation" placeholder="Motif de l'annulation (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void annuler()} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer l'annulation
            </button>
            <button type="button" onClick={() => setAnnulation(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}
    </div>
  );
  }
