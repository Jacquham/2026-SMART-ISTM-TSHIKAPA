import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_CATEGORIE, LIBELLE_PRIORITE, messageIncident } from './types';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireIncident({ onChange }: Props) {
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [categorie, setCategorie] = useState('application');
  const [priorite, setPriorite] = useState('normale');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const signaler = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { data, error } = await supabase.rpc('signaler_incident', {
      p_titre: titre,
      p_description: description,
      p_categorie: categorie,
      p_priorite: priorite,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageIncident(error.message));
      return;
    }
    setMessage(`Signalement enregistré : ${String(data)}. Vous pouvez suivre son traitement dans « Mes signalements ».`);
    setTitre('');
    setDescription('');
    setCategorie('application');
    setPriorite('normale');
    onChange();
  };

  return (
    <form onSubmit={signaler} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Signaler un incident</h3>
      <p className="text-xs text-slate-500">
        Ne saisissez jamais de mot de passe ni de donnée personnelle sensible dans un signalement.
      </p>
      <input aria-label="Titre" placeholder="Titre du problème" required value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Catégorie" value={categorie} onChange={(ev) => setCategorie(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_CATEGORIE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select aria-label="Priorité" value={priorite} onChange={(ev) => setPriorite(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_PRIORITE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <textarea
        aria-label="Description"
        placeholder="Décrivez le problème : que faisiez-vous, que s'est-il passé, quel message est apparu ?"
        required
        rows={5}
        value={description}
        onChange={(ev) => setDescription(ev.target.value)}
        className={champ}
      />
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Envoi…' : 'Envoyer le signalement'}
      </button>
    </form>
  );
          }
