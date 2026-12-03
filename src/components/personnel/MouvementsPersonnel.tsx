import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_MOUVEMENT, type Mouvement } from './types';

type Props = { personnelId: string; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function MouvementsPersonnel({ personnelId, peutGerer, onChange }: Props) {
  const [liste, setListe] = useState<Mouvement[]>([]);
  const [type, setType] = useState('affectation');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [details, setDetails] = useState('');
  const [reference, setReference] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('mouvements_personnel')
      .select('id, type_mouvement, date_effet, details, reference_decision')
      .eq('personnel_id', personnelId)
      .order('date_effet', { ascending: false });
    setListe((data as Mouvement[] | null) ?? []);
  }, [personnelId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    const { error } = await supabase.rpc('enregistrer_mouvement', {
      p_personnel: personnelId,
      p_type: type,
      p_date: date,
      p_details: details,
      p_ref: reference,
    });
    if (error) {
      setErreur(error.message);
      return;
    }
    setDetails('');
    setReference('');
    await charger();
    onChange();
  };

  return (
    <div className="mt-4 rounded-lg bg-navy-50 p-3">
      <p className="text-sm font-semibold text-navy-800">Mouvements</p>
      <ul className="mt-2 space-y-2">
        {liste.length === 0 && <li className="text-sm text-slate-500">Aucun mouvement enregistré.</li>}
        {liste.map((m) => (
          <li key={m.id} className="rounded-lg bg-white px-3 py-2">
            <p className="text-sm font-medium text-navy-800">
              {LIBELLE_MOUVEMENT[m.type_mouvement] ?? m.type_mouvement} · {new Date(m.date_effet).toLocaleDateString('fr-FR')}
            </p>
            {m.details && <p className="text-xs text-slate-600">{m.details}</p>}
            {m.reference_decision && <p className="text-xs text-slate-500">Réf. : {m.reference_decision}</p>}
          </li>
        ))}
      </ul>
      {peutGerer && (
        <form onSubmit={enregistrer} className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Type de mouvement" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
              <option value="affectation">Affectation</option>
              <option value="mutation">Mutation</option>
              <option value="promotion">Promotion</option>
              <option value="suspension">Suspension</option>
              <option value="reprise">Reprise</option>
              <option value="depart">Départ</option>
            </select>
            <input aria-label="Date d'effet" type="date" required value={date} onChange={(ev) => setDate(ev.target.value)} className={champ} />
          </div>
          <input aria-label="Détails" placeholder="Détails (facultatif)" value={details} onChange={(ev) => setDetails(ev.target.value)} className={champ} />
          <input aria-label="Référence de la décision" placeholder="Référence de la décision (facultatif)" value={reference} onChange={(ev) => setReference(ev.target.value)} className={champ} />
          {erreur && <p className="text-xs text-red-600">{erreur}</p>}
          <button type="submit" className="btn-primary w-full">
            Enregistrer le mouvement
          </button>
        </form>
      )}
    </div>
  );
            }
