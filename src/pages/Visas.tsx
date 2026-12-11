import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DetailVisa from '../components/visas/DetailVisa';
import FormulaireVisa from '../components/visas/FormulaireVisa';
import ListeVisas from '../components/visas/ListeVisas';
import StatsVisas from '../components/visas/StatsVisas';
import { COLONNES_VISA, type Visa } from '../components/visas/types';

export default function Visas() {
  const { aRole, roles, session } = useAuth();
  const [visas, setVisas] = useState<Visa[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const moi = session?.user.id ?? '';
  // Tout compte du personnel peut ouvrir la page (hors compte lecteur de la bibliothèque).
  const autorise = roles.some((r) => r !== 'lecteur');
  const estDG = aRole('dg');
  const general = estDG || aRole('auditeur');
  const peutDemander = !general;

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('visas')
      .select(COLONNES_VISA)
      .order('cree_le', { ascending: false })
      .limit(1000);
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setVisas((data as Visa[] | null) ?? []);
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

  const choisi = visas.find((x) => x.id === choisiId) ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Direction générale</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Visas et validations</h1>
        <p className="mt-1 text-sm text-navy-100">
          {general
            ? 'Demandes de visa déposées auprès de la Direction générale, décisions et historique.'
            : 'Soumettez un document à la Direction générale et suivez sa décision.'}
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Demandes indisponibles : vérifiez vos droits.</p>}

      <StatsVisas version={version} general={general} />

      {choisi && (
        <DetailVisa
          key={choisi.id}
          v={choisi}
          moi={moi}
          estDG={estDG}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {peutDemander && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Demander un visa'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireVisa onChange={charger} />
            </div>
          )}
        </div>
      )}

      <ListeVisas
        liste={visas}
        estDG={estDG}
        general={general}
        onChoisir={(x) => {
          setChoisiId(x.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
    }
