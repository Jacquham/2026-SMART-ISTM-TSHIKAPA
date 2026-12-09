import ActionsAffectation from './ActionsAffectation';
import { LIBELLE_STATUT_STAGE, LIBELLE_TYPE_LIEU, dateFr, type Affectation, type Lieu } from './types';

type Props = {
  a: Affectation;
  lieu: Lieu | null;
  peutGerer: boolean;
  onChange: () => void;
  onFermer: () => void;
};

export default function DossierAffectation({ a, lieu, peutGerer, onChange, onFermer }: Props) {
  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{a.etudiant_nom}</p>
          <p className="text-xs text-slate-500">
            {[a.reference, a.etudiant_matricule, a.promotion, a.section_code].filter(Boolean).join(' · ')}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p className="font-semibold text-navy-800">{LIBELLE_STATUT_STAGE[a.statut]}</p>
        <p>
          Lieu : {lieu ? lieu.nom : 'Lieu'}
          {lieu?.ville ? ` (${lieu.ville})` : ''}
          {lieu ? ` · ${LIBELLE_TYPE_LIEU[lieu.type_lieu] ?? lieu.type_lieu}` : ''}
        </p>
        {a.service && <p>Service : {a.service}</p>}
        <p>
          Du {dateFr(a.date_debut)} au {dateFr(a.date_fin)}
        </p>
        {a.encadreur_nom && <p>Encadreur : {a.encadreur_nom}</p>}
        {lieu && (lieu.contact || lieu.telephone) && (
          <p className="text-xs text-slate-600">Contact : {[lieu.contact, lieu.telephone].filter(Boolean).join(' · ')}</p>
        )}
        {a.motif_annulation && <p className="text-xs text-slate-600">Motif de l'annulation : {a.motif_annulation}</p>}
      </div>

      {a.statut === 'termine' && (
        <div className="space-y-1 rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
          <p className="font-semibold text-navy-800">Évaluation</p>
          <p>Note : {a.note !== null ? `${a.note} / 20` : 'non renseignée'}</p>
          <p>Rapport de stage : {a.rapport_remis ? 'remis' : 'non remis'}</p>
          <p className={a.valide ? 'font-semibold text-green-700' : 'font-semibold text-red-700'}>
            {a.valide ? 'Stage validé' : 'Stage non validé'}
          </p>
          {a.appreciation && <p className="whitespace-pre-wrap text-xs text-slate-600">{a.appreciation}</p>}
        </div>
      )}

      <ActionsAffectation a={a} peutGerer={peutGerer} onChange={onChange} />
    </section>
  );
            }
