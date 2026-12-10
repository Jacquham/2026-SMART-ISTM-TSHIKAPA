import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import CarteEvenement from './CarteEvenement';
import FormulaireEvenement from './FormulaireEvenement';
import { COLONNES_EVENEMENT, LIBELLE_TYPE_EVT, aujourdhui, moisTitre, type Evenement } from './types';

type Props = { peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function CalendrierInstitutionnel({ peutGerer, onChange }: Props) {
  const [liste, setListe] = useState<Evenement[]>([]);
  const [periode, setPeriode] = useState('avenir');
  const [type, setType] = useState('');
  const [nouveau, setNouveau] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('calendrier_evenements')
      .select(COLONNES_EVENEMENT)
      .order('date_debut')
      .order('heure_debut')
      .limit(500);
    setChargement(false);
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Evenement[] | null) ?? []);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const rafraichir = () => {
    void charger();
    onChange();
  };

  const auj = aujourdhui();
  const filtres = liste.filter((e) => {
    if (type && e.type_evt !== type) return false;
    if (periode === 'avenir') return e.date_fin >= auj;
    if (periode === 'passes') return e.date_fin < auj;
    return true;
  });
  const ordonnes = periode === 'passes' ? [...filtres].reverse() : filtres;

  const groupes: { mois: string; items: Evenement[] }[] = [];
  for (const e of ordonnes) {
    const m = e.date_debut.slice(0, 7);
    let g = groupes.find((x) => x.mois === m);
    if (!g) {
      g = { mois: m, items: [] };
      groupes.push(g);
    }
    g.items.push(e);
  }

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Ajouter un événement'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireEvenement onChange={rafraichir} />
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Période" value={periode} onChange={(ev) => setPeriode(ev.target.value)} className={champ}>
          <option value="avenir">À venir</option>
          <option value="passes">Passés</option>
          <option value="tout">Tous</option>
        </select>
        <select aria-label="Type" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
          <option value="">Tous les types</option>
          {Object.entries(LIBELLE_TYPE_EVT).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>

      {erreur && <p className="text-sm text-red-700">Calendrier indisponible : vérifiez vos droits.</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : groupes.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun événement.</p>
      ) : (
        groupes.map((g) => (
          <div key={g.mois} className="space-y-3">
            <h3 className="text-sm font-bold text-navy-700">{moisTitre(`${g.mois}-01`)}</h3>
            {g.items.map((e) => (
              <CarteEvenement key={e.id} e={e} peutGerer={peutGerer} onChange={rafraichir} />
            ))}
          </div>
        ))
      )}
    </section>
  );
                         }
