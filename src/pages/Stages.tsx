import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierAffectation from '../components/stages/DossierAffectation';
import FormulaireAffectation from '../components/stages/FormulaireAffectation';
import ListeAffectations from '../components/stages/ListeAffectations';
import LieuxStage from '../components/stages/LieuxStage';
import StatsStages from '../components/stages/StatsStages';
import { COLONNES_AFFECTATION, COLONNES_LIEU, type Affectation, type Lieu } from '../components/stages/types';

type Onglet = 'affectations' | 'lieux';

export default function Stages() {
  const { aRole } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('affectations');
  const [lieux, setLieux] = useState<Lieu[]>([]);
  const [affectations, setAffectations] = useState<Affectation[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const autorise =
    aRole('resp_stages') || aRole('sgac') || aRole('dg') || aRole('auditeur') || aRole('chef_section');
  const peutGerer = aRole('resp_stages');

  const charger = useCallback(async () => {
    const [l, a] = await Promise.all([
      supabase.from('stage_lieux').select(COLONNES_LIEU).order('nom'),
      supabase.from('stage_affectations').select(COLONNES_AFFECTATION).order('date_debut', { ascending: false }),
    ]);
    if (l.error || a.error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setLieux((l.data as Lieu[] | null) ?? []);
    setAffectations((a.data as Affectation[] | null) ?? []);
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
          Cette page est réservée au responsable des stages, au secrétariat général académique, à la Direction
          générale, aux chefs de section et à l'auditeur.
        </p>
      </div>
    );
  }

  const nomLieu = (id: string): string => lieux.find((x) => x.id === id)?.nom ?? 'Lieu de stage';
  const choisi = affectations.find((x) => x.id === choisiId) ?? null;

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général académique</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Stages cliniques</h1>
        <p className="mt-1 text-sm text-navy-100">
          Lieux de stage, conventions, affectations, encadrement et évaluation des étudiants.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Stages indisponibles : vérifiez vos droits.</p>}

      <StatsStages version={version} />

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setOnglet('affectations')} className={styleOnglet(onglet === 'affectations')}>
          Affectations
        </button>
        <button type="button" onClick={() => setOnglet('lieux')} className={styleOnglet(onglet === 'lieux')}>
          Lieux et conventions
        </button>
      </div>

      {onglet === 'affectations' && (
        <div className="space-y-6">
          {choisi && (
            <DossierAffectation
              key={choisi.id}
              a={choisi}
              lieu={lieux.find((x) => x.id === choisi.lieu_id) ?? null}
              peutGerer={peutGerer}
              onChange={charger}
              onFermer={() => setChoisiId(null)}
            />
          )}

          {peutGerer && (
            <div>
              <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
                {nouveau ? 'Masquer le formulaire' : 'Nouvelle affectation de stage'}
              </button>
              {nouveau && (
                <div className="mt-3">
                  <FormulaireAffectation lieux={lieux} onChange={charger} />
                </div>
              )}
            </div>
          )}

          <ListeAffectations
            liste={affectations}
            nomLieu={nomLieu}
            onChoisir={(x) => {
              setChoisiId(x.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}

      {onglet === 'lieux' && <LieuxStage liste={lieux} peutGerer={peutGerer} onChange={charger} />}
    </div>
  );
    }
