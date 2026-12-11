import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import DossierCampagne from './DossierCampagne';
import FormulaireCampagne from './FormulaireCampagne';
import { COLONNES_CAMPAGNE, LIBELLE_CIBLE, dateFr, normaliser, type Campagne } from './types';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function CampagnesQualite({ peutGerer, version, onChange }: Props) {
  const [liste, setListe] = useState<Campagne[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState('toutes');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('qualite_campagnes')
      .select(COLONNES_CAMPAGNE)
      .order('date_debut', { ascending: false })
      .limit(200);
    setChargement(false);
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Campagne[] | null) ?? []);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger, version]);

  const rafraichir = () => {
    void charger();
    onChange();
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((c) => {
    if (filtre === 'ouverte' && c.statut !== 'ouverte') return false;
    if (filtre === 'cloturee' && c.statut !== 'cloturee') return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${c.reference} ${c.titre}`).includes(m));
  });
  const choisi = liste.find((c) => c.id === choisiId) ?? null;

  return (
    <section className="space-y-6">
      {erreur && <p className="text-sm text-red-700">Campagnes indisponibles : vérifiez vos droits.</p>}

      {choisi && <DossierCampagne key={choisi.id} c={choisi} peutGerer={peutGerer} onChange={rafraichir} onFermer={() => setChoisiId(null)} />}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouvelle campagne'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireCampagne onChange={rafraichir} />
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        <input aria-label="Rechercher une campagne" placeholder="Référence ou titre…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} className={champ} />
        <select aria-label="Filtrer" value={filtre} onChange={(ev) => setFiltre(ev.target.value)} className={champ}>
          <option value="toutes">Toutes les campagnes</option>
          <option value="ouverte">Ouvertes</option>
          <option value="cloturee">Clôturées</option>
        </select>

        {chargement ? (
          <p className="text-sm text-slate-500">Chargement…</p>
        ) : filtres.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune campagne.</p>
        ) : (
          filtres.map((c) => (
            <div key={c.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{c.titre}</p>
                  <p className="text-xs text-slate-500">
                    {c.reference} · {LIBELLE_CIBLE[c.cible]}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.statut === 'ouverte' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                  {c.statut === 'ouverte' ? 'Ouverte' : 'Clôturée'}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Du {dateFr(c.date_debut)} au {dateFr(c.date_fin)} · {c.criteres.length} critère(s)
              </p>
              <button
                type="button"
                onClick={() => {
                  setChoisiId(c.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                Ouvrir la campagne
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
        }
