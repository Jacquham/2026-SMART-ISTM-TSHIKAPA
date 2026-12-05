import { useState } from 'react';
import { LIBELLE_STATUT_LABO, normaliser, type Labo } from './types';

type Props = { liste: Labo[]; onChoisir: (l: Labo) => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListeLabos({ liste, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((l) => {
    if (statut && l.statut !== statut) return false;
    if (mots.length === 0) return true;
    const texte = normaliser([l.code, l.nom, l.localisation, l.responsable].filter(Boolean).join(' '));
    return mots.every((m) => texte.includes(m));
  });

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher un laboratoire"
        placeholder="Code, nom, localisation, responsable…"
        value={recherche}
        onChange={(ev) => setRecherche(ev.target.value)}
        className={champ}
      />
      <select aria-label="Filtrer par statut" value={statut} onChange={(ev) => setStatut(ev.target.value)} className={champ}>
        <option value="">Tous les statuts</option>
        {Object.entries(LIBELLE_STATUT_LABO).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun laboratoire trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} laboratoire(s)</p>
          {filtres.map((l) => (
            <div key={l.id} className={`card space-y-2 p-4 ${l.statut === 'ferme' ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{l.nom}</p>
                  <p className="text-xs text-slate-500">{l.code}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    l.statut === 'actif' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {LIBELLE_STATUT_LABO[l.statut]}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {[
                  l.localisation,
                  l.responsable ? `Responsable : ${l.responsable}` : null,
                  l.capacite ? `${l.capacite} places` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <button
                type="button"
                onClick={() => onChoisir(l)}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                Ouvrir le laboratoire
              </button>
            </div>
          ))}
        </>
      )}
    </section>
  );
              }
