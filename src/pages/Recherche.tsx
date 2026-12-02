import { useState } from 'react';
import { useAuth } from '../lib/auth';
import Projets from '../components/recherche/Projets';
import Publications from '../components/recherche/Publications';
import TravauxFinCycle from '../components/recherche/TravauxFinCycle';

type Onglet = 'projets' | 'publications' | 'tfc';

export default function Recherche() {
  const { aRole } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('projets');

  const autorise = aRole('sgr') || aRole('sgac') || aRole('dg') || aRole('auditeur') || aRole('admin_central');
  const gererRecherche = aRole('sgr');
  const gererTfc = aRole('sgr') || aRole('sgac');

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée au secrétariat général à la recherche, au SGAC, à la Direction générale, à l'auditeur et
          à l'administrateur technique.
        </p>
      </div>
    );
  }

  const onglets: { cle: Onglet; texte: string }[] = [
    { cle: 'projets', texte: 'Projets' },
    { cle: 'publications', texte: 'Publications' },
    { cle: 'tfc', texte: 'Travaux de fin de cycle' },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général à la recherche</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Recherche scientifique</h1>
        <p className="mt-1 text-sm text-navy-100">Projets, publications et travaux de fin de cycle.</p>
      </section>

      <div className="flex gap-2">
        {onglets.map((o) => (
          <button
            key={o.cle}
            type="button"
            onClick={() => setOnglet(o.cle)}
            className={onglet === o.cle ? 'btn-primary flex-1 px-2' : 'btn-secondary flex-1 px-2'}
          >
            {o.texte}
          </button>
        ))}
      </div>

      {onglet === 'projets' && <Projets peutGerer={gererRecherche} />}
      {onglet === 'publications' && <Publications peutGerer={gererRecherche} />}
      {onglet === 'tfc' && <TravauxFinCycle peutGerer={gererTfc} />}
    </div>
  );
}
