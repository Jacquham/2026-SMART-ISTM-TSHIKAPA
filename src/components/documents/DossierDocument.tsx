import { useState } from 'react';
import ActionsDocument from './ActionsDocument';
import FormulaireDocument from './FormulaireDocument';
import VersionsDocument from './VersionsDocument';
import {
  LIBELLE_CATEGORIE_DOC,
  LIBELLE_CONFIDENTIALITE,
  LIBELLE_SORT,
  LIBELLE_STATUT_DOC,
  dateFr,
  type Doc,
} from './types';

type Props = {
  d: Doc;
  peutGerer: boolean;
  estDG: boolean;
  onChange: () => void;
  onFermer: () => void;
};

export default function DossierDocument({ d, peutGerer, estDG, onChange, onFermer }: Props) {
  const [edition, setEdition] = useState(false);
  const modifiable = peutGerer && d.statut === 'actif';

  if (edition && modifiable) {
    return <FormulaireDocument existant={d} onChange={onChange} onTermine={() => setEdition(false)} />;
  }

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{d.titre}</p>
          <p className="text-xs text-slate-500">
            {d.reference} · {LIBELLE_CATEGORIE_DOC[d.categorie] ?? d.categorie} · {LIBELLE_STATUT_DOC[d.statut]}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>{LIBELLE_CONFIDENTIALITE[d.confidentialite] ?? d.confidentialite}</p>
        {d.service && <p>Service : {d.service}</p>}
        {d.date_document && <p>Date du document : {dateFr(d.date_document)}</p>}
        {d.description && <p className="whitespace-pre-wrap text-xs text-slate-600">{d.description}</p>}
        {d.mots_cles && <p className="text-xs text-slate-500">Mots-clés : {d.mots_cles}</p>}
        {d.archive_le && <p>Archivé le {dateFr(d.archive_le)}</p>}
        {d.sort_final && <p>Sort final : {LIBELLE_SORT[d.sort_final] ?? d.sort_final}</p>}
        {d.echeance_conservation && <p>Échéance de conservation : {dateFr(d.echeance_conservation)}</p>}
        {d.detruit_le && (
          <p>
            Détruit le {dateFr(d.detruit_le)}
            {d.reference_pv ? ` · procès-verbal ${d.reference_pv}` : ''}
          </p>
        )}
        {d.motif && <p className="text-xs text-slate-600">Dernier motif ou observation : {d.motif}</p>}
      </div>

      {modifiable && (
        <button type="button" onClick={() => setEdition(true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
          Modifier les informations
        </button>
      )}

      <VersionsDocument d={d} peutAjouter={modifiable} onChange={onChange} />

      <ActionsDocument d={d} peutGerer={peutGerer} estDG={estDG} onChange={onChange} />
    </section>
  );
        }
