import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { COLONNES_MESURE, aujourdhui, dateFr, fmtNombre, type Indicateur, type Mesure } from './types';

type Props = { i: Indicateur; peutAjouter: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function MesuresIndicateur({ i, peutAjouter, onChange }: Props) {
  const { session } = useAuth();
  const [mesures, setMesures] = useState<Mesure[]>([]);
  const [periode, setPeriode] = useState('');
  const [valeur, setValeur] = useState('');
  const [date, setDate] = useState(aujourdhui());
  const [commentaire, setCommentaire] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('qualite_mesures')
      .select(COLONNES_MESURE)
      .eq('indicateur_id', i.id)
      .order('date_mesure', { ascending: false })
      .order('cree_le', { ascending: false })
      .limit(12);
    setMesures((data ?? []) as Mesure[]);
  }, [i.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const ajouter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const v = Number(valeur.replace(',', '.'));
    if (valeur.trim() === '' || !Number.isFinite(v)) {
      setErreur('La valeur doit être un nombre.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('qualite_mesures').insert({
      indicateur_id: i.id,
      libelle_periode: periode.trim(),
      valeur: v,
      date_mesure: date,
      commentaire: commentaire.trim() || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : réservé à la cellule qualité, avec une date qui n\u2019est pas dans le futur.');
      return;
    }
    setMessage('Mesure enregistrée.');
    setPeriode('');
    setValeur('');
    setCommentaire('');
    void charger();
    onChange();
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {peutAjouter && (
        <form onSubmit={ajouter} className="space-y-2">
          <p className="text-sm font-semibold text-navy-800">Ajouter une mesure</p>
          <input aria-label="Période" placeholder="Période (ex. Semestre 1 2026-2027)" required value={periode} onChange={(ev) => setPeriode(ev.target.value)} className={champ} />
          <div className="grid grid-cols-2 gap-3">
            <input aria-label="Valeur" inputMode="decimal" placeholder={`Valeur (${i.unite})`} required value={valeur} onChange={(ev) => setValeur(ev.target.value)} className={champ} />
            <input aria-label="Date de la mesure" type="date" required max={aujourdhui()} value={date} onChange={(ev) => setDate(ev.target.value)} className={champ} />
          </div>
          <input aria-label="Commentaire" placeholder="Commentaire (facultatif)" value={commentaire} onChange={(ev) => setCommentaire(ev.target.value)} className={champ} />
          {erreur && <p className="text-sm text-red-700">{erreur}</p>}
          {message && <p className="text-sm text-green-700">{message}</p>}
          <button type="submit" disabled={envoi} className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {envoi ? 'Enregistrement…' : 'Enregistrer la mesure'}
          </button>
        </form>
      )}

      <p className="text-sm font-semibold text-navy-800">Historique</p>
      {mesures.length === 0 ? (
        <p className="text-xs text-slate-500">Aucune mesure enregistrée.</p>
      ) : (
        mesures.map((m) => (
          <div key={m.id} className="rounded-lg bg-slate-50 p-2">
            <p className="text-sm font-semibold text-navy-800">
              {fmtNombre(m.valeur)} {i.unite} · {m.libelle_periode}
            </p>
            <p className="text-xs text-slate-500">
              {dateFr(m.date_mesure)}
              {m.commentaire ? ` · ${m.commentaire}` : ''}
            </p>
          </div>
        ))
      )}
    </div>
  );
            }
