import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_CATEGORIE_DOC, LIBELLE_SORT, messageDoc, type Regle } from './types';

type Props = { regles: Regle[]; estDG: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ReglesConservation({ regles, estDG, onChange }: Props) {
  const [editCat, setEditCat] = useState<string | null>(null);
  const [sort, setSort] = useState('detruire');
  const [duree, setDuree] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const sauver = async (categorie: string) => {
    setErreur(null);
    setMessage(null);
    const n = Number(duree);
    if (sort === 'detruire' && (!Number.isInteger(n) || n < 1 || n > 100)) {
      setErreur('La durée doit être un nombre entier d\u2019années, de 1 à 100.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.rpc('modifier_regle', {
      p_categorie: categorie,
      p_duree: sort === 'detruire' ? n : null,
      p_sort: sort,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageDoc(error.message));
      return;
    }
    setMessage('Règle modifiée. Elle s\u2019applique aux documents archivés à partir de maintenant.');
    setEditCat(null);
    onChange();
  };

  return (
    <section className="space-y-3">
      <p className="rounded-lg bg-gold-100 px-3 py-2 text-xs text-navy-900">
        Ces durées sont des valeurs de départ, à faire valider par la Direction générale selon la réglementation
        applicable à l'Institut. Une modification ne concerne que les documents archivés ensuite.
      </p>
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {regles.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune règle disponible.</p>
      ) : (
        regles.map((r) => (
          <div key={r.id} className="card space-y-2 p-4">
            <p className="font-semibold text-navy-800">{LIBELLE_CATEGORIE_DOC[r.categorie] ?? r.categorie}</p>
            <p className="text-sm text-slate-700">
              {LIBELLE_SORT[r.sort_final] ?? r.sort_final}
              {r.sort_final === 'detruire' && r.duree_ans ? ` après ${r.duree_ans} an(s)` : ''}
            </p>
            {estDG && editCat !== r.categorie && (
              <button
                type="button"
                onClick={() => {
                  setEditCat(r.categorie);
                  setSort(r.sort_final);
                  setDuree(r.duree_ans ? String(r.duree_ans) : '');
                }}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                Modifier la règle
              </button>
            )}
            {estDG && editCat === r.categorie && (
              <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                <select aria-label="Sort final" value={sort} onChange={(ev) => setSort(ev.target.value)} className={champ}>
                  {Object.entries(LIBELLE_SORT).map(([cle, texte]) => (
                    <option key={cle} value={cle}>
                      {texte}
                    </option>
                  ))}
                </select>
                {sort === 'detruire' && (
                  <input aria-label="Durée en années" inputMode="numeric" placeholder="Durée de conservation (années)" value={duree} onChange={(ev) => setDuree(ev.target.value)} className={champ} />
                )}
                <div className="flex gap-2">
                  <button type="button" disabled={envoi} onClick={() => void sauver(r.categorie)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    Enregistrer
                  </button>
                  <button type="button" onClick={() => setEditCat(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </section>
  );
               }
