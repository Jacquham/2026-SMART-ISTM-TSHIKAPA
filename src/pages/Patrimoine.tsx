import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierBien from '../components/patrimoine/DossierBien';
import FormulaireBien from '../components/patrimoine/FormulaireBien';
import ListeBiens from '../components/patrimoine/ListeBiens';
import StatsPatrimoine from '../components/patrimoine/StatsPatrimoine';
import { COLONNES_BIEN, type Bien } from '../components/patrimoine/types';

export default function Patrimoine() {
  const { aRole } = useAuth();
  const [liste, setListe] = useState<Bien[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const autorise = aRole('sgad') || aRole('dg') || aRole('ab') || aRole('auditeur');
  const peutGerer = aRole('sgad');

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('biens')
      .select(COLONNES_BIEN)
      .order('numero_inventaire', { ascending: false });
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Bien[] | null) ?? []);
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
          Cette page est réservée au secrétariat général administratif, à la Direction générale, à l'administrateur du
          budget et à l'auditeur.
        </p>
      </div>
    );
  }

  const choisi = liste.find((b) => b.id === choisiId) ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général administratif</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Patrimoine et infrastructures</h1>
        <p className="mt-1 text-sm text-navy-100">
          Inventaire des biens, affectations, entretiens, photos et factures.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Inventaire indisponible : vérifiez vos droits.</p>}

      <StatsPatrimoine version={version} />

      {choisi && (
        <DossierBien
          key={choisi.id}
          b={choisi}
          peutGerer={peutGerer}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Enregistrer un bien'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireBien onChange={charger} />
            </div>
          )}
        </div>
      )}

      <ListeBiens
        liste={liste}
        onChoisir={(b) => {
          setChoisiId(b.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
  }
