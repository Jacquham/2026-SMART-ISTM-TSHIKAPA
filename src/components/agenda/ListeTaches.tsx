import { useState } from 'react';
import {
  COULEUR_PRIORITE,
  COULEUR_STATUT_TACHE,
  LIBELLE_PRIORITE,
  LIBELLE_STATUT_TACHE,
  dateFr,
  enRetard,
  estOuverte,
  normaliser,
  type Tache,
} from './types';

type Props = {
  liste: Tache[];
  montrer: 'assigne' | 'auteur' | 'les_deux';
  onChoisir: (t: Tache) => void;
};

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListeTaches({ liste, montrer, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState('ouvertes');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((t) => {
    if (filtre === 'ouvertes' && !estOuverte(t)) return false;
    if (filtre === 'retard' && !enRetard(t)) return false;
    if (filtre === 'terminees' && t.statut !== 'terminee') return false;
    if (filtre === 'annulees' && t.statut !== 'annulee') return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${t.reference} ${t.titre} ${t.assigne_nom} ${t.cree_par_nom}`).includes(m));
  });

  const triees = [...filtres].sort((a, b) => {
    const oa = estOuverte(a) ? 0 : 1;
    const ob = estOuverte(b) ? 0 : 1;
    if (oa !== ob) return oa - ob;
    if (oa === 0) return (a.echeance ?? '9999-12-31').localeCompare(b.echeance ?? '9999-12-31');
    return b.cree_le.localeCompare(a.cree_le);
  });
  const visibles = triees.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher une tâche"
        placeholder="Référence, titre ou personne…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />
      <select
        aria-label="Filtrer"
        value={filtre}
        onChange={(ev) => {
          setFiltre(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      >
        <option value="ouvertes">Tâches ouvertes</option>
        <option value="retard">En retard</option>
        <option value="terminees">Terminées</option>
        <option value="annulees">Annulées</option>
        <option value="toutes">Toutes</option>
      </select>

      {triees.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune tâche.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{triees.length} tâche(s)</p>
          {visibles.map((t) => (
            <div key={t.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{t.titre}</p>
                  <p className="text-xs text-slate-500">{t.reference}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT_TACHE[t.statut]}`}>
                  {LIBELLE_STATUT_TACHE[t.statut]}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {[
                  montrer !== 'auteur' ? `Pour : ${t.assigne_nom}` : null,
                  montrer !== 'assigne' ? `De : ${t.cree_par_nom}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_PRIORITE[t.priorite] ?? 'bg-slate-100 text-slate-600'}`}>
                  {LIBELLE_PRIORITE[t.priorite] ?? t.priorite}
                </span>
                {t.echeance && <span className="text-xs text-slate-600">Échéance : {dateFr(t.echeance)}</span>}
                {enRetard(t) && <span className="text-xs font-semibold text-red-700">En retard</span>}
              </div>
              <button type="button" onClick={() => onChoisir(t)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Ouvrir la tâche
              </button>
            </div>
          ))}
          {triees.length > nb && (
            <button type="button" onClick={() => setNb(nb + PAR_PAGE)} className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700">
              Afficher plus
            </button>
          )}
        </>
      )}
    </section>
  );
    }
