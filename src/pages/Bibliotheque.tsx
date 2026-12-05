import { useState } from 'react';
import { useAuth } from '../lib/auth';
import CatalogueBibliotheque from '../components/bibliotheque/CatalogueBibliotheque';
import DepotDocument from '../components/bibliotheque/DepotDocument';

export default function Bibliotheque() {
  const { aRole } = useAuth();
  const peutGerer = aRole('resp_biblio') || aRole('sgr') || aRole('sgac');
  const [depot, setDepot] = useState(false);
  const [version, setVersion] = useState(0);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">ISTM-TSHIKAPA</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Bibliothèque virtuelle</h1>
        <p className="mt-1 text-sm text-navy-100">
          Ouvrages, mémoires, cours, rapports et travaux de recherche en ligne.
        </p>
      </section>

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setDepot(!depot)} className="btn-gold w-full py-3">
            {depot ? 'Masquer le formulaire' : 'Ajouter un document'}
          </button>
          {depot && (
            <div className="mt-3">
              <DepotDocument onChange={() => setVersion((v) => v + 1)} />
            </div>
          )}
        </div>
      )}

      <CatalogueBibliotheque peutGerer={peutGerer} version={version} />
    </div>
  );
}
