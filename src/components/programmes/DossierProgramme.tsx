import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import SupportsUe from './SupportsUe';
import UeProgramme from './UeProgramme';
import ImportMaquette from './ImportMaquette';
import {
  COLONNES_UE,
  LIBELLE_GRADE,
  LIBELLE_STATUT_PROGRAMME,
  dateFr,
} from './types';
import type { Programme, SectionCourte, StatutProgramme, UniteEnseignement } from './types';

type Props = {
  programme: Programme;
  section: SectionCourte | undefined;
  estSgac: boolean;
  onRetour: () => void;
  onChange: () => void;
};

function BlocSupports({ ue, estSgac }: { ue: UniteEnseignement; estSgac: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <li className="py-2">
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="text-sm font-medium text-slate-800">
          {ue.code} : {ue.intitule}
        </span>
        <span className="shrink-0 text-xs text-slate-500">{ouvert ? 'Masquer' : 'Supports'}</span>
      </button>
      {ouvert && (
        <div className="mt-2">
          <SupportsUe ue={ue} estSgac={estSgac} />
        </div>
      )}
    </li>
  );
}

export default function DossierProgramme({ programme, section, estSgac, onRetour, onChange }: Props) {
  const [ues, setUes] = useState<UniteEnseignement[]>([]);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [versionAffichage, setVersionAffichage] = useState(0);

  const chargerUes = useCallback(async () => {
    const { data, error } = await supabase
      .from('programme_ue')
      .select(COLONNES_UE)
      .eq('programme_id', programme.id)
      .eq('actif', true)
      .order('semestre')
      .order('code');
    if (!error) setUes((data ?? []) as UniteEnseignement[]);
  }, [programme.id]);

  useEffect(() => {
    chargerUes();
  }, [chargerUes]);

  const changerStatut = async (statut: StatutProgramme, confirmation: string) => {
    if (!window.confirm(confirmation)) return;
    setErreur(null);

    if (statut === 'valide') {
      const { data: donneesUe, error: erreurUe } = await supabase
        .from('programme_ue')
        .select('id, semestre, credits, heures_cm, heures_td, heures_tp, heures_tpe')
        .eq('programme_id', programme.id)
        .eq('actif', true);
      if (erreurUe) {
        setErreur('Vérification des UE impossible : ' + erreurUe.message);
        return;
      }
      const uesControlees = donneesUe ?? [];
      for (let semestre = 1; semestre <= programme.duree_semestres; semestre += 1) {
        const total = uesControlees
          .filter((ue) => ue.semestre === semestre)
          .reduce((somme, ue) => somme + Number(ue.credits), 0);
        if (Math.abs(total - 30) >= 0.005) {
          setErreur('Validation bloquée : le semestre ' + semestre + ' totalise ' + total + ' crédit(s), au lieu de 30.');
          return;
        }
      }

      const idsUe = uesControlees.map((ue) => ue.id);
      if (idsUe.length > 0) {
        const { data: ecs, error: erreurEc } = await supabase
          .from('cours')
          .select('ue_id, credits, heures_cm, heures_td, heures_tp, heures_tpe')
          .in('ue_id', idsUe)
          .eq('actif', true);
        if (erreurEc) {
          setErreur('Vérification des EC impossible : ' + erreurEc.message);
          return;
        }
        for (const ue of uesControlees) {
          const liste = (ecs ?? []).filter((ec) => ec.ue_id === ue.id);
          if (liste.length === 0) continue;
          const somme = (champ: 'credits' | 'heures_cm' | 'heures_td' | 'heures_tp' | 'heures_tpe') =>
            liste.reduce((total, ec) => total + Number(ec[champ] ?? 0), 0);
          const egal = (a: number, b: number) => Math.abs(a - b) < 0.005;
          const conforme =
            egal(somme('credits'), Number(ue.credits)) &&
            egal(somme('heures_cm'), Number(ue.heures_cm)) &&
            egal(somme('heures_td'), Number(ue.heures_td)) &&
            egal(somme('heures_tp'), Number(ue.heures_tp)) &&
            (ue.heures_tpe === null ||
              (liste.every((ec) => ec.heures_tpe !== null) &&
                egal(somme('heures_tpe'), Number(ue.heures_tpe))));
          if (!conforme) {
            setErreur('Validation bloquée : les totaux des EC ne correspondent pas à l’UE ' + ue.id + '.');
            return;
          }
        }
      }
    }

    setEnCours(true);
    const { error } = await supabase.rpc('changer_statut_programme', {
      p_id: programme.id,
      p_statut: statut,
    });
    setEnCours(false);
    if (error) {
      setErreur(error.message);
      return;
    }
    onChange();
  };

  const bouton = 'rounded-md px-3 py-2 text-sm font-semibold disabled:opacity-50';

  return (
    <div className="space-y-4">
      <button type="button" onClick={onRetour} className="text-sm font-medium text-navy-700">
        ← Retour à la liste
      </button>

      <div className="card space-y-1 p-4">
        <p className="text-xs font-medium text-slate-500">{programme.code}</p>
        <h2 className="text-lg font-bold text-navy-700">{programme.intitule}</h2>
        <p className="text-sm text-slate-600">
          {LIBELLE_GRADE[programme.grade] ?? programme.grade} · {programme.duree_semestres} semestres · dès{' '}
          {programme.annee_debut}
          {section ? ` · ${section.code} : ${section.intitule}` : ''}
        </p>
        <p className="text-sm text-slate-600">
          Statut : <strong>{LIBELLE_STATUT_PROGRAMME[programme.statut]}</strong>
          {programme.valide_le ? ` (validé le ${dateFr(programme.valide_le)})` : ''}
        </p>
        {programme.description && <p className="pt-1 text-sm text-slate-700">{programme.description}</p>}
        {(programme.reference_maquette || programme.version_maquette) && (
          <div className="mt-2 rounded-md bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-700">Traçabilité de la maquette</p>
            {programme.intitule_officiel && <p>Intitulé officiel : {programme.intitule_officiel}</p>}
            {programme.parcours_officiel && <p>Parcours : {programme.parcours_officiel}</p>}
            {programme.reference_maquette && <p>Référence : {programme.reference_maquette}</p>}
            {programme.version_maquette && <p>Version : {programme.version_maquette}</p>}
            {(programme.annee_application_debut !== null || programme.annee_application_fin !== null) && (
              <p>Application : {programme.annee_application_debut ?? '…'} à {programme.annee_application_fin ?? 'en cours'}</p>
            )}
            {programme.source_maquette_url && <a className="mt-1 inline-block font-medium text-navy-700 underline" href={programme.source_maquette_url} target="_blank" rel="noreferrer">Consulter la maquette ministérielle</a>}
          </div>
        )}

        {estSgac && (
          <div className="flex flex-wrap gap-2 pt-2">
            {programme.statut === 'brouillon' && (
              <button
                type="button"
                disabled={enCours}
                className={`${bouton} bg-green-600 text-white`}
                onClick={() =>
                  changerStatut('valide', 'Valider ce programme ? Il ne sera plus modifiable sans être rouvert.')
                }
              >
                Valider le programme
              </button>
            )}
            {programme.statut === 'valide' && (
              <>
                <button
                  type="button"
                  disabled={enCours}
                  className={`${bouton} border border-slate-300 text-slate-700`}
                  onClick={() => changerStatut('brouillon', 'Rouvrir ce programme en brouillon ?')}
                >
                  Rouvrir
                </button>
                <button
                  type="button"
                  disabled={enCours}
                  className={`${bouton} border border-slate-300 text-slate-700`}
                  onClick={() => changerStatut('archive', 'Archiver ce programme ?')}
                >
                  Archiver
                </button>
              </>
            )}
          </div>
        )}
        {erreur && <p className="pt-1 text-sm text-red-600">{erreur}</p>}
      </div>

      {estSgac && programme.statut === 'brouillon' && (
        <ImportMaquette
          programmeId={programme.id}
          onImport={async () => {
            setVersionAffichage((v) => v + 1);
            await chargerUes();
            onChange();
          }}
        />
      )}

      <section className="space-y-2">
        <h3 className="text-base font-semibold text-navy-700">Unités d'enseignement</h3>
        <UeProgramme
          key={versionAffichage}
          programme={programme}
          modifiable={estSgac && programme.statut === 'brouillon'}
          onChange={() => {
            chargerUes();
            onChange();
          }}
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-base font-semibold text-navy-700">Supports de cours</h3>
        {ues.length === 0 ? (
          <p className="card p-4 text-sm text-slate-500">Ajoutez d'abord des unités d'enseignement.</p>
        ) : (
          <ul className="card divide-y divide-slate-100 p-3">
            {ues.map((u) => (
              <BlocSupports key={u.id} ue={u} estSgac={estSgac} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
                               }
