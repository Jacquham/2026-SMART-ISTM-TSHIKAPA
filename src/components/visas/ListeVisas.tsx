import { useState } from 'react';
import {
  COULEUR_STATUT,
  COULEUR_URGENCE,
  LIBELLE_STATUT,
  LIBELLE_TYPE_VISA,
  LIBELLE_URGENCE,
  ORDRE_URGENCE,
  aujourdhui,
  dateFr,
  dateHeureFr,
  enCours,
  normaliser,
  type Visa,
} from './types';

type Props = { liste: Visa[]; estDG: boolean; general: boolean; onChoisir: (v: Visa) => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListeVisas({ liste, estDG, general, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState(general ? 'a_traiter' : 'a_traiter');
  const [nb, setNb] = useState(PAR_PAGE);

  const auj = aujourdhui();
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);

  const filtres = liste.filter((v) => {
    if (filtre === 'a_traiter' && !(estDG || general ? v.statut === 'soumis' : enCours(v))) return false;
    if (filtre === 'a_completer' && v.statut !== 'a_completer') return false;
    if (filtre === 'vises' && v.statut !== 'vise' && v.statut !== 'vise_reserves') return false;
    if (filtre === 'refuses' && v.statut !== 'refuse') return false;
    if (filtre === 'retires' && v.statut !== 'retire') return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${v.reference} ${v.objet} ${v.demandeur_nom}`).includes(m));
  });

  const triees = [...filtres].sort((a, b) => {
    if (filtre === 'a_traiter') {
      const du = (ORDRE_URGENCE[a.urgence] ?? 9) - (ORDRE_URGENCE[b.urgence] ?? 9);
      if (du !== 0) return du;
      const da = a.date_limite ?? '9999-12-31';
      const db = b.date_limite ?? '9999-12-31';
      if (da !== db) return da.localeCompare(db);
      return a.cree_le.localeCompare(b.cree_le);
    }
    return b.mis_a_jour.localeCompare(a.mis_a_jour);
  });
  const visibles = triees.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher une demande"
        placeholder="Référence, objet ou demandeur…"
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
        <option value="a_traiter">{estDG || general ? 'À viser' : 'En cours'}</option>
        <option value="a_completer">Complément demandé</option>
        <option value="vises">Visées</option>
        <option value="refuses">Refusées</option>
        <option value="retires">Retirées</option>
        <option value="tous">Toutes</option>
      </select>

      {triees.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune demande.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{triees.length} demande(s)</p>
          {visibles.map((v) => (
            <div key={v.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{v.objet}</p>
                  <p className="text-xs text-slate-500">
                    {v.reference} · {LIBELLE_TYPE_VISA[v.type_visa] ?? v.type_visa}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT[v.statut]}`}>{LIBELLE_STATUT[v.statut]}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_URGENCE[v.urgence] ?? 'bg-slate-100 text-slate-600'}`}>
                  {LIBELLE_URGENCE[v.urgence] ?? v.urgence}
                </span>
                {v.date_limite && <span className="text-xs text-slate-600">Avant le {dateFr(v.date_limite)}</span>}
                {v.statut === 'soumis' && v.date_limite !== null && v.date_limite < auj && (
                  <span className="text-xs font-semibold text-red-700">Date limite dépassée</span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                {v.demandeur_nom} · {dateHeureFr(v.cree_le)}
              </p>
              <button type="button" onClick={() => onChoisir(v)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Ouvrir la demande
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
