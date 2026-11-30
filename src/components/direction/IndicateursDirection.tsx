import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { formatMontant } from '../finances/types';
import type { Indicateurs } from './types';

function Carte({ label, valeur, accent, alerte }: { label: string; valeur: number; accent: string; alerte?: boolean }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function IndicateursDirection() {
  const [ind, setInd] = useState<Indicateurs | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;
    (async () => {
      const { data, error } = await supabase.rpc('indicateurs_direction');
      if (!actif) return;
      if (error) {
        setErreur(error.message);
        return;
      }
      setInd(data as Indicateurs);
    })();
    return () => {
      actif = false;
    };
  }, []);

  if (erreur) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
        {erreur}
      </p>
    );
  }
  if (!ind) return <p className="text-sm text-slate-500">Chargement des indicateurs…</p>;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="mb-2 text-base font-semibold text-navy-800">À traiter</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Carte label="Rapports non lus" valeur={ind.rapports_non_lus} accent="border-t-gold-500" />
          <Carte label="Affectations à valider" valeur={ind.affectations_a_valider} accent="border-t-sky-500" />
          <Carte label="Décisions commission à valider" valeur={ind.decisions_commission_a_valider} accent="border-t-green-600" />
          <Carte label="Décisions du comité en retard" valeur={ind.decisions_en_retard} accent="border-t-red-600" alerte />
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-base font-semibold text-navy-800">Vie académique</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Carte label="Étudiants" valeur={ind.etudiants_total} accent="border-t-navy-700" />
          <Carte label="Inscrits" valeur={ind.etudiants_inscrits} accent="border-t-green-600" />
          <Carte label="Dossiers préalables" valeur={ind.etudiants_prealables} accent="border-t-gold-500" />
          <Carte label="Enseignants actifs" valeur={ind.enseignants_actifs} accent="border-t-sky-500" />
          <Carte label="Cours à venir" valeur={ind.cours_a_venir} accent="border-t-gold-500" />
          <Carte label="Cours en cours" valeur={ind.cours_en_cours} accent="border-t-green-600" />
          <Carte label="Cours terminés" valeur={ind.cours_termines} accent="border-t-navy-700" />
          <Carte label="Heures validées" valeur={ind.heures_validees} accent="border-t-sky-500" />
        </div>
      </div>

      {ind.finances && (
        <div>
          <h2 className="mb-2 text-base font-semibold text-navy-800">Situation financière</h2>
          <ul className="space-y-3">
            {ind.finances.length === 0 && <li className="text-sm text-slate-500">Aucun frais enregistré.</li>}
            {ind.finances.map((f) => {
              const taux = f.exige > 0 ? Math.min(100, Math.round((Number(f.paye) / Number(f.exige)) * 100)) : 0;
              return (
                <li key={f.devise} className="card border-l-4 border-l-navy-700 p-3">
                  <p className="font-semibold text-navy-800">{f.devise}</p>
                  <p className="mt-1 text-sm text-slate-700">
                    Exigé : <b>{formatMontant(f.exige, f.devise)}</b>
                  </p>
                  <p className="text-sm text-slate-700">
                    Encaissé : <b className="text-green-700">{formatMontant(f.paye, f.devise)}</b>
                  </p>
                  <p className="text-sm text-slate-700">
                    Reste : <b className="text-red-600">{formatMontant(Number(f.exige) - Number(f.paye), f.devise)}</b>
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-navy-100">
                    <div className="h-full bg-green-600" style={{ width: `${taux}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{taux} % encaissé</p>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
      }
