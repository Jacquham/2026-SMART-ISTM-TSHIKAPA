import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierLabo from '../components/laboratoires/DossierLabo';
import FormulaireLabo from '../components/laboratoires/FormulaireLabo';
import ListeLabos from '../components/laboratoires/ListeLabos';
import StatsLabos from '../components/laboratoires/StatsLabos';
import { COLONNES_LABO, type Labo } from '../components/laboratoires/types';

export default function Laboratoires() {
  const { aRole } = useAuth();
  const [liste, setListe] = useState<Labo[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const autorise =
    aRole('sgad') || aRole('dg') || aRole('sgac') || aRole('chef_section') || aRole('auditeur');
  const peutGerer = aRole('sgad');

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from('labos').select(COLONNES_LABO).order('code');
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Labo[] | null) ?? []);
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
          Cette page est réservée au secrétariat général administratif, à la Direction générale, au secrétariat
          général académique, aux chefs de section et à l'auditeur.
        </p>
      </div>
    );
  }

  const choisi = liste.find((l) => l.id === choisiId) ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général administratif</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Laboratoires et équipements</h1>
        <p className="mt-1 text-sm text-navy-100">
          Laboratoires, matériel pédagogique, quantités, états et suivi des pannes.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Laboratoires indisponibles : vérifiez vos droits.</p>}

      <StatsLabos version={version} />

      {choisi && (
        <DossierLabo
          key={choisi.id}
          l={choisi}
          peutGerer={peutGerer}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouveau laboratoire'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireLabo onChange={charger} />
            </div>
          )}
        </div>
      )}

      <ListeLabos
        liste={liste}
        onChoisir={(l) => {
          setChoisiId(l.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
