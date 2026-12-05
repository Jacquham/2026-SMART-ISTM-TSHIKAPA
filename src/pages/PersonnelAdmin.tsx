import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierPersonnel from '../components/personnel/DossierPersonnel';
import FormulairePersonnel from '../components/personnel/FormulairePersonnel';
import ListePersonnel from '../components/personnel/ListePersonnel';
import PaiePersonnel from '../components/personnel/PaiePersonnel';
import PointagePersonnel from '../components/personnel/PointagePersonnel';
import StatsParService from '../components/personnel/StatsParService';
import StatsPersonnel from '../components/personnel/StatsPersonnel';
import { COLONNES_PERSONNEL, type Personnel } from '../components/personnel/types';

export default function PersonnelAdmin() {
  const { aRole } = useAuth();
  const [liste, setListe] = useState<Personnel[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [paie, setPaie] = useState(false);
  const [pointage, setPointage] = useState(false);
  const [parService, setParService] = useState(false);
  const [version, setVersion] = useState(0);

  const autorise = aRole('sgad') || aRole('gest_rh') || aRole('dg') || aRole('auditeur');
  const peutGerer = aRole('sgad') || aRole('gest_rh');
  const peutDecider = aRole('sgad');

  const charger = useCallback(async () => {
    const { data } = await supabase.from('personnel_admin').select(COLONNES_PERSONNEL).order('nom');
    setListe((data as Personnel[] | null) ?? []);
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
          Cette page est réservée au secrétariat général administratif, au gestionnaire des ressources humaines, à la
          Direction générale et à l'auditeur.
        </p>
      </div>
    );
  }

  const choisi = liste.find((p) => p.id === choisiId) ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général administratif</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Personnel administratif et technique</h1>
        <p className="mt-1 text-sm text-navy-100">
          Dossiers, mouvements, congés, absences, pointage, pièces et paie.
        </p>
      </section>

      <StatsPersonnel version={version} />

      <div>
        <button
          type="button"
          onClick={() => setParService(!parService)}
          className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700"
        >
          {parService ? 'Masquer les statistiques par service' : 'Statistiques par service'}
        </button>
        {parService && (
          <div className="mt-3">
            <StatsParService version={version} />
          </div>
        )}
      </div>

      {choisi && (
        <DossierPersonnel
          key={choisi.id}
          p={choisi}
          peutGerer={peutGerer}
          peutDecider={peutDecider}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouveau dossier du personnel'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulairePersonnel onChange={charger} />
            </div>
          )}
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={() => setPointage(!pointage)}
          className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700"
        >
          {pointage ? 'Masquer le pointage quotidien' : 'Pointage quotidien'}
        </button>
        {pointage && (
          <div className="mt-3">
            <PointagePersonnel />
          </div>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setPaie(!paie)}
          className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700"
        >
          {paie ? 'Masquer les fiches de paie' : 'Fiches de paie'}
        </button>
        {paie && (
          <div className="mt-3">
            <PaiePersonnel />
          </div>
        )}
      </div>

      <ListePersonnel
        liste={liste}
        onChoisir={(p) => {
          setChoisiId(p.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
      }
