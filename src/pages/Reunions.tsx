import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierReunion from '../components/reunions/DossierReunion';
import FormulaireReunion from '../components/reunions/FormulaireReunion';
import ListeReunions from '../components/reunions/ListeReunions';
import StatsReunions from '../components/reunions/StatsReunions';
import { COLONNES_REUNION, type Reunion } from '../components/reunions/types';

export default function Reunions() {
  const { aRole } = useAuth();
  const [liste, setListe] = useState<Reunion[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const autorise =
    aRole('sgad') || aRole('dg') || aRole('sgac') || aRole('sgr') || aRole('ab') || aRole('auditeur');
  const peutGerer = aRole('sgad');

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('reunions')
      .select(COLONNES_REUNION)
      .order('date_reunion', { ascending: false })
      .order('cree_le', { ascending: false });
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Reunion[] | null) ?? []);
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
          Cette page est réservée au secrétariat général administratif, à la Direction générale, aux secrétariats
          généraux académique et de la recherche, à l'administrateur du budget et à l'auditeur.
        </p>
      </div>
    );
  }

  const choisi = liste.find((r) => r.id === choisiId) ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général administratif</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Réunions et comptes rendus</h1>
        <p className="mt-1 text-sm text-navy-100">
          Réunions, participants, comptes rendus, décisions et actions à suivre.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Réunions indisponibles : vérifiez vos droits.</p>}

      <StatsReunions version={version} />

      {choisi && (
        <DossierReunion
          key={choisi.id}
          r={choisi}
          peutGerer={peutGerer}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Planifier une réunion'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireReunion onChange={charger} />
            </div>
          )}
        </div>
      )}

      <ListeReunions
        liste={liste}
        onChoisir={(r) => {
          setChoisiId(r.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
  }
