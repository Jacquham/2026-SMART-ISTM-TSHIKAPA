import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DetailIncident from '../components/incidents/DetailIncident';
import FormulaireIncident from '../components/incidents/FormulaireIncident';
import ListeIncidents from '../components/incidents/ListeIncidents';
import StatsIncidents from '../components/incidents/StatsIncidents';
import { COLONNES_INCIDENT, type Incident } from '../components/incidents/types';

type Onglet = 'mes' | 'tous';

export default function Incidents() {
  const { aRole, roles, session } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('mes');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const moi = session?.user.id ?? '';
  // Tout compte du personnel peut signaler (hors compte lecteur de la bibliothèque).
  const autorise = roles.some((r) => r !== 'lecteur');
  const gestionnaire = aRole('admin_central') || aRole('sgad');
  const general = gestionnaire || aRole('dg') || aRole('auditeur');

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('incidents')
      .select(COLONNES_INCIDENT)
      .order('cree_le', { ascending: false })
      .limit(1000);
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setIncidents((data as Incident[] | null) ?? []);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (autorise) void charger();
  }, [autorise, charger]);

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">Cette page est réservée au personnel de l'Institut.</p>
      </div>
    );
  }

  const mes = incidents.filter((x) => x.signale_par === moi);
  const choisi = incidents.find((x) => x.id === choisiId) ?? null;

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  const ouvrir = (x: Incident) => {
    setChoisiId(x.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Outils transversaux</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Incidents et assistance</h1>
        <p className="mt-1 text-sm text-navy-100">
          Signalez un problème, suivez son traitement et confirmez sa résolution.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Incidents indisponibles : vérifiez vos droits.</p>}

      <StatsIncidents version={version} general={general} />

      {general && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setOnglet('mes')} className={styleOnglet(onglet === 'mes')}>
            Mes signalements
          </button>
          <button type="button" onClick={() => setOnglet('tous')} className={styleOnglet(onglet === 'tous')}>
            {gestionnaire ? 'Tous les incidents' : 'Suivi général'}
          </button>
        </div>
      )}

      {choisi && (
        <DetailIncident
          key={choisi.id}
          i={choisi}
          moi={moi}
          gestionnaire={gestionnaire}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {onglet === 'mes' && (
        <div className="space-y-6">
          <div>
            <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
              {nouveau ? 'Masquer le formulaire' : 'Signaler un incident'}
            </button>
            {nouveau && (
              <div className="mt-3">
                <FormulaireIncident onChange={charger} />
              </div>
            )}
          </div>
          <ListeIncidents liste={mes} montrerAuteur={false} onChoisir={ouvrir} />
        </div>
      )}

      {onglet === 'tous' && general && <ListeIncidents liste={incidents} montrerAuteur onChoisir={ouvrir} />}
    </div>
  );
}
