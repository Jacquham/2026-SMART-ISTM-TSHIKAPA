import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierMemoire from '../components/memoires/DossierMemoire';
import FormulaireMemoire from '../components/memoires/FormulaireMemoire';
import ListeMemoires from '../components/memoires/ListeMemoires';
import StatsMemoires from '../components/memoires/StatsMemoires';
import { COLONNES_MEMOIRE, type Memoire } from '../components/memoires/types';

export default function Memoires() {
  const { aRole } = useAuth();
  const [liste, setListe] = useState<Memoire[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const autorise =
    aRole('sgr') || aRole('sgac') || aRole('dg') || aRole('auditeur') || aRole('chef_section') || aRole('enseignant');
  const peutGerer = aRole('sgr');

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('memoires')
      .select(COLONNES_MEMOIRE)
      .order('cree_le', { ascending: false });
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Memoire[] | null) ?? []);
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
          Cette page est réservée au secrétariat général à la recherche, au secrétariat général académique, à la
          Direction générale, aux chefs de section, aux enseignants directeurs de travaux et à l'auditeur.
        </p>
      </div>
    );
  }

  const choisi = liste.find((x) => x.id === choisiId) ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général à la recherche</p>
        <h1 className="mt-1 text-2xl font-bold text-white">TFC, mémoires et soutenances</h1>
        <p className="mt-1 text-sm text-navy-100">
          Sujets, directeurs, dépôts, jurys, soutenances et résultats.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Travaux indisponibles : vérifiez vos droits.</p>}

      <StatsMemoires version={version} />

      {choisi && (
        <DossierMemoire
          key={choisi.id}
          m={choisi}
          peutGerer={peutGerer}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouveau sujet'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireMemoire onChange={charger} />
            </div>
          )}
        </div>
      )}

      <ListeMemoires
        liste={liste}
        onChoisir={(x) => {
          setChoisiId(x.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
      }
