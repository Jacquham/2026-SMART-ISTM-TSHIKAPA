import { useState } from 'react';
import {
  COULEUR_PRIORITE,
  COULEUR_STATUT,
  LIBELLE_CATEGORIE,
  LIBELLE_PRIORITE,
  LIBELLE_STATUT,
  ORDRE_PRIORITE,
  dateHeureFr,
  estActif,
  normaliser,
  type Incident,
} from './types';

type Props = { liste: Incident[]; montrerAuteur: boolean; onChoisir: (i: Incident) => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListeIncidents({ liste, montrerAuteur, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState('actifs');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((i) => {
    if (filtre === 'actifs' && !(estActif(i) || i.statut === 'resolu')) return false;
    if (filtre !== 'actifs' && filtre !== 'tous' && i.statut !== filtre) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${i.reference} ${i.titre} ${i.signale_nom} ${i.assigne_nom ?? ''}`).includes(m));
  });

  const triees = [...filtres].sort((a, b) => {
    const ea = estActif(a) ? 0 : 1;
    const eb = estActif(b) ? 0 : 1;
    if (ea !== eb) return ea - eb;
    if (ea === 0) {
      const dp = (ORDRE_PRIORITE[a.priorite] ?? 9) - (ORDRE_PRIORITE[b.priorite] ?? 9);
      if (dp !== 0) return dp;
      return a.cree_le.localeCompare(b.cree_le);
    }
    return b.mis_a_jour.localeCompare(a.mis_a_jour);
  });
  const visibles = triees.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher un incident"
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
        <option value="actifs">En cours de traitement</option>
        <option value="ouvert">Ouverts (non pris en charge)</option>
        <option value="en_cours">En cours</option>
        <option value="resolu">Résolus (à confirmer)</option>
        <option value="clos">Clos</option>
        <option value="annule">Annulés</option>
        <option value="tous">Tous</option>
      </select>

      {triees.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun incident.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{triees.length} incident(s)</p>
          {visibles.map((i) => (
            <div key={i.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{i.titre}</p>
                  <p className="text-xs text-slate-500">
                    {i.reference} · {LIBELLE_CATEGORIE[i.categorie] ?? i.categorie}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT[i.statut]}`}>
                  {LIBELLE_STATUT[i.statut]}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_PRIORITE[i.priorite] ?? 'bg-slate-100 text-slate-600'}`}>
                  {LIBELLE_PRIORITE[i.priorite] ?? i.priorite}
                </span>
                <span className="text-xs text-slate-600">{dateHeureFr(i.cree_le)}</span>
              </div>
              <p className="text-xs text-slate-600">
                {[montrerAuteur ? `Signalé par : ${i.signale_nom}` : null, i.assigne_nom ? `Pris en charge par : ${i.assigne_nom}` : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <button type="button" onClick={() => onChoisir(i)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Ouvrir l'incident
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
