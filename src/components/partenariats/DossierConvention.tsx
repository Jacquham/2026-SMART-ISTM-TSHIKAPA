import ActionsConvention from './ActionsConvention';
import PiecesConvention from './PiecesConvention';
import {
  COULEUR_CATEGORIE,
  LIBELLE_CATEGORIE,
  LIBELLE_TYPE_CONVENTION,
  LIBELLE_TYPE_PARTENAIRE,
  categorieConvention,
  dateFr,
  type Convention,
  type Partenaire,
} from './types';

type Props = {
  c: Convention;
  partenaire: Partenaire | null;
  peutProposer: boolean;
  estDG: boolean;
  onChange: () => void;
  onFermer: () => void;
};

export default function DossierConvention({ c, partenaire, peutProposer, estDG, onChange, onFermer }: Props) {
  const cat = categorieConvention(c);

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{c.titre}</p>
          <p className="text-xs text-slate-500">
            {c.reference} · {LIBELLE_TYPE_CONVENTION[c.type_convention] ?? c.type_convention}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_CATEGORIE[cat]}`}>
        {LIBELLE_CATEGORIE[cat]}
      </span>

      <div className="space-y-1 text-sm text-slate-700">
        {partenaire && (
          <p>
            Partenaire : <b>{partenaire.nom}</b> ({LIBELLE_TYPE_PARTENAIRE[partenaire.type_partenaire] ?? partenaire.type_partenaire}
            {partenaire.pays ? `, ${partenaire.pays}` : ''})
          </p>
        )}
        {partenaire && (partenaire.contact_nom || partenaire.contact_email || partenaire.contact_telephone) && (
          <p className="text-xs text-slate-600">
            Contact : {[partenaire.contact_nom, partenaire.contact_email, partenaire.contact_telephone].filter(Boolean).join(' · ')}
          </p>
        )}
        <p>
          Du {dateFr(c.date_debut)} {c.date_fin ? `au ${dateFr(c.date_fin)}` : '· durée indéterminée'}
          {c.tacite ? ' · reconduction tacite' : ''}
        </p>
        {c.date_signature && <p>Signée le {dateFr(c.date_signature)}</p>}
        {c.date_resiliation && <p>Résiliée le {dateFr(c.date_resiliation)}</p>}
        {c.objet && <p className="whitespace-pre-wrap text-xs text-slate-600">{c.objet}</p>}
        {c.motif && <p className="text-xs text-slate-600">Motif : {c.motif}</p>}
        {c.statut === 'propose' && !estDG && (
          <p className="rounded-lg bg-gold-100 px-3 py-2 text-xs font-semibold text-navy-900">
            En attente de la décision de la Direction générale.
          </p>
        )}
      </div>

      <PiecesConvention conventionId={c.id} peutAjouter={peutProposer} />

      <ActionsConvention c={c} estDG={estDG} onChange={onChange} />
    </section>
  );
  }
