import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_TYPE_REUNION, aujourdhui } from './types';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  titre: '',
  type_reunion: 'administrative',
  date_reunion: aujourdhui(),
  heure: '',
  lieu: '',
  ordre_du_jour: '',
};

export default function FormulaireReunion({ onChange }: Props) {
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
    setEnvoi(true);
    const { data, error } = await supabase
      .from('reunions')
      .insert({
        titre: v.titre.trim(),
        type_reunion: v.type_reunion,
        date_reunion: v.date_reunion,
        heure: v.heure || null,
        lieu: v.lieu.trim() || null,
        ordre_du_jour: v.ordre_du_jour.trim() || null,
        statut: 'planifiee',
        cree_par: session?.user.id,
      })
      .select('reference')
      .single();
    setEnvoi(false);
    if (error || !data) {
      setErreur('Enregistrement refusé : réservé au secrétariat général administratif.');
      return;
    }
    setMessage(`Réunion planifiée : ${String(data.reference)}`);
    setV({ ...VIDE, date_reunion: aujourdhui() });
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Planifier une réunion</h2>
      <input aria-label="Titre" placeholder="Titre de la réunion" required value={v.titre} onChange={(ev) => maj('titre', ev.target.value)} className={champ} />
      <select aria-label="Type de réunion" value={v.type_reunion} onChange={(ev) => maj('type_reunion', ev.target.value)} className={champ}>
        {Object.entries(LIBELLE_TYPE_REUNION).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">
          Date
          <input type="date" required value={v.date_reunion} onChange={(ev) => maj('date_reunion', ev.target.value)} className={`${champ} mt-1`} />
        </label>
        <label className="text-xs text-slate-600">
          Heure (facultatif)
          <input type="time" value={v.heure} onChange={(ev) => maj('heure', ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>
      <input aria-label="Lieu" placeholder="Lieu (ex. Salle de réunion)" value={v.lieu} onChange={(ev) => maj('lieu', ev.target.value)} className={champ} />
      <textarea aria-label="Ordre du jour" placeholder="Ordre du jour (facultatif)" rows={4} value={v.ordre_du_jour} onChange={(ev) => maj('ordre_du_jour', ev.target.value)} className={champ} />
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Planifier la réunion'}
      </button>
    </form>
  );
    }
