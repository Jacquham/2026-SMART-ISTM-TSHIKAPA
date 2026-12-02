import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { telechargerCsv } from '../../lib/csv';
import FormulaireTfc from './FormulaireTfc';
import LigneTfc from './LigneTfc';
import { LIBELLE_TFC, type Tfc } from './types';

export default function TravauxFinCycle({ peutGerer }: { peutGerer: boolean }) {
  const [liste, setListe] = useState<Tfc[]>([]);
  const [statut, setStatut] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.rpc('liste_tfc', { p_annee: null });
    if (error) {
      setErreur(error.message);
      return;
    }
    setErreur(null);
    setListe((data as Tfc[] | null) ?? []);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const affichees = liste.filter((t) => !statut || t.statut === statut);

  const exporter = () => {
    telechargerCsv(
      'travaux-de-fin-de-cycle.csv',
      ['Référence', 'Étudiant', 'Matricule', 'Sujet', 'Encadreur', 'Année', 'Statut', 'Date de soutenance', 'Jury'],
      affichees.map((t) => [
        t.reference,
        t.etudiant_nom,
        t.matricule,
        t.sujet,
        t.encadreur_nom ?? '',
        t.annee_academique,
        LIBELLE_TFC[t.statut],
        t.date_soutenance ?? '',
        t.jury ?? '',
      ]),
    );
  };

  return (
    <section className="space-y-4">
      {peutGerer && <FormulaireTfc onChange={charger} />}

      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}

      <div className="flex gap-2">
        <select
          aria-label="Filtrer par statut"
          value={statut}
          onChange={(ev) => setStatut(ev.target.value)}
          className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900"
        >
          <option value="">Tous les statuts</option>
          <option value="sujet_propose">Sujet proposé</option>
          <option value="en_cours">En cours</option>
          <option value="depose">Déposé</option>
          <option value="soutenu">Soutenu</option>
        </select>
        <button type="button" onClick={exporter} disabled={affichees.length === 0} className="btn-gold shrink-0">
          Excel
        </button>
      </div>

      <ul className="space-y-3">
        {affichees.length === 0 && !erreur && <li className="text-sm text-slate-500">Aucun travail de fin de cycle.</li>}
        {affichees.map((t) => (
          <LigneTfc key={`${t.id}-${t.statut}-${t.date_soutenance ?? ''}-${t.jury ?? ''}`} t={t} peutGerer={peutGerer} onChange={charger} />
        ))}
      </ul>
    </section>
  );
    }
