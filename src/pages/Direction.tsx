import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import IndicateursDirection from '../components/direction/IndicateursDirection';
import FormulaireDecision from '../components/direction/FormulaireDecision';
import ListeDecisions from '../components/direction/ListeDecisions';
import { COLONNES_DECISION, type DecisionComite } from '../components/direction/types';

export default function Direction() {
  const { aRole } = useAuth();
  const [decisions, setDecisions] = useState<DecisionComite[]>([]);

  const autorise =
    aRole('dg') ||
    aRole('sgac') ||
    aRole('sgr') ||
    aRole('sgad') ||
    aRole('ab') ||
    aRole('admin_central') ||
    aRole('auditeur');
  const peutGerer = aRole('dg') || aRole('sgad');

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('decisions_comite')
      .select(COLONNES_DECISION)
      .order('date_decision', { ascending: false })
      .order('reference', { ascending: false });
    setDecisions((data as DecisionComite[] | null) ?? []);
  }, []);

  useEffect(() => {
    if (autorise) void charger();
  }, [autorise, charger]);

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée aux membres du comité de gestion et à l'administrateur technique.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Direction générale</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Tableau de bord de la Direction</h1>
        <p className="mt-1 text-sm text-navy-100">Vue d'ensemble de l'Institut et suivi des décisions du comité de gestion.</p>
      </section>

      <IndicateursDirection />
      {peutGerer && <FormulaireDecision onChange={charger} />}
      <ListeDecisions decisions={decisions} peutGerer={peutGerer} onChange={charger} />
    </div>
  );
        }
