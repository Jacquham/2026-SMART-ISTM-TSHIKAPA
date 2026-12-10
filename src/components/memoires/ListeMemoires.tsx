import { useState } from 'react';
import {
  LIBELLE_STATUT_MEMOIRE,
  LIBELLE_TYPE_TRAVAIL,
  aujourdhui,
  dateFr,
  normaliser,
  type Memoire,
  type StatutMemoire,
} from './types';

type Props = { liste: Memoire[]; onChoisir: (m: Memoire) => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<StatutMemoire, string> = {
  propose: 'bg-gold-100 text-navy-900',
  valide: 'bg-sky-50 text-sky-600',
  refuse: 'bg-red-50 text-red-700',
  depose: 'bg-navy-50 text-navy-700',
  soutenance_planifiee: 'bg-gold-100 text-navy-900',
  soutenu: 'bg-green-50 text-green-700',
  abandonne: 'bg-slate-100 text-slate-600',
};

export default function ListeMemoires({ liste, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');
  const [type, setType] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const aujourd = aujourdhui();
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((m) => {
    if (statut && m.statut !== statut) return false;
    if (type && m.type_travail !== type) return false;
    if (mots.length === 0) return true;
    return mots.every((x) => normaliser(`${m.reference} ${m.etudiant_nom} ${m.etudiant_matricule ?? ''} ${m.titre}`).includes(x));
  });
  const visibles = filtres.slice(0, nb);
  const reinitialiser = () => setNb(PAR_PAGE);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher un travail"
        placeholder="Référence, étudiant, matricule ou titre…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          reinitialiser();
        }}
        className={champ}
      />
      <div className="grid grid-cols-2 gap-3">
        <select
          aria-label="Filtrer par statut"
          value={statut}
          onChange={(ev) => {
            setStatut(ev.target.value);
            reinitialiser();
          }}
          className={champ}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(LIBELLE_STATUT_MEMOIRE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrer par type"
          value={type}
          onChange={(ev) => {
            setType(ev.target.value);
            reinitialiser();
          }}
          className={champ}
        >
          <option value="">Tous les types</option>
          {Object.entries(LIBELLE_TYPE_TRAVAIL).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun travail trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} travail(aux)</p>
          {visibles.map((m) => (
            <div key={m.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{m.titre}</p>
                  <p className="text-xs text-slate-500">
                    {m.reference} · {LIBELLE_TYPE_TRAVAIL[m.type_travail] ?? m.type_travail}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[m.statut]}`}>
                  {LIBELLE_STATUT_MEMOIRE[m.statut]}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                {m.etudiant_nom}
                <span className="block text-xs text-slate-500">
                  {[m.etudiant_matricule, m.promotion, m.section_code].filter(Boolean).join(' · ')}
                </span>
              </p>
              {m.directeur_nom && <p className="text-xs text-slate-600">Directeur : {m.directeur_nom}</p>}
              {m.statut === 'soutenance_planifiee' && m.date_soutenance && (
                <p className="text-xs font-semibold text-navy-700">Soutenance le {dateFr(m.date_soutenance)}</p>
              )}
              {m.statut === 'soutenance_planifiee' && m.date_soutenance && m.date_soutenance < aujourd && (
                <p className="rounded-lg bg-gold-100 px-3 py-2 text-xs font-semibold text-navy-900">
                  La soutenance a eu lieu : le résultat est à enregistrer.
                </p>
              )}
              <button type="button" onClick={() => onChoisir(m)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Ouvrir le dossier
              </button>
            </div>
          ))}
          {filtres.length > nb && (
            <button type="button" onClick={() => setNb(nb + PAR_PAGE)} className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700">
              Afficher plus
            </button>
          )}
        </>
      )}
    </section>
  );
}
