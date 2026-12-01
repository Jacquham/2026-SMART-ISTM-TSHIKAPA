import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_RESULTAT, type LigneNoteCours } from './types';

type Props = {
  ligne: LigneNoteCours;
  coursId: string;
  peutSaisir: boolean;
  estJury: boolean;
  onChange: () => void;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const classes = { valide: 'badge-ok', non_valide: 'badge-alerte', non_saisie: 'badge-attente' };

export default function LigneNote({ ligne, coursId, peutSaisir, estJury, onChange }: Props) {
  const [valeur, setValeur] = useState(ligne.note !== null ? String(ligne.note) : '');
  const [correction, setCorrection] = useState(false);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const enregistrer = async () => {
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('saisir_note', {
      p_cours: coursId,
      p_etudiant: ligne.etudiant_id,
      p_note: Number(valeur),
    });
    setEnvoi(false);
    if (error) {
      setErreur(error.message);
      return;
    }
    onChange();
  };

  const corriger = async () => {
    if (!ligne.note_id) return;
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('corriger_note', {
      p_id: ligne.note_id,
      p_note: Number(valeur),
      p_motif: motif,
    });
    setEnvoi(false);
    if (error) {
      setErreur(error.message);
      return;
    }
    setCorrection(false);
    setMotif('');
    onChange();
  };

  const validee = ligne.statut === 'validee';

  return (
    <li className="card p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-navy-800">
            {ligne.prenom} {ligne.nom}
          </p>
          <p className="font-mono text-xs text-navy-700">{ligne.matricule}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className={classes[ligne.resultat]}>{LIBELLE_RESULTAT[ligne.resultat]}</span>
          {ligne.statut !== 'non_saisie' && (
            <span className="text-xs text-slate-500">{validee ? 'Note validée' : 'Provisoire'}</span>
          )}
        </div>
      </div>

      {validee && <p className="mt-2 text-sm text-slate-700">Note : <b>{ligne.note} / 20</b></p>}

      {peutSaisir && !validee && (
        <div className="mt-2 flex gap-2">
          <input
            aria-label="Note sur 20"
            type="number"
            min="0"
            max="20"
            step="0.01"
            placeholder="Note / 20"
            value={valeur}
            onChange={(ev) => setValeur(ev.target.value)}
            className={champ}
          />
          <button type="button" onClick={enregistrer} disabled={envoi || valeur === ''} className="btn-primary shrink-0">
            Enregistrer
          </button>
        </div>
      )}

      {estJury && validee && !correction && (
        <button type="button" onClick={() => setCorrection(true)} className="btn-secondary mt-2">
          Corriger la note
        </button>
      )}

      {estJury && validee && correction && (
        <div className="mt-2 space-y-2">
          <input aria-label="Nouvelle note" type="number" min="0" max="20" step="0.01" placeholder="Nouvelle note / 20" value={valeur} onChange={(ev) => setValeur(ev.target.value)} className={champ} />
          <input aria-label="Motif de la correction" placeholder="Motif (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setCorrection(false)} className="btn-secondary flex-1">
              Annuler
            </button>
            <button type="button" onClick={corriger} disabled={envoi} className="btn-primary flex-1">
              Confirmer
            </button>
          </div>
        </div>
      )}

      {erreur && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}
    </li>
  );
  }
