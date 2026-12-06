import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import ArticlesStock from '../components/achats/ArticlesStock';
import DossierDemande from '../components/achats/DossierDemande';
import FormulaireDemande from '../components/achats/FormulaireDemande';
import FournisseursAchats from '../components/achats/FournisseursAchats';
import ListeDemandes from '../components/achats/ListeDemandes';
import StatsAchats from '../components/achats/StatsAchats';
import { COLONNES_DEMANDE, type Demande } from '../components/achats/types';

type Onglet = 'demandes' | 'stock' | 'fournisseurs';

const ONGLETS: { id: Onglet; libelle: string }[] = [
  { id: 'demandes', libelle: 'Demandes' },
  { id: 'stock', libelle: 'Articles et stock' },
  { id: 'fournisseurs', libelle: 'Fournisseurs' },
];

type LigneTotal = { demande_id: string; quantite: number; prix_estime: number };

export default function Achats() {
  const { aRole } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('demandes');
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [totaux, setTotaux] = useState<Record<string, number>>({});
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const autorise = aRole('sgad') || aRole('ab') || aRole('dg') || aRole('auditeur');
  const peutGerer = aRole('sgad');
  const peutDecider = aRole('ab');

  const charger = useCallback(async () => {
    const [d, l] = await Promise.all([
      supabase.from('demandes_achat').select(COLONNES_DEMANDE).order('cree_le', { ascending: false }),
      supabase.from('demandes_achat_lignes').select('demande_id, quantite, prix_estime'),
    ]);
    if (d.error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setDemandes((d.data as Demande[] | null) ?? []);
    const t: Record<string, number> = {};
    for (const x of (l.data ?? []) as LigneTotal[]) {
      t[x.demande_id] = (t[x.demande_id] ?? 0) + Number(x.quantite) * Number(x.prix_estime);
    }
    setTotaux(t);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (autorise) void charger();
  }, [autorise, charger]);

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée au secrétariat général administratif, à l'administrateur du budget, à la Direction
          générale et à l'auditeur.
        </p>
      </div>
    );
  }

  const choisi = demandes.find((x) => x.id === choisiId) ?? null;

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général administratif</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Achats et stocks</h1>
        <p className="mt-1 text-sm text-navy-100">
          Demandes d'achat, validation, commandes, réceptions, articles et mouvements de stock.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Achats indisponibles : vérifiez vos droits.</p>}

      <StatsAchats version={version} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ONGLETS.map((o) => (
          <button key={o.id} type="button" onClick={() => setOnglet(o.id)} className={styleOnglet(onglet === o.id)}>
            {o.libelle}
          </button>
        ))}
      </div>

      {onglet === 'demandes' && (
        <div className="space-y-6">
          {choisi && (
            <DossierDemande
              key={choisi.id}
              d={choisi}
              peutGerer={peutGerer}
              peutDecider={peutDecider}
              onChange={charger}
              onFermer={() => setChoisiId(null)}
            />
          )}

          {peutGerer && (
            <div>
              <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
                {nouveau ? 'Masquer le formulaire' : 'Nouvelle demande d’achat'}
              </button>
              {nouveau && (
                <div className="mt-3">
                  <FormulaireDemande onChange={charger} />
                </div>
              )}
            </div>
          )}

          <ListeDemandes
            liste={demandes}
            totaux={totaux}
            onChoisir={(x) => {
              setChoisiId(x.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}

      {onglet === 'stock' && <ArticlesStock peutGerer={peutGerer} version={version} onChange={charger} />}

      {onglet === 'fournisseurs' && <FournisseursAchats peutGerer={peutGerer} version={version} onChange={charger} />}
    </div>
  );
                              }
