import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DepensesBudget from '../components/budget/DepensesBudget';
import EngagementsBudget from '../components/budget/EngagementsBudget';
import RapportFinancier from '../components/budget/RapportFinancier';
import SituationBudget from '../components/budget/SituationBudget';
import { anneeCourante, type LigneSituation } from '../components/budget/types';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

type Onglet = 'situation' | 'engagements' | 'depenses' | 'rapport';

const ONGLETS: { id: Onglet; libelle: string }[] = [
  { id: 'situation', libelle: 'Situation' },
  { id: 'engagements', libelle: 'Engagements' },
  { id: 'depenses', libelle: 'Dépenses' },
  { id: 'rapport', libelle: 'Rapport' },
];

export default function Budget() {
  const { aRole } = useAuth();
  const [annee, setAnnee] = useState(anneeCourante());
  const [lignes, setLignes] = useState<LigneSituation[]>([]);
  const [onglet, setOnglet] = useState<Onglet>('situation');
  const [erreur, setErreur] = useState(false);

  const autorise = aRole('ab') || aRole('dg') || aRole('auditeur');
  const peutGerer = aRole('ab');
  const peutDecider = aRole('dg');

  const charger = useCallback(async () => {
    const { data, error } = await supabase.rpc('situation_budget', { p_annee: annee });
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setLignes((data as LigneSituation[] | null) ?? []);
  }, [annee]);

  useEffect(() => {
    if (autorise) void charger();
  }, [autorise, charger]);

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée à l'administrateur du budget, à la Direction générale et à l'auditeur.
        </p>
      </div>
    );
  }

  const annees = [anneeCourante() - 1, anneeCourante(), anneeCourante() + 1];

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Administrateur du budget</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Budget et engagements</h1>
        <p className="mt-1 text-sm text-navy-100">
          Lignes budgétaires, engagements, dépenses, justificatifs et rapport financier.
        </p>
      </section>

      <label className="block text-sm text-slate-600">
        Année budgétaire
        <select value={annee} onChange={(ev) => setAnnee(Number(ev.target.value))} className={`${champ} mt-1`}>
          {annees.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>

      {erreur && <p className="text-sm text-red-700">Situation indisponible : vérifiez vos droits.</p>}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ONGLETS.map((o) => (
          <button key={o.id} type="button" onClick={() => setOnglet(o.id)} className={styleOnglet(onglet === o.id)}>
            {o.libelle}
          </button>
        ))}
      </div>

      {onglet === 'situation' && (
        <SituationBudget annee={annee} lignes={lignes} peutGerer={peutGerer} onChange={charger} />
      )}
      {onglet === 'engagements' && (
        <EngagementsBudget lignes={lignes} peutProposer={peutGerer} peutDecider={peutDecider} onChange={charger} />
      )}
      {onglet === 'depenses' && <DepensesBudget annee={annee} peutPayer={peutGerer} />}
      {onglet === 'rapport' && <RapportFinancier annee={annee} />}
    </div>
  );
}
