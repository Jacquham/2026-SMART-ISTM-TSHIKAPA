import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import ActionsMemoire from './ActionsMemoire';
import SoutenanceMemoire from './SoutenanceMemoire';
import {
  LIBELLE_ROLE_JURY,
  LIBELLE_STATUT_MEMOIRE,
  LIBELLE_TYPE_TRAVAIL,
  dateFr,
  heureCourte,
  type Memoire,
  type MembreJury,
} from './types';

type Props = {
  m: Memoire;
  peutGerer: boolean;
  onChange: () => void;
  onFermer: () => void;
};

export default function DossierMemoire({ m, peutGerer, onChange, onFermer }: Props) {
  const [jury, setJury] = useState<MembreJury[]>([]);

  useEffect(() => {
    let actif = true;
    supabase
      .from('memoire_jury')
      .select('id, nom, role')
      .eq('memoire_id', m.id)
      .then(({ data }) => {
        if (actif) setJury((data ?? []) as MembreJury[]);
      });
    return () => {
      actif = false;
    };
  }, [m.id, m.statut, m.date_soutenance]);

  const ordre = { president: 0, rapporteur: 1, membre: 2 } as Record<string, number>;
  const juryTrie = [...jury].sort((a, b) => (ordre[a.role] ?? 3) - (ordre[b.role] ?? 3));
  const planifiable = peutGerer && (m.statut === 'depose' || m.statut === 'soutenance_planifiee');

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{m.titre}</p>
          <p className="text-xs text-slate-500">
            {m.reference} · {LIBELLE_TYPE_TRAVAIL[m.type_travail] ?? m.type_travail} · {LIBELLE_STATUT_MEMOIRE[m.statut]}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p className="font-semibold text-navy-800">{m.etudiant_nom}</p>
        <p className="text-xs text-slate-500">
          {[m.etudiant_matricule, m.promotion, m.section_code, m.annee_academique].filter(Boolean).join(' · ')}
        </p>
        {m.directeur_nom && <p>Directeur : {m.directeur_nom}</p>}
        {m.resume && <p className="whitespace-pre-wrap text-xs text-slate-600">{m.resume}</p>}
        {m.date_depot && <p>Déposé le {dateFr(m.date_depot)}</p>}
        {m.date_soutenance && (
          <p>
            Soutenance le {dateFr(m.date_soutenance)}
            {m.heure ? ` à ${heureCourte(m.heure)}` : ''}
            {m.lieu ? ` · ${m.lieu}` : ''}
          </p>
        )}
        {m.motif && <p className="text-xs text-slate-600">Motif : {m.motif}</p>}
      </div>

      {juryTrie.length > 0 && (
        <div className="space-y-1 rounded-lg border border-slate-200 p-3">
          <p className="text-sm font-semibold text-navy-800">Jury</p>
          {juryTrie.map((j) => (
            <p key={j.id} className="text-xs text-slate-700">
              {LIBELLE_ROLE_JURY[j.role] ?? j.role} : {j.nom}
            </p>
          ))}
        </div>
      )}

      {m.statut === 'soutenu' && (
        <div className="space-y-1 rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
          <p className="font-semibold text-navy-800">Résultat de la soutenance</p>
          <p>Note : {m.note !== null ? `${m.note} / 20` : 'non renseignée'}</p>
          <p className={m.decision === 'admis' ? 'font-semibold text-green-700' : 'font-semibold text-red-700'}>
            {m.decision === 'admis' ? 'Admis' : 'Ajourné'}
          </p>
          {m.observations && <p className="whitespace-pre-wrap text-xs text-slate-600">{m.observations}</p>}
        </div>
      )}

      {planifiable && <SoutenanceMemoire key={`${m.id}-${m.statut}-${jury.length}`} m={m} jury={juryTrie} onChange={onChange} />}

      <ActionsMemoire m={m} peutGerer={peutGerer} onChange={onChange} />
    </section>
  );
      }
