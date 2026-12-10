import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierConvention from '../components/partenariats/DossierConvention';
import FormulaireConvention from '../components/partenariats/FormulaireConvention';
import ListeConventions from '../components/partenariats/ListeConventions';
import PartenairesConv from '../components/partenariats/PartenairesConv';
import StatsConventions from '../components/partenariats/StatsConventions';
import {
  COLONNES_CONVENTION,
  COLONNES_PARTENAIRE,
  type Convention,
  type Partenaire,
} from '../components/partenariats/types';

type Onglet = 'conventions' | 'partenaires';

export default function Partenariats() {
  const { aRole } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('conventions');
  const [partenaires, setPartenaires] = useState<Partenaire[]>([]);
  const [conventions, setConventions] = useState<Convention[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const autorise =
    aRole('dg') || aRole('sgr') || aRole('sgac') || aRole('sgad') || aRole('ab') || aRole('auditeur');
  const estDG = aRole('dg');
  const peutProposer = aRole('dg') || aRole('sgr') || aRole('sgac') || aRole('sgad');

  const charger = useCallback(async () => {
    const [p, c] = await Promise.all([
      supabase.from('partenaires').select(COLONNES_PARTENAIRE).order('nom'),
      supabase.from('conventions').select(COLONNES_CONVENTION).order('cree_le', { ascending: false }),
    ]);
    if (p.error || c.error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setPartenaires((p.data as Partenaire[] | null) ?? []);
    setConventions((c.data as Convention[] | null) ?? []);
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
          Cette page est réservée à la Direction générale, aux secrétariats généraux, à l'administrateur du budget et
          à l'auditeur.
        </p>
      </div>
    );
  }

  const nomPartenaire = (id: string): string => partenaires.find((x) => x.id === id)?.nom ?? 'Partenaire';
  const choisi = conventions.find((x) => x.id === choisiId) ?? null;

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Direction générale</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Partenariats et conventions</h1>
        <p className="mt-1 text-sm text-navy-100">
          Partenaires, conventions, signatures, échéances, renouvellements et pièces.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Partenariats indisponibles : vérifiez vos droits.</p>}

      <StatsConventions version={version} />

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setOnglet('conventions')} className={styleOnglet(onglet === 'conventions')}>
          Conventions
        </button>
        <button type="button" onClick={() => setOnglet('partenaires')} className={styleOnglet(onglet === 'partenaires')}>
          Partenaires
        </button>
      </div>

      {onglet === 'conventions' && (
        <div className="space-y-6">
          {choisi && (
            <DossierConvention
              key={choisi.id}
              c={choisi}
              partenaire={partenaires.find((x) => x.id === choisi.partenaire_id) ?? null}
              peutProposer={peutProposer}
              estDG={estDG}
              onChange={charger}
              onFermer={() => setChoisiId(null)}
            />
          )}

          {peutProposer && (
            <div>
              <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
                {nouveau ? 'Masquer le formulaire' : 'Proposer une convention'}
              </button>
              {nouveau && (
                <div className="mt-3">
                  <FormulaireConvention partenaires={partenaires} onChange={charger} />
                </div>
              )}
            </div>
          )}

          <ListeConventions
            liste={conventions}
            nomPartenaire={nomPartenaire}
            onChoisir={(x) => {
              setChoisiId(x.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}

      {onglet === 'partenaires' && <PartenairesConv liste={partenaires} peutGerer={peutProposer} onChange={charger} />}
    </div>
  );
                   }
