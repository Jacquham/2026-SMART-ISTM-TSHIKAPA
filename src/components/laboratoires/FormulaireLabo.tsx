import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  code: '',
  nom: '',
  localisation: '',
  responsable: '',
  capacite: '',
  observations: '',
};

export default function FormulaireLabo({ onChange }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState(VIDE);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const capacite = v.capacite.trim() === '' ? null : Number(v.capacite);
    if (capacite !== null && (!Number.isInteger(capacite) || capacite < 1)) {
      setErreur('La capacité doit être un nombre entier supérieur à zéro.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('labos').insert({
      code: v.code.trim().toUpperCase(),
      nom: v.nom.trim(),
      localisation: v.localisation.trim() || null,
      responsable: v.responsable.trim() || null,
      capacite,
      observations: v.observations.trim() || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur(
        error.code === '23505'
          ? 'Ce code existe déjà : choisissez un autre code.'
          : 'Enregistrement refusé : réservé au secrétariat général administratif.',
      );
      return;
    }
    setMessage(`Laboratoire créé : ${v.nom.trim()}`);
    setV(VIDE);
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Nouveau laboratoire</h2>
      <div className="grid grid-cols-2 gap-3">
        <input aria-label="Code" placeholder="Code (ex. LAB-01)" required value={v.code} onChange={(ev) => maj('code', ev.target.value)} className={champ} />
        <input aria-label="Capacité" inputMode="numeric" placeholder="Capacité (places)" value={v.capacite} onChange={(ev) => maj('capacite', ev.target.value)} className={champ} />
      </div>
      <input aria-label="Nom" placeholder="Nom du laboratoire" required value={v.nom} onChange={(ev) => maj('nom', ev.target.value)} className={champ} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Localisation" placeholder="Localisation (ex. Bâtiment A, 1er étage)" value={v.localisation} onChange={(ev) => maj('localisation', ev.target.value)} className={champ} />
        <input aria-label="Responsable" placeholder="Responsable" value={v.responsable} onChange={(ev) => maj('responsable', ev.target.value)} className={champ} />
      </div>
      <textarea aria-label="Observations" placeholder="Observations (facultatif)" rows={2} value={v.observations} onChange={(ev) => maj('observations', ev.target.value)} className={champ} />
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Créer le laboratoire'}
      </button>
    </form>
  );
    }
