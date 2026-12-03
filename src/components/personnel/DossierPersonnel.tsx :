import CongesPersonnel from './CongesPersonnel';
import MouvementsPersonnel from './MouvementsPersonnel';
import PiecesPersonnel from './PiecesPersonnel';
import { LIBELLE_STATUT_PERSONNEL, type Personnel } from './types';

type Props = {
  p: Personnel;
  peutGerer: boolean;
  peutDecider: boolean;
  onChange: () => void;
  onFermer: () => void;
};

const date = (d: string | null): string => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');

export default function DossierPersonnel({ p, peutGerer, peutDecider, onChange, onFermer }: Props) {
  const lignes: [string, string][] = [
    ['Poste', p.poste],
    ['Service', p.service ?? '—'],
    ['Engagé le', date(p.date_engagement)],
    ['Sexe', p.sexe === 'M' ? 'Masculin' : p.sexe === 'F' ? 'Féminin' : '—'],
    ['Né(e) le', `${date(p.date_naissance)} à ${p.lieu_naissance ?? '—'}`],
    ['Téléphone', p.telephone ?? '—'],
    ['Adresse e-mail', p.email ?? '—'],
    ['Adresse', p.adresse ?? '—'],
  ];

  return (
    <section className="card border-l-4 border-l-navy-700 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-800">
            {p.prenom} {p.nom}
          </h2>
          <p className="font-mono text-sm text-navy-700">{p.matricule}</p>
          <p className="text-xs text-slate-500">Statut : {LIBELLE_STATUT_PERSONNEL[p.statut]}</p>
        </div>
        <button type="button" onClick={onFermer} className="btn-secondary shrink-0">
          Fermer
        </button>
      </div>

      <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2">
        {lignes.map(([titre, valeur]) => (
          <div key={titre}>
            <dt className="text-xs text-slate-500">{titre}</dt>
            <dd className="break-words text-sm text-slate-800">{valeur}</dd>
          </div>
        ))}
      </dl>

      <MouvementsPersonnel personnelId={p.id} peutGerer={peutGerer} onChange={onChange} />
      <CongesPersonnel personnelId={p.id} peutGerer={peutGerer} peutDecider={peutDecider} onChange={onChange} />
      <PiecesPersonnel personnelId={p.id} peutGerer={peutGerer} />
    </section>
  );
}
