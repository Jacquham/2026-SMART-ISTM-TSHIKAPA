import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import {
  COLONNES_MOUVEMENT,
  LIBELLE_MOUVEMENT,
  aujourdhui,
  dateFr,
  type Article,
  type MouvementStock,
} from './types';

type Props = { article: Article; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const messageRpc = (m: string): string => {
  if (m.includes('insuffisant')) return 'Stock insuffisant pour cette sortie.';
  if (m.includes('motif')) return 'Un motif est obligatoire pour une sortie ou un ajustement.';
  if (m.includes('futur')) return 'La date ne peut pas être dans le futur.';
  if (m.includes('déjà égal')) return 'Le stock est déjà égal à cette quantité.';
  if (m.includes('Quantité')) return 'Quantité invalide.';
  if (m.includes('retiré')) return 'Cet article est retiré du stock.';
  return 'Opération refusée : réservée au secrétariat général administratif.';
};

export default function MouvementsArticle({ article, peutGerer, onChange }: Props) {
  const [mouvements, setMouvements] = useState<MouvementStock[]>([]);
  const [type, setType] = useState('entree');
  const [quantite, setQuantite] = useState('');
  const [date, setDate] = useState(aujourdhui());
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('mouvements_stock')
      .select(COLONNES_MOUVEMENT)
      .eq('article_id', article.id)
      .order('date_mouvement', { ascending: false })
      .order('cree_le', { ascending: false })
      .limit(20);
    setMouvements((data ?? []) as MouvementStock[]);
  }, [article.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const q = Number(quantite);
    if (!Number.isInteger(q) || q < 0 || (type !== 'ajustement' && q < 1)) {
      setErreur('Indiquez une quantité entière valide.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('mouvement_stock', {
      p_article: article.id,
      p_type: type,
      p_quantite: q,
      p_date: date,
      p_motif: motif.trim() || null,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageRpc(error.message));
      return;
    }
    setMessage(`Mouvement enregistré. Stock actuel : ${String(data)}`);
    setQuantite('');
    setMotif('');
    void charger();
    onChange();
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      {peutGerer && (
        <form onSubmit={enregistrer} className="space-y-3">
          <p className="text-sm font-semibold text-navy-800">Mouvement de stock</p>
          <div className="grid grid-cols-2 gap-3">
            <select aria-label="Type de mouvement" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
              {Object.entries(LIBELLE_MOUVEMENT).map(([cle, texte]) => (
                <option key={cle} value={cle}>
                  {texte}
                </option>
              ))}
            </select>
            <input
              aria-label="Quantité"
              inputMode="numeric"
              required
              placeholder={type === 'ajustement' ? 'Nouveau stock total' : 'Quantité'}
              value={quantite}
              onChange={(ev) => setQuantite(ev.target.value)}
              className={champ}
            />
          </div>
          <label className="block text-xs text-slate-600">
            Date
            <input type="date" max={aujourdhui()} required value={date} onChange={(ev) => setDate(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <input
            aria-label="Motif"
            placeholder={type === 'entree' ? 'Motif (facultatif)' : 'Motif (obligatoire)'}
            value={motif}
            onChange={(ev) => setMotif(ev.target.value)}
            className={champ}
          />
          {erreur && <p className="text-sm text-red-700">{erreur}</p>}
          {message && <p className="text-sm text-green-700">{message}</p>}
          <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
            {envoi ? 'Enregistrement…' : 'Enregistrer le mouvement'}
          </button>
        </form>
      )}

      <p className="text-sm font-semibold text-navy-800">Derniers mouvements</p>
      {mouvements.length === 0 ? (
        <p className="text-xs text-slate-500">Aucun mouvement enregistré.</p>
      ) : (
        mouvements.map((m) => (
          <div key={m.id} className="rounded-lg bg-slate-50 p-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-navy-800">
                {LIBELLE_MOUVEMENT[m.type_mouvement]} : {m.delta > 0 ? `+${m.delta}` : m.delta}
              </p>
              <p className="text-xs text-slate-500">{dateFr(m.date_mouvement)}</p>
            </div>
            <p className="text-xs text-slate-600">
              Stock après : {m.stock_apres}
              {m.motif ? ` · ${m.motif}` : ''}
            </p>
          </div>
        ))
      )}
    </div>
  );
    }
