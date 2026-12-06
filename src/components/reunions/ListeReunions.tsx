import { useState } from 'react';
import {
  LIBELLE_STATUT_REUNION,
  LIBELLE_TYPE_REUNION,
  aujourdhui,
  dateFr,
  heureCourte,
  normaliser,
  type Reunion,
  type StatutReunion,
} from './types';

type Props = { liste: Reunion[]; onChoisir: (r: Reunion) => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<StatutReunion, string> = {
  planifiee: 'bg-sky-50 text-sky-600',
  tenue: 'bg-green-50 text-green-700',
  annulee: 'bg-slate-100 text-slate-600',
};

export default function ListeReunions({ liste, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');
  const [type, setType] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const aujourd = aujourdhui();
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((r) => {
    if (statut && r.statut !== statut) return false;
    if (type && r.type_reunion !== type) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${r.reference} ${r.titre} ${r.lieu ?? ''}`).includes(m));
  });
  const visibles = filtres.slice(0, nb);

  const reinitialiser = () => setNb(PAR_PAGE);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher une réunion"
        placeholder="Référence, titre, lieu…"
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
          {Object.entries(LIBELLE_STATUT_REUNION).map(([cle, texte]) => (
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
          {Object.entries(LIBELLE_TYPE_REUNION).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune réunion trouvée.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} réunion(s)</p>
          {visibles.map((r) => {
            const aCloturer = r.statut === 'planifiee' && r.date_reunion < aujourd;
            return (
              <div key={r.id} className="card space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-800">{r.titre}</p>
                    <p className="text-xs text-slate-500">
                      {r.reference} · {LIBELLE_TYPE_REUNION[r.type_reunion] ?? r.type_reunion}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[r.statut]}`}>
                    {LIBELLE_STATUT_REUNION[r.statut]}
                  </span>
                </div>
                <p className="text-sm text-slate-700">
                  {dateFr(r.date_reunion)}
                  {r.heure ? ` à ${heureCourte(r.heure)}` : ''}
                  {r.lieu ? ` · ${r.lieu}` : ''}
                </p>
                {aCloturer && (
                  <p className="rounded-lg bg-gold-100 px-3 py-2 text-xs font-semibold text-navy-900">
                    Cette réunion a eu lieu : le compte rendu est à saisir.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onChoisir(r)}
                  className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
                >
                  Ouvrir la réunion
                </button>
              </div>
            );
          })}
          {filtres.length > nb && (
            <button
              type="button"
              onClick={() => setNb(nb + PAR_PAGE)}
              className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700"
            >
              Afficher plus
            </button>
          )}
        </>
      )}
    </section>
  );
          }
