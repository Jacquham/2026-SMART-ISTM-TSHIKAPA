import { useState } from 'react';
import { LIBELLE_STATUT_STAGE, aujourdhui, dateFr, normaliser, type Affectation, type StatutStage } from './types';

type Props = {
  liste: Affectation[];
  nomLieu: (id: string) => string;
  onChoisir: (a: Affectation) => void;
};

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<StatutStage, string> = {
  planifie: 'bg-sky-50 text-sky-600',
  en_cours: 'bg-gold-100 text-navy-900',
  termine: 'bg-green-50 text-green-700',
  annule: 'bg-slate-100 text-slate-600',
};

export default function ListeAffectations({ liste, nomLieu, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const aujourd = aujourdhui();
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((a) => {
    if (statut && a.statut !== statut) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${a.reference} ${a.etudiant_nom} ${a.etudiant_matricule ?? ''}`).includes(m));
  });
  const visibles = filtres.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher un stage"
        placeholder="Référence, étudiant ou matricule…"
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
        {Object.entries(LIBELLE_STATUT_STAGE).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun stage trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} stage(s)</p>
          {visibles.map((a) => (
            <div key={a.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{a.etudiant_nom}</p>
                  <p className="text-xs text-slate-500">
                    {[a.reference, a.etudiant_matricule, a.promotion, a.section_code].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[a.statut]}`}>
                  {LIBELLE_STATUT_STAGE[a.statut]}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                {nomLieu(a.lieu_id)}
                {a.service ? ` · ${a.service}` : ''}
              </p>
              <p className="text-xs text-slate-600">
                Du {dateFr(a.date_debut)} au {dateFr(a.date_fin)}
              </p>
              {a.statut === 'en_cours' && a.date_fin < aujourd && (
                <p className="rounded-lg bg-gold-100 px-3 py-2 text-xs font-semibold text-navy-900">
                  La période est terminée : le stage est à clôturer.
                </p>
              )}
              <button
                type="button"
                onClick={() => onChoisir(a)}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                Ouvrir le stage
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
