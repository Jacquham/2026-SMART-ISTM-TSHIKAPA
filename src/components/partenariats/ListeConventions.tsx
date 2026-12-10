import { useState } from 'react';
import {
  COULEUR_CATEGORIE,
  LIBELLE_CATEGORIE,
  LIBELLE_TYPE_CONVENTION,
  categorieConvention,
  dateFr,
  normaliser,
  type Convention,
} from './types';

type Props = {
  liste: Convention[];
  nomPartenaire: (id: string) => string;
  onChoisir: (c: Convention) => void;
};

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListeConventions({ liste, nomPartenaire, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [categorie, setCategorie] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((c) => {
    if (categorie && categorieConvention(c) !== categorie) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${c.reference} ${c.titre} ${nomPartenaire(c.partenaire_id)}`).includes(m));
  });
  const visibles = filtres.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher une convention"
        placeholder="Référence, titre ou partenaire…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />
      <select
        aria-label="Filtrer par situation"
        value={categorie}
        onChange={(ev) => {
          setCategorie(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      >
        <option value="">Toutes les situations</option>
        {Object.entries(LIBELLE_CATEGORIE).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune convention trouvée.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} convention(s)</p>
          {visibles.map((c) => {
            const cat = categorieConvention(c);
            return (
              <div key={c.id} className="card space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-800">{c.titre}</p>
                    <p className="text-xs text-slate-500">
                      {c.reference} · {LIBELLE_TYPE_CONVENTION[c.type_convention] ?? c.type_convention}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_CATEGORIE[cat]}`}>
                    {LIBELLE_CATEGORIE[cat]}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{nomPartenaire(c.partenaire_id)}</p>
                <p className="text-xs text-slate-600">
                  Du {dateFr(c.date_debut)} {c.date_fin ? `au ${dateFr(c.date_fin)}` : '· durée indéterminée'}
                </p>
                <button type="button" onClick={() => onChoisir(c)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                  Ouvrir la convention
                </button>
              </div>
            );
          })}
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
