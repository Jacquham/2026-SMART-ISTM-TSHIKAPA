import { useMemo, useState } from 'react';
import { telechargerCsv } from '../../lib/csv';
import { LIBELLE_STATUT_PERSONNEL, type Personnel } from './types';

type Props = { liste: Personnel[]; onChoisir: (p: Personnel) => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const classes = { actif: 'badge-ok', suspendu: 'badge-attente', sorti: 'badge-alerte' };

export default function ListePersonnel({ liste, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');

  const affichees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return liste.filter(
      (p) =>
        (!statut || p.statut === statut) &&
        (!q || `${p.matricule} ${p.nom} ${p.prenom} ${p.poste} ${p.service ?? ''}`.toLowerCase().includes(q)),
    );
  }, [liste, recherche, statut]);

  const exporter = () => {
    telechargerCsv(
      'personnel-administratif.csv',
      ['Matricule', 'Nom', 'Prénom', 'Poste', 'Service', 'Date d\'engagement', 'Statut'],
      affichees.map((p) => [
        p.matricule,
        p.nom,
        p.prenom,
        p.poste,
        p.service ?? '',
        p.date_engagement ?? '',
        LIBELLE_STATUT_PERSONNEL[p.statut],
      ]),
    );
  };

  return (
    <section className="space-y-3">
      <input type="search" aria-label="Rechercher" placeholder="Nom, matricule, poste, service…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} className={champ} />
      <div className="flex gap-2">
        <select aria-label="Statut" value={statut} onChange={(ev) => setStatut(ev.target.value)} className={champ}>
          <option value="">Tous les statuts</option>
          <option value="actif">Actifs</option>
          <option value="suspendu">Suspendus</option>
          <option value="sorti">Sortis</option>
        </select>
        <button type="button" onClick={exporter} disabled={affichees.length === 0} className="btn-gold shrink-0">
          Excel
        </button>
      </div>
      <ul className="space-y-2">
        {affichees.length === 0 && <li className="text-sm text-slate-500">Aucun agent trouvé.</li>}
        {affichees.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onChoisir(p)} className="card w-full p-3 text-left hover:border-navy-300">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-navy-800">
                  {p.prenom} {p.nom}
                </p>
                <span className={classes[p.statut]}>{LIBELLE_STATUT_PERSONNEL[p.statut]}</span>
              </div>
              <p className="text-xs text-slate-500">
                <span className="font-mono text-navy-700">{p.matricule}</span> · {p.poste}
                {p.service ? ` · ${p.service}` : ''}
              </p>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
                }
