import { useState } from 'react';
import {
  LIBELLE_AUDIENCE,
  LIBELLE_STATUT_COM,
  LIBELLE_TYPE_COM,
  dateFr,
  dateHeureFr,
  heureCourte,
  normaliser,
  type Communication,
  type StatutCom,
} from './types';

type Props = {
  liste: Communication[];
  // La cellule communication et le DG voient tous les statuts et peuvent les filtrer.
  detail: boolean;
  onChoisir: (c: Communication) => void;
};

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<StatutCom, string> = {
  brouillon: 'bg-slate-100 text-slate-600',
  soumis: 'bg-gold-100 text-navy-900',
  publie: 'bg-green-50 text-green-700',
  refuse: 'bg-red-50 text-red-700',
  retire: 'bg-slate-100 text-slate-600',
};

const extrait = (s: string): string => (s.length > 160 ? `${s.slice(0, 160).trimEnd()}…` : s);

export default function ListeCommunications({ liste, detail, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('');
  const [statut, setStatut] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((c) => {
    if (type && c.type_com !== type) return false;
    if (detail && statut && c.statut !== statut) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${c.reference} ${c.titre} ${c.contenu}`).includes(m));
  });

  const triees = [...filtres].sort((a, b) => {
    if (a.epingle !== b.epingle) return a.epingle ? -1 : 1;
    return (b.publie_le ?? b.cree_le).localeCompare(a.publie_le ?? a.cree_le);
  });
  const visibles = triees.slice(0, nb);

  const reinitialiser = () => setNb(PAR_PAGE);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher une communication"
        placeholder="Référence, titre ou contenu…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          reinitialiser();
        }}
        className={champ}
      />
      <div className={detail ? 'grid grid-cols-2 gap-3' : ''}>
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
          {Object.entries(LIBELLE_TYPE_COM).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        {detail && (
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
            {Object.entries(LIBELLE_STATUT_COM).map(([cle, texte]) => (
              <option key={cle} value={cle}>
                {texte}
              </option>
            ))}
          </select>
        )}
      </div>

      {triees.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune communication trouvée.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{triees.length} communication(s)</p>
          {visibles.map((c) => (
            <div key={c.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  {c.epingle && <p className="text-xs font-semibold text-gold-600">Épinglée</p>}
                  <p className="font-semibold text-navy-800">{c.titre}</p>
                  <p className="text-xs text-slate-500">
                    {c.reference} · {LIBELLE_TYPE_COM[c.type_com] ?? c.type_com}
                    {c.audience === 'direction' ? ` · ${LIBELLE_AUDIENCE[c.audience]}` : ''}
                  </p>
                </div>
                {detail && (
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[c.statut]}`}>
                    {LIBELLE_STATUT_COM[c.statut]}
                  </span>
                )}
              </div>
              {c.type_com === 'evenement' && c.date_evenement && (
                <p className="text-sm font-semibold text-navy-700">
                  {dateFr(c.date_evenement)}
                  {c.heure ? ` à ${heureCourte(c.heure)}` : ''}
                  {c.lieu ? ` · ${c.lieu}` : ''}
                </p>
              )}
              <p className="text-sm text-slate-700">{extrait(c.contenu)}</p>
              {c.publie_le && <p className="text-xs text-slate-500">Publiée le {dateHeureFr(c.publie_le)}</p>}
              <button
                type="button"
                onClick={() => onChoisir(c)}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                Ouvrir la communication
              </button>
            </div>
          ))}
          {triees.length > nb && (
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
