import { useState } from 'react';
import {
  LIBELLE_CATEGORIE_DOC,
  LIBELLE_CONFIDENTIALITE,
  LIBELLE_STATUT_DOC,
  dateFr,
  delaiEchu,
  normaliser,
  type Doc,
  type StatutDoc,
} from './types';

type Props = { liste: Doc[]; avecStatut: boolean; onChoisir: (d: Doc) => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<StatutDoc, string> = {
  actif: 'bg-green-50 text-green-700',
  archive: 'bg-navy-50 text-navy-700',
  destruction_proposee: 'bg-gold-100 text-navy-900',
  detruit: 'bg-slate-100 text-slate-600',
};

export default function ListeDocuments({ liste, avecStatut, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [categorie, setCategorie] = useState('');
  const [statut, setStatut] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((d) => {
    if (categorie && d.categorie !== categorie) return false;
    if (statut && d.statut !== statut) return false;
    if (mots.length === 0) return true;
    return mots.every((m) =>
      normaliser(`${d.reference} ${d.titre} ${d.service ?? ''} ${d.mots_cles ?? ''} ${d.description ?? ''}`).includes(m),
    );
  });
  const visibles = filtres.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher un document"
        placeholder="Référence, titre, service ou mot-clé…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />
      <div className={avecStatut ? 'grid grid-cols-2 gap-3' : ''}>
        <select
          aria-label="Filtrer par catégorie"
          value={categorie}
          onChange={(ev) => {
            setCategorie(ev.target.value);
            setNb(PAR_PAGE);
          }}
          className={champ}
        >
          <option value="">Toutes les catégories</option>
          {Object.entries(LIBELLE_CATEGORIE_DOC).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        {avecStatut && (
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
            <option value="archive">Archivé</option>
            <option value="destruction_proposee">Destruction proposée</option>
            <option value="detruit">Détruit</option>
          </select>
        )}
      </div>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun document trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} document(s)</p>
          {visibles.map((d) => (
            <div key={d.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{d.titre}</p>
                  <p className="text-xs text-slate-500">
                    {d.reference} · {LIBELLE_CATEGORIE_DOC[d.categorie] ?? d.categorie}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[d.statut]}`}>
                  {LIBELLE_STATUT_DOC[d.statut]}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {[d.service, d.date_document ? dateFr(d.date_document) : null].filter(Boolean).join(' · ')}
              </p>
              {d.confidentialite !== 'interne' && (
                <p className="text-xs font-semibold text-gold-600">{LIBELLE_CONFIDENTIALITE[d.confidentialite]}</p>
              )}
              {d.archive_le && (
                <p className="text-xs text-slate-600">
                  Archivé le {dateFr(d.archive_le)}
                  {d.echeance_conservation ? ` · échéance le ${dateFr(d.echeance_conservation)}` : ' · conservation définitive'}
                </p>
              )}
              {delaiEchu(d) && (
                <p className="rounded-lg bg-gold-100 px-3 py-2 text-xs font-semibold text-navy-900">
                  Délai de conservation échu : le sort du document est à examiner.
                </p>
              )}
              <button type="button" onClick={() => onChoisir(d)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Ouvrir le document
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
