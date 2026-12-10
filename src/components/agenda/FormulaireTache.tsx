import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_PRIORITE, aujourdhui, messageAgenda, normaliser, type Assignable } from './types';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireTache({ onChange }: Props) {
  const [assignables, setAssignables] = useState<Assignable[]>([]);
  const [recherche, setRecherche] = useState('');
  const [assigne, setAssigne] = useState('');
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [priorite, setPriorite] = useState('normale');
  const [echeance, setEcheance] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase.rpc('lister_assignables').then(({ data, error }) => {
      if (!error) setAssignables((data as Assignable[] | null) ?? []);
    });
  }, []);

  const terme = normaliser(recherche.trim());
  const visibles = assignables.filter((a) => a.id === assigne || terme === '' || normaliser(a.nom).includes(terme));

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (assigne === '') {
      setErreur('Choisissez le destinataire de la tâche.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('creer_tache', {
      p_titre: titre,
      p_description: description,
      p_priorite: priorite,
      p_echeance: echeance || null,
      p_assigne: assigne,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageAgenda(error.message));
      return;
    }
    setMessage(`Tâche confiée : ${String(data)}`);
    setTitre('');
    setDescription('');
    setPriorite('normale');
    setEcheance('');
    setAssigne('');
    setRecherche('');
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Confier une tâche</h3>
      <input aria-label="Titre" placeholder="Titre de la tâche" required value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
      <textarea aria-label="Description" placeholder="Description (facultatif)" rows={3} value={description} onChange={(ev) => setDescription(ev.target.value)} className={champ} />
      <input aria-label="Chercher un destinataire" placeholder="Chercher un destinataire par son nom" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} className={champ} />
      <select aria-label="Destinataire" required value={assigne} onChange={(ev) => setAssigne(ev.target.value)} className={champ}>
        <option value="">Destinataire…</option>
        {visibles.map((a) => (
          <option key={a.id} value={a.id}>
            {a.nom}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Priorité" value={priorite} onChange={(ev) => setPriorite(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_PRIORITE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <label className="text-xs text-slate-600">
          Échéance (facultatif)
          <input type="date" min={aujourdhui()} value={echeance} onChange={(ev) => setEcheance(ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Confier la tâche'}
      </button>
    </form>
  );
        }
