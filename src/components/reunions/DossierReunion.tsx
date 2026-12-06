import { useState } from 'react';
import ActionsReunion from './ActionsReunion';
import ClotureReunion from './ClotureReunion';
import ParticipantsReunion from './ParticipantsReunion';
import PiecesReunion from './PiecesReunion';
import {
  LIBELLE_STATUT_REUNION,
  LIBELLE_TYPE_REUNION,
  dateFr,
  heureCourte,
  type Reunion,
} from './types';

type Props = {
  r: Reunion;
  peutGerer: boolean;
  onChange: () => void;
  onFermer: () => void;
};

type Section = 'compte' | 'participants' | 'actions' | 'pieces';

const SECTIONS: { id: Section; libelle: string }[] = [
  { id: 'compte', libelle: 'Compte rendu' },
  { id: 'participants', libelle: 'Participants' },
  { id: 'actions', libelle: 'Décisions et actions' },
  { id: 'pieces', libelle: 'Pièces' },
];

export default function DossierReunion({ r, peutGerer, onChange, onFermer }: Props) {
  const [section, setSection] = useState<Section>('compte');

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{r.titre}</p>
          <p className="text-xs text-slate-500">
            {r.reference} · {LIBELLE_TYPE_REUNION[r.type_reunion] ?? r.type_reunion} · {LIBELLE_STATUT_REUNION[r.statut]}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>
          {dateFr(r.date_reunion)}
          {r.heure ? ` à ${heureCourte(r.heure)}` : ''}
          {r.lieu ? ` · ${r.lieu}` : ''}
        </p>
        {r.ordre_du_jour && (
          <div>
            <p className="text-xs font-semibold text-navy-800">Ordre du jour</p>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{r.ordre_du_jour}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {SECTIONS.map((s) => (
          <button key={s.id} type="button" onClick={() => setSection(s.id)} className={styleOnglet(section === s.id)}>
            {s.libelle}
          </button>
        ))}
      </div>

      {section === 'compte' && <ClotureReunion r={r} peutGerer={peutGerer} onChange={onChange} />}
      {section === 'participants' && <ParticipantsReunion reunionId={r.id} peutGerer={peutGerer} onChange={onChange} />}
      {section === 'actions' && <ActionsReunion reunionId={r.id} peutGerer={peutGerer} onChange={onChange} />}
      {section === 'pieces' && <PiecesReunion reunionId={r.id} peutGerer={peutGerer} />}
    </section>
  );
      }
