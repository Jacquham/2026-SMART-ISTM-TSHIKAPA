import { useState } from 'react';
import ActionsCommunication from './ActionsCommunication';
import FormulaireCommunication from './FormulaireCommunication';
import {
  LIBELLE_AUDIENCE,
  LIBELLE_STATUT_COM,
  LIBELLE_TYPE_COM,
  dateFr,
  dateHeureFr,
  heureCourte,
  type Communication,
  type StatutCom,
} from './types';

type Props = {
  c: Communication;
  peutGerer: boolean;
  estDG: boolean;
  onChange: () => void;
  onFermer: () => void;
};

const couleur: Record<StatutCom, string> = {
  brouillon: 'bg-slate-100 text-slate-600',
  soumis: 'bg-gold-100 text-navy-900',
  publie: 'bg-green-50 text-green-700',
  refuse: 'bg-red-50 text-red-700',
  retire: 'bg-slate-100 text-slate-600',
};

export default function DetailCommunication({ c, peutGerer, estDG, onChange, onFermer }: Props) {
  const [edition, setEdition] = useState(false);

  const voitStatut = peutGerer || estDG;
  const modifiable = peutGerer && (c.statut === 'brouillon' || c.statut === 'refuse');

  if (edition && modifiable) {
    return <FormulaireCommunication existante={c} onChange={onChange} onTermine={() => setEdition(false)} />;
  }

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{c.titre}</p>
          <p className="text-xs text-slate-500">
            {c.reference} · {LIBELLE_TYPE_COM[c.type_com] ?? c.type_com} · {LIBELLE_AUDIENCE[c.audience]}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      {voitStatut && (
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[c.statut]}`}>
          {LIBELLE_STATUT_COM[c.statut]}
        </span>
      )}

      {c.type_com === 'evenement' && c.date_evenement && (
        <div className="rounded-lg bg-sky-50 px-3 py-2">
          <p className="text-sm font-semibold text-sky-600">
            {dateFr(c.date_evenement)}
            {c.heure ? ` à ${heureCourte(c.heure)}` : ''}
          </p>
          {c.lieu && <p className="text-xs text-slate-600">Lieu : {c.lieu}</p>}
        </div>
      )}

      <p className="whitespace-pre-wrap text-sm text-slate-800">{c.contenu}</p>

      <div className="space-y-1 text-xs text-slate-500">
        {c.publie_le && <p>Publiée le {dateHeureFr(c.publie_le)}</p>}
        {voitStatut && c.motif_decision && (
          <p className="text-slate-600">
            {c.statut === 'retire' ? 'Motif du retrait' : 'Motif de la décision'} : {c.motif_decision}
          </p>
        )}
      </div>

      {voitStatut && (
        <ActionsCommunication
          c={c}
          peutGerer={peutGerer}
          estDG={estDG}
          onModifier={() => setEdition(true)}
          onChange={onChange}
        />
      )}
    </section>
  );
          }
