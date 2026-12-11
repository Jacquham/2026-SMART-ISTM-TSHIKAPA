import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import ResultatsCampagne from './ResultatsCampagne';
import SaisieEvaluation from './SaisieEvaluation';
import { LIBELLE_CIBLE, dateFr, messageQualite, type Campagne } from './types';

type Props = { c: Campagne; peutGerer: boolean; onChange: () => void; onFermer: () => void };

type Section = 'resultats' | 'saisie';

export default function DossierCampagne({ c, peutGerer, onChange, onFermer }: Props) {
  const [section, setSection] = useState<Section>('resultats');
  const [rev, setRev] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const ouverte = c.statut === 'ouverte';
  const afficheSaisie = section === 'saisie' && peutGerer && ouverte;

  const basculer = async () => {
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('changer_statut_campagne', {
      p_id: c.id,
      p_statut: ouverte ? 'cloturee' : 'ouverte',
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageQualite(error.message));
      return;
    }
    onChange();
  };

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{c.titre}</p>
          <p className="text-xs text-slate-500">
            {c.reference} · {LIBELLE_CIBLE[c.cible]}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>
          Du {dateFr(c.date_debut)} au {dateFr(c.date_fin)} ·{' '}
          <span className={ouverte ? 'font-semibold text-green-700' : 'font-semibold text-slate-600'}>
            {ouverte ? 'Ouverte' : 'Clôturée'}
          </span>
        </p>
        <p className="text-xs text-slate-600">Critères : {c.criteres.join(' · ')}</p>
      </div>

      {peutGerer && (
        <div className="space-y-2">
          {erreur && <p className="text-sm text-red-700">{erreur}</p>}
          <button
            type="button"
            disabled={envoi}
            onClick={() => void basculer()}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50 ${
              ouverte ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'
            }`}
          >
            {ouverte ? 'Clôturer la campagne' : 'Rouvrir la campagne'}
          </button>
        </div>
      )}

      {peutGerer && ouverte && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSection('resultats')} className={styleOnglet(!afficheSaisie)}>
            Résultats
          </button>
          <button type="button" onClick={() => setSection('saisie')} className={styleOnglet(afficheSaisie)}>
            Saisir des fiches
          </button>
        </div>
      )}

      {afficheSaisie ? (
        <SaisieEvaluation
          key={c.id}
          c={c}
          onChange={() => {
            setRev((r) => r + 1);
            onChange();
          }}
        />
      ) : (
        <ResultatsCampagne c={c} version={rev} />
      )}
    </section>
  );
        }
