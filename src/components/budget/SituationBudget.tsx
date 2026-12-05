import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_CATEGORIE, fmt, num, type LigneSituation } from './types';

type Props = {
  annee: number;
  lignes: LigneSituation[];
  peutGerer: boolean;
  onChange: () => void;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = { code: '', libelle: '', categorie: 'fonctionnement', devise: 'USD', montant: '' };

export default function SituationBudget({ annee, lignes, peutGerer, onChange }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState(VIDE);
  const [nouveau, setNouveau] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editMontant, setEditMontant] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.from('lignes_budget').insert({
      annee,
      code: v.code.trim(),
      libelle: v.libelle.trim(),
      categorie: v.categorie,
      devise: v.devise,
      montant_prevu: num(v.montant),
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur(
        error.code === '23505'
          ? 'Ce code existe déjà pour cette année.'
          : 'Enregistrement refusé : vérifiez vos droits et les champs.',
      );
      return;
    }
    setMessage('Ligne budgétaire créée.');
    setV(VIDE);
    onChange();
  };

  const sauverCredit = async (id: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('lignes_budget').update({ montant_prevu: num(editMontant) }).eq('id', id);
    if (error) {
      setErreur(
        error.message.includes('inférieur')
          ? 'Le crédit ne peut pas être inférieur aux engagements approuvés.'
          : 'Modification refusée : vérifiez vos droits et le montant.',
      );
      return;
    }
    setMessage('Crédit modifié.');
    setEditId(null);
    onChange();
  };

  const totaux = lignes.reduce<Record<string, { prevu: number; engage: number; disponible: number }>>((acc, l) => {
    const t = acc[l.devise] ?? { prevu: 0, engage: 0, disponible: 0 };
    t.prevu += Number(l.prevu);
    t.engage += Number(l.engage);
    t.disponible += Number(l.disponible);
    acc[l.devise] = t;
    return acc;
  }, {});

  return (
    <section className="space-y-4">
      {Object.entries(totaux).map(([devise, t]) => (
        <div key={devise} className="card space-y-1 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total {annee} en {devise}
          </p>
          <p className="text-sm text-slate-700">Prévu : {fmt(t.prevu, devise)}</p>
          <p className="text-sm text-slate-700">Engagé (approuvé) : {fmt(t.engage, devise)}</p>
          <p className="text-base font-bold text-navy-800">Disponible : {fmt(t.disponible, devise)}</p>
        </div>
      ))}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouvelle ligne budgétaire'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouvelle ligne pour {annee}</h3>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Code" placeholder="Code (ex. FONC-01)" required value={v.code} onChange={(ev) => maj('code', ev.target.value)} className={champ} />
                <select aria-label="Devise" value={v.devise} onChange={(ev) => maj('devise', ev.target.value)} className={champ}>
                  <option value="USD">USD</option>
                  <option value="CDF">CDF</option>
                </select>
              </div>
              <input aria-label="Libellé" placeholder="Libellé" required value={v.libelle} onChange={(ev) => maj('libelle', ev.target.value)} className={champ} />
              <select aria-label="Catégorie" value={v.categorie} onChange={(ev) => maj('categorie', ev.target.value)} className={champ}>
                {Object.entries(LIBELLE_CATEGORIE).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
              <input aria-label="Crédit prévu" inputMode="decimal" placeholder="Crédit prévu" required value={v.montant} onChange={(ev) => maj('montant', ev.target.value)} className={champ} />
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : 'Créer la ligne'}
              </button>
            </form>
          )}
        </div>
      )}

      {lignes.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune ligne budgétaire pour {annee}.</p>
      ) : (
        lignes.map((l) => {
          const pct = Number(l.prevu) > 0 ? Math.min(100, (Number(l.engage) / Number(l.prevu)) * 100) : 0;
          return (
            <div key={l.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{l.libelle}</p>
                  <p className="text-xs text-slate-500">
                    {l.code} · {LIBELLE_CATEGORIE[l.categorie] ?? l.categorie}
                  </p>
                </div>
                <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">{l.devise}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-green-600" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-xs text-slate-600">
                Prévu : {fmt(l.prevu, l.devise)} · Engagé : {fmt(l.engage, l.devise)}
              </p>
              <p className="text-sm font-semibold text-navy-800">Disponible : {fmt(l.disponible, l.devise)}</p>
              {Number(l.en_attente) > 0 && (
                <p className="text-xs text-gold-600">En attente d'approbation : {fmt(l.en_attente, l.devise)}</p>
              )}
              {peutGerer &&
                (editId === l.id ? (
                  <div className="flex gap-2">
                    <input aria-label="Nouveau crédit" inputMode="decimal" value={editMontant} onChange={(ev) => setEditMontant(ev.target.value)} className={champ} />
                    <button type="button" onClick={() => void sauverCredit(l.id)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                      OK
                    </button>
                    <button type="button" onClick={() => setEditId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                      Annuler
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(l.id);
                      setEditMontant(String(l.prevu));
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                  >
                    Modifier le crédit
                  </button>
                ))}
            </div>
          );
        })
      )}
    </section>
  );
    }
