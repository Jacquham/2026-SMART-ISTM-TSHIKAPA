import { useState } from 'react';
import { useAuth } from '../lib/auth';
import CampagnesQualite from '../components/qualite/CampagnesQualite';
import IndicateursQualite from '../components/qualite/IndicateursQualite';
import PlansQualite from '../components/qualite/PlansQualite';
import StatsQualite from '../components/qualite/StatsQualite';

type Onglet = 'evaluations' | 'indicateurs' | 'plans';

const ONGLETS: { id: Onglet; libelle: string }[] = [
  { id: 'evaluations', libelle: 'Évaluations' },
  { id: 'indicateurs', libelle: 'Indicateurs' },
  { id: 'plans', libelle: "Plans d'amélioration" },
];

export default function Qualite() {
  const { aRole } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('evaluations');
  const [version, setVersion] = useState(0);

  const peutGerer = aRole('cellule_qualite');
  const autorise =
    peutGerer || aRole('dg') || aRole('sgac') || aRole('sgr') || aRole('sgad') || aRole('auditeur');

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée à la cellule qualité, à la Direction générale, aux secrétariats généraux et à
          l'auditeur.
        </p>
      </div>
    );
  }

  const rafraichir = () => setVersion((v) => v + 1);

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Cellule qualité</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Qualité institutionnelle</h1>
        <p className="mt-1 text-sm text-navy-100">
          Évaluation des enseignements et des services, indicateurs, plans d'amélioration.
        </p>
      </section>

      <StatsQualite version={version} />

      <div className="grid grid-cols-3 gap-2">
        {ONGLETS.map((o) => (
          <button key={o.id} type="button" onClick={() => setOnglet(o.id)} className={styleOnglet(onglet === o.id)}>
            {o.libelle}
          </button>
        ))}
      </div>

      {onglet === 'evaluations' && <CampagnesQualite peutGerer={peutGerer} version={version} onChange={rafraichir} />}
      {onglet === 'indicateurs' && <IndicateursQualite peutGerer={peutGerer} version={version} onChange={rafraichir} />}
      {onglet === 'plans' && <PlansQualite peutGerer={peutGerer} version={version} onChange={rafraichir} />}
    </div>
  );
}
