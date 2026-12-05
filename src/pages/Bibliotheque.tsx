import { useState } from 'react';
import { useAuth } from '../lib/auth';
import AbonnesBiblio from '../components/bibliotheque/AbonnesBiblio';
import CatalogueBibliotheque from '../components/bibliotheque/CatalogueBibliotheque';
import CatalogueOuvrages from '../components/bibliotheque/CatalogueOuvrages';
import DepotDocument from '../components/bibliotheque/DepotDocument';
import PretsBiblio from '../components/bibliotheque/PretsBiblio';

type Onglet = 'documents' | 'catalogue' | 'prets' | 'abonnes';

export default function Bibliotheque() {
  const { aRole } = useAuth();

  // Documents numériques : responsable de la bibliothèque, SGR et SGAC.
  const peutGererDocuments = aRole('resp_biblio') || aRole('sgr') || aRole('sgac');
  // Catalogue physique, prêts et abonnés : responsable de la bibliothèque.
  const peutGererPrets = aRole('resp_biblio');
  // Prêts et abonnés visibles par ces rôles.
  const voitPrets =
    aRole('resp_biblio') || aRole('dg') || aRole('sgac') || aRole('sgr') || aRole('auditeur');

  const [onglet, setOnglet] = useState<Onglet>('documents');
  const [depot, setDepot] = useState(false);
  const [version, setVersion] = useState(0);
  const rafraichir = () => setVersion((v) => v + 1);

  const onglets: { id: Onglet; libelle: string }[] = [
    { id: 'documents', libelle: 'Documents numériques' },
    { id: 'catalogue', libelle: 'Catalogue' },
    ...(voitPrets
      ? ([
          { id: 'prets', libelle: 'Prêts' },
          { id: 'abonnes', libelle: 'Abonnés' },
        ] as { id: Onglet; libelle: string }[])
      : []),
  ];

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">ISTM-TSHIKAPA</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Bibliothèque</h1>
        <p className="mt-1 text-sm text-navy-100">
          Documents numériques, catalogue des ouvrages, prêts et abonnés.
        </p>
      </section>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {onglets.map((o) => (
          <button key={o.id} type="button" onClick={() => setOnglet(o.id)} className={styleOnglet(onglet === o.id)}>
            {o.libelle}
          </button>
        ))}
      </div>

      {onglet === 'documents' && (
        <div className="space-y-6">
          {peutGererDocuments && (
            <div>
              <button type="button" onClick={() => setDepot(!depot)} className="btn-gold w-full py-3">
                {depot ? 'Masquer le formulaire' : 'Ajouter un document'}
              </button>
              {depot && (
                <div className="mt-3">
                  <DepotDocument onChange={rafraichir} />
                </div>
              )}
            </div>
          )}
          <CatalogueBibliotheque peutGerer={peutGererDocuments} version={version} />
        </div>
      )}

      {onglet === 'catalogue' && (
        <CatalogueOuvrages peutGerer={peutGererPrets} version={version} onChange={rafraichir} />
      )}

      {onglet === 'prets' && voitPrets && (
        <PretsBiblio peutGerer={peutGererPrets} version={version} onChange={rafraichir} />
      )}

      {onglet === 'abonnes' && voitPrets && (
        <AbonnesBiblio peutGerer={peutGererPrets} version={version} onChange={rafraichir} />
      )}
    </div>
  );
      }
