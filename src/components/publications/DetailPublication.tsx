import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import ActionsPublication from './ActionsPublication';
import FichiersPublication from './FichiersPublication';
import FormulairePublication from './FormulairePublication';
import {
  COULEUR_STATUT_PUB,
  LIBELLE_STATUT_PUB,
  LIBELLE_TYPE_PUB,
  dateFr,
  urlSure,
  type Auteur,
  type Publication,
} from './types';

type Props = { p: Publication; peutGerer: boolean; onChange: () => void; onFermer: () => void };

export default function DetailPublication({ p, peutGerer, onChange, onFermer }: Props) {
  const [auteurs, setAuteurs] = useState<Auteur[]>([]);
  const [edition, setEdition] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('publication_auteurs')
      .select('id, ordre, nom, enseignant_id')
      .eq('publication_id', p.id)
      .order('ordre');
    setAuteurs((data ?? []) as Auteur[]);
  }, [p.id]);

  useEffect(() => {
    void charger();
  }, [charger, p.mis_a_jour]);

  if (edition && peutGerer) {
    return (
      <FormulairePublication
        existante={p}
        auteursInitiaux={auteurs}
        onChange={() => {
          void charger();
          onChange();
        }}
        onTermine={() => setEdition(false)}
      />
    );
  }

  const lien = urlSure(p.url);

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{p.titre}</p>
          <p className="text-xs text-slate-500">
            {p.reference} · {LIBELLE_TYPE_PUB[p.type_pub] ?? p.type_pub}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT_PUB[p.statut]}`}>{LIBELLE_STATUT_PUB[p.statut]}</span>

      <div className="space-y-1 text-sm text-slate-700">
        {auteurs.length > 0 && <p className="font-semibold text-navy-800">{auteurs.map((a) => a.nom).join(', ')}</p>}
        {(p.revue || p.annee) && <p>{[p.revue, p.annee ? String(p.annee) : null].filter(Boolean).join(' · ')}</p>}
        {p.doi && (
          <p>
            DOI :{' '}
            <a href={`https://doi.org/${encodeURI(p.doi)}`} target="_blank" rel="noopener noreferrer" className="text-sky-600 underline">
              {p.doi}
            </a>
          </p>
        )}
        {lien && (
          <p>
            <a href={lien} target="_blank" rel="noopener noreferrer" className="text-sky-600 underline">
              Ouvrir le lien web
            </a>
          </p>
        )}
        {p.domaine && <p className="text-xs text-slate-600">Domaine : {p.domaine}</p>}
        {p.mots_cles && <p className="text-xs text-slate-500">Mots-clés : {p.mots_cles}</p>}
        {p.date_soumission && <p className="text-xs text-slate-600">Soumise le {dateFr(p.date_soumission)}</p>}
        {p.date_acceptation && <p className="text-xs text-slate-600">Acceptée le {dateFr(p.date_acceptation)}</p>}
        {p.date_publication && <p className="text-xs text-slate-600">Publiée le {dateFr(p.date_publication)}</p>}
        {p.resume && <p className="whitespace-pre-wrap text-xs text-slate-600">{p.resume}</p>}
      </div>

      {peutGerer && (
        <button type="button" onClick={() => setEdition(true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
          Modifier les informations
        </button>
      )}

      <FichiersPublication p={p} peutGerer={peutGerer} />

      {peutGerer && <ActionsPublication p={p} onChange={onChange} />}
    </section>
  );
      }
