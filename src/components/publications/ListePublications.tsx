import { useState } from 'react';
import {
  COULEUR_STATUT_PUB,
  LIBELLE_STATUT_PUB,
  LIBELLE_TYPE_PUB,
  normaliser,
  type Publication,
} from './types';

type Props = { liste: Publication[]; onChoisir: (p: Publication) => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListePublications({ liste, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('');
  const [statut, setStatut] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((p) => {
    if (type && p.type_pub !== type) return false;
    if (statut && p.statut !== statut) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${p.reference} ${p.titre} ${p.revue ?? ''} ${p.mots_cles ?? ''} ${p.domaine ?? ''}`).includes(m));
  });
  const triees = [...filtres].sort((a, b) => (b.annee ?? 0) - (a.annee ?? 0) || b.mis_a_jour.localeCompare(a.mis_a_jour));
  const visibles = triees.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher une publication"
        placeholder="Titre, revue, mot-clé, référence…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />
      <div className="grid grid-cols-2 gap-3">
        <select
          aria-label="Filtrer par type"
          value={type}
          onChange={(ev) => {
            setType(ev.target.value);
            setNb(PAR_PAGE);
          }}
          className={champ}
        >
          <option value="">Tous les types</option>
          {Object.entries(LIBELLE_TYPE_PUB).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrer par statut"
          value={statut}
          onChange={(ev) => {
            setStatut(ev.target.value);
            setNb(PAR_PAGE);
          }}
          className={champ}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(LIBELLE_STATUT_PUB).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {triees.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune publication.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{triees.length} publication(s)</p>
          {visibles.map((p) => (
            <div key={p.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{p.titre}</p>
                  <p className="text-xs text-slate-500">
                    {p.reference} · {LIBELLE_TYPE_PUB[p.type_pub] ?? p.type_pub}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT_PUB[p.statut]}`}>
                  {LIBELLE_STATUT_PUB[p.statut]}
                </span>
              </div>
              <p className="text-xs text-slate-600">{[p.revue, p.annee ? String(p.annee) : null].filter(Boolean).join(' · ')}</p>
              <button type="button" onClick={() => onChoisir(p)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Ouvrir la publication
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
