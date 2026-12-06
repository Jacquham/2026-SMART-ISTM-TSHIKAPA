import { useState } from 'react';
import {
  LIBELLE_STATUT_DEMANDE,
  dateFr,
  fmt,
  normaliser,
  type Demande,
  type StatutDemande,
} from './types';

type Props = {
  liste: Demande[];
  totaux: Record<string, number>;
  onChoisir: (d: Demande) => void;
};

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<StatutDemande, string> = {
  soumise: 'bg-gold-100 text-navy-900',
  validee: 'bg-sky-50 text-sky-600',
  refusee: 'bg-red-50 text-red-700',
  commandee: 'bg-navy-50 text-navy-700',
  recue: 'bg-green-50 text-green-700',
  annulee: 'bg-slate-100 text-slate-600',
};

export default function ListeDemandes({ liste, totaux, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((d) => {
    if (statut && d.statut !== statut) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${d.reference} ${d.objet}`).includes(m));
  });
  const visibles = filtres.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher une demande"
        placeholder="Référence ou objet…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />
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
        {Object.entries(LIBELLE_STATUT_DEMANDE).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune demande trouvée.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} demande(s)</p>
          {visibles.map((d) => (
            <div key={d.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{d.objet}</p>
                  <p className="text-xs text-slate-500">
                    {d.reference} · {dateFr(d.cree_le.slice(0, 10))}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[d.statut]}`}>
                  {LIBELLE_STATUT_DEMANDE[d.statut]}
                </span>
              </div>
              <p className="text-sm text-slate-700">Total estimé : {fmt(totaux[d.id] ?? 0, d.devise)}</p>
              <button
                type="button"
                onClick={() => onChoisir(d)}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                Ouvrir la demande
              </button>
            </div>
          ))}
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
