import { useState } from 'react';
import { telechargerCsv } from '../../lib/csv';
import LigneCourrier from './LigneCourrier';
import { LIBELLE_SERVICE, LIBELLE_STATUT, type Courrier } from './types';

type Props = { courriers: Courrier[]; estSgad: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function ListeCourriers({ courriers, estSgad, onChange }: Props) {
  const [vue, setVue] = useState('actifs');
  const [sens, setSens] = useState('');
  const [service, setService] = useState('');
  const [recherche, setRecherche] = useState('');

  const q = recherche.trim().toLowerCase();
  const affiches = courriers.filter((c) => {
    if (vue === 'actifs' && c.statut === 'archive') return false;
    if (vue === 'archives' && c.statut !== 'archive') return false;
    if (sens && c.sens !== sens) return false;
    if (service && c.service_concerne !== service) return false;
    return !q || `${c.numero} ${c.objet} ${c.correspondant} ${c.reference_externe ?? ''}`.toLowerCase().includes(q);
  });

  const exporter = () => {
    telechargerCsv(
      'registre-du-courrier.csv',
      ['Numéro', 'Sens', 'Date', 'Correspondant', 'Objet', 'Service', 'Priorité', 'Échéance', 'Statut'],
      affiches.map((c) => [
        c.numero,
        c.sens === 'entrant' ? 'Entrant' : 'Sortant',
        c.date_courrier,
        c.correspondant,
        c.objet,
        LIBELLE_SERVICE[c.service_concerne] ?? c.service_concerne,
        c.priorite,
        c.echeance ?? '',
        LIBELLE_STATUT[c.statut],
      ]),
    );
  };

  return (
    <section className="space-y-3">
      <input type="search" aria-label="Rechercher" placeholder="Numéro, objet, correspondant…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} className={champ} />
      <div className="grid grid-cols-3 gap-2">
        <select aria-label="Vue" value={vue} onChange={(ev) => setVue(ev.target.value)} className={champ}>
          <option value="actifs">Actifs</option>
          <option value="archives">Archivés</option>
          <option value="tous">Tous</option>
        </select>
        <select aria-label="Sens" value={sens} onChange={(ev) => setSens(ev.target.value)} className={champ}>
          <option value="">Tous sens</option>
          <option value="entrant">Entrants</option>
          <option value="sortant">Sortants</option>
        </select>
        <select aria-label="Service" value={service} onChange={(ev) => setService(ev.target.value)} className={champ}>
          <option value="">Tous services</option>
          {Object.entries(LIBELLE_SERVICE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <button type="button" onClick={exporter} disabled={affiches.length === 0} className="btn-gold w-full">
        Exporter Excel ({affiches.length})
      </button>
      <ul className="space-y-3">
        {affiches.length === 0 && <li className="text-sm text-slate-500">Aucun courrier.</li>}
        {affiches.map((c) => (
          <LigneCourrier key={`${c.id}-${c.statut}-${c.note_traitement ?? ''}`} c={c} estSgad={estSgad} onChange={onChange} />
        ))}
      </ul>
    </section>
  );
       }
