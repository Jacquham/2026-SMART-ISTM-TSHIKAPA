import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import FormulaireCourrier from '../components/courrier/FormulaireCourrier';
import ListeCourriers from '../components/courrier/ListeCourriers';
import StatsCourrier from '../components/courrier/StatsCourrier';
import { COLONNES_COURRIER, type Courrier as CourrierType } from '../components/courrier/types';

export default function Courrier() {
  const { aRole } = useAuth();
  const [courriers, setCourriers] = useState<CourrierType[]>([]);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);

  const autorise =
    aRole('sgad') || aRole('dg') || aRole('auditeur') || aRole('sgac') || aRole('sgr') || aRole('ab');
  const estSgad = aRole('sgad');

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('courriers')
      .select(COLONNES_COURRIER)
      .order('date_courrier', { ascending: false })
      .order('numero', { ascending: false });
    setCourriers((data as CourrierType[] | null) ?? []);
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
          Cette page est réservée au secrétariat général administratif et aux services destinataires du courrier.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général administratif</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Courrier et archives</h1>
        <p className="mt-1 text-sm text-navy-100">Registre, suivi du traitement et archivage.</p>
      </section>

      <StatsCourrier version={version} />

      {estSgad && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Enregistrer un courrier'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireCourrier onChange={charger} />
            </div>
          )}
        </div>
      )}

      <ListeCourriers courriers={courriers} estSgad={estSgad} onChange={charger} />
    </div>
  );
        }
