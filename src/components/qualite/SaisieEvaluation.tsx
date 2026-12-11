import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_EVALUATEUR, messageQualite, type Campagne } from './types';

type Props = { c: Campagne; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function SaisieEvaluation({ c, onChange }: Props) {
  const [objet, setObjet] = useState('');
  const [evaluateur, setEvaluateur] = useState('etudiant');
  const [notes, setNotes] = useState<number[]>(() => c.criteres.map(() => 0));
  const [commentaire, setCommentaire] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const noter = (i: number, n: number) => setNotes(notes.map((x, k) => (k === i ? n : x)));

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (notes.some((n) => n === 0)) {
      setErreur('Notez chaque critère de 1 à 5.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.rpc('saisir_evaluation', {
      p_campagne: c.id,
      p_objet: objet,
      p_evaluateur: evaluateur,
      p_notes: notes,
      p_commentaire: commentaire,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageQualite(error.message));
      return;
    }
    setMessage('Fiche enregistrée. Vous pouvez saisir la suivante.');
    setNotes(c.criteres.map(() => 0));
    setCommentaire('');
    onChange();
  };

  return (
    <form onSubmit={enregistrer} className="space-y-3 rounded-lg border border-slate-200 p-3">
      <p className="text-sm font-semibold text-navy-800">Saisir une fiche d'évaluation</p>
      <input
        aria-label="Objet évalué"
        placeholder={c.cible === 'enseignement' ? 'Enseignement ou enseignant évalué' : 'Service évalué'}
        required
        value={objet}
        onChange={(ev) => setObjet(ev.target.value)}
        className={champ}
      />
      <select aria-label="Évaluateur" value={evaluateur} onChange={(ev) => setEvaluateur(ev.target.value)} className={champ}>
        {Object.entries(LIBELLE_EVALUATEUR).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>

      {c.criteres.map((critere, i) => (
        <div key={`${i}-${critere}`} className="space-y-1">
          <p className="text-sm text-slate-800">{critere}</p>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${critere} : ${n} sur 5`}
                onClick={() => noter(i, n)}
                className={`h-10 flex-1 rounded-lg text-sm font-semibold ${
                  notes[i] === n ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-500">1 = très insuffisant, 5 = excellent.</p>

      <textarea aria-label="Commentaire" placeholder="Commentaire (facultatif)" rows={3} value={commentaire} onChange={(ev) => setCommentaire(ev.target.value)} className={champ} />
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Enregistrer la fiche'}
      </button>
    </form>
  );
    }
